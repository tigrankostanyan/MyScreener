import { Request, Response, NextFunction } from 'express';
import { recordAbuse } from './ipBlacklist.js';
import { logSecurityEvent } from '../security/securityLogger.js';

interface RateLimiterOptions {
  windowMs: number;
  max: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
}

interface ClientRecord {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: RateLimiterOptions) {
  const { windowMs, max, message = 'Too many requests. Please try again later.' } = options;
  const store = new Map<string, ClientRecord>();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of store.entries()) {
      if (record.resetAt <= now) {
        store.delete(key);
      }
    }
  }, Math.max(windowMs, 30000));
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  const getKey = options.keyGenerator || ((req: Request) => {
    if (req.user && req.user.id) {
      return `user_${req.user.id}`;
    }
    const forwarded = req.headers['x-forwarded-for'];
    const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress) || '127.0.0.1';
    return `ip_${ip}`;
  });

  const sendRateLimitHeaders = (res: Response, count: number, resetAt: number): void => {
    res.setHeader('RateLimit-Limit', max);
    res.setHeader('RateLimit-Remaining', Math.max(0, max - count));
    res.setHeader('RateLimit-Reset', Math.ceil(resetAt / 1000));
  };

  const reject = (req: Request, res: Response, resetAt: number): void => {
    const retryAfterSec = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    res.setHeader('Retry-After', retryAfterSec);
    recordAbuse(req.ip || req.socket.remoteAddress || '', `rate_limit:${req.originalUrl}`);
    logSecurityEvent({
      event: 'RATE_LIMIT_EXCEEDED',
      level: 'warn',
      userId: req.user?.id,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
      route: req.originalUrl,
      details: { limit: max, windowMs },
    });
    res.status(429).json({
      error: 'RATE_LIMIT_EXCEEDED',
      message: `${message} Retry after ${retryAfterSec}s.`,
      retryAfter: retryAfterSec,
      requestId: req.requestId
    });
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = getKey(req);
    const now = Date.now();
    let record = store.get(key);

    if (!record || record.resetAt <= now) {
      record = { count: 1, resetAt: now + windowMs };
      store.set(key, record);
    } else {
      record.count += 1;
    }

    sendRateLimitHeaders(res, record.count, record.resetAt);

    if (record.count > max) {
      reject(req, res, record.resetAt);
      return;
    }

    next();
  };
}

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,                   // 5 attempts per 15 minutes (per IP/user)
  message: 'Too many authentication attempts. Please wait 15 minutes.'
});

export const alertMutationLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 40,
  message: 'Alert mutation rate limit exceeded.'
});

export const watchlistMutationLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 40,
  message: 'Watchlist mutation rate limit exceeded.'
});

export const presetMutationLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 40,
  message: 'Preset mutation rate limit exceeded.'
});

export const testAlertTriggerLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 6,
  message: 'Simulation test alert rate limit exceeded. Max 6 per minute.'
});

export const tradingOrderLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Trading order rate limit exceeded. Max 30 orders per minute.'
});

export const tradingAccountLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  message: 'Exchange account mutation rate limit exceeded.'
});

export const generalApiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 180,
  message: 'General API request rate limit exceeded.'
});
