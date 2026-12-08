import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth/AuthService.js';
import { userRepo, subscriptionRepo } from '../repositories/index.js';
import { computeDeviceHash, computeFingerprintHash } from '../security/fingerprint.js';
import type { SubscriptionPlanId, UserProfile, UserRole } from '../types/index.js';

declare global {
  namespace Express {
    interface Request {
      user?: UserProfile;
      requestId?: string;
      time?: number;
      rawBody?: Buffer;
    }
  }
}

const lastActiveTouchCache = new Map<string, number>();

export function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }

  const customHeader = req.headers['x-session-token'];
  if (typeof customHeader === 'string' && customHeader.trim()) {
    return customHeader.trim();
  }

  if (typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }

  const accessTokenCookie = req.cookies?.accessToken;
  if (typeof accessTokenCookie === 'string' && accessTokenCookie.trim()) {
    return accessTokenCookie.trim();
  }

  return null;
}

function clientIp(req: Request): string {
  return (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
}

function header(req: Request, name: string): string | undefined {
  const v = req.headers[name];
  return Array.isArray(v) ? v[0] : v;
}

export function clearAuthCookies(res: Response): void {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = (process.env.COOKIE_SAME_SITE || (isProd ? 'strict' : 'lax')) as any;
  const domain = (process.env.COOKIE_DOMAIN || '').trim() || undefined;
  const opts = {
    httpOnly: true,
    secure: isProd || sameSite === 'none',
    sameSite,
    ...(domain ? { domain } : {}),
    path: '/',
  };
  res.clearCookie('accessToken', opts);
  res.clearCookie('refreshToken', opts);
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Authentication required. Please provide a valid Bearer token.',
      requestId: req.requestId,
    });
    return;
  }

  const authService = AuthService.getInstance();
  const requestFingerprint = computeFingerprintHash(
    header(req, 'user-agent'),
    clientIp(req),
    header(req, 'x-session-entropy'),
  );
  const requestDevice = computeDeviceHash(
    header(req, 'user-agent'),
    header(req, 'x-session-entropy'),
  );

  authService
    .validateAccessToken(token)
    .then(async ({ user, fingerprintHash, deviceHash }) => {
      if (deviceHash && requestDevice !== deviceHash) {
        try {
          await userRepo.addAuditLog({
            userId: user.id,
            action: 'AUTH_SESSION_REVOKED',
            resource: 'SESSION',
            details: { reason: 'DEVICE_FINGERPRINT_MISMATCH' },
            ipAddress: clientIp(req),
          });
        } catch (auditErr) {
          console.warn('[AUTH] Failed to audit session revocation:', auditErr);
        }
        clearAuthCookies(res);
        res.status(401).json({
          error: 'SESSION_REVOKED',
          message: 'Session fingerprint changed. Please log in again.',
          requestId: req.requestId,
        });
        return;
      }

      if (fingerprintHash && requestFingerprint !== fingerprintHash) {
        console.warn('[AUTH] Network fingerprint drift detected — continuing without revocation');
      }

      const freshUser = await userRepo.findById(user.id);
      if (!freshUser) {
        clearAuthCookies(res);
        res.status(401).json({
          error: 'USER_NOT_FOUND',
          message: 'Account no longer exists. Please log in again.',
          requestId: req.requestId,
        });
        return;
      }

      if (freshUser.status === 'suspended') {
        clearAuthCookies(res);
        res.status(403).json({
          error: 'ACCOUNT_SUSPENDED',
          message: 'Your account access has been suspended by an administrator.',
          requestId: req.requestId,
        });
        return;
      }

      const now = Date.now();
      const lastTouch = lastActiveTouchCache.get(freshUser.id) || 0;
      if (now - lastTouch > 60_000) {
        lastActiveTouchCache.set(freshUser.id, now);
        userRepo.touchLastActive(freshUser.id, now).catch(() => {});
      }

      req.user = { ...user, ...freshUser, id: freshUser.id };
      next();
    })
    .catch((err: any) => {
      const statusCode = err.statusCode || 401;
      res.status(statusCode).json({
        error: err.code || 'UNAUTHORIZED',
        message: err.message || 'Invalid or expired authentication credentials',
        requestId: req.requestId,
      });
    });
}

export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (token) {
    const authService = AuthService.getInstance();
    authService
      .validateToken(token)
      .then((user) => {
        req.user = user;
      })
      .catch(() => {})
      .finally(() => {
        next();
      });
  } else {
    next();
  }
}

export function requireRole(allowedRoles: UserRole | UserRole[]) {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Authentication required',
        requestId: req.requestId,
      });
      return;
    }

    const normalizedRole = (req.user.role || '').toUpperCase();
    const allowedUpper = roles.map((r) => r.toUpperCase());
    if (!allowedUpper.includes(normalizedRole)) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: `Insufficient privileges. Required role: ${roles.join(' or ')}`,
        requestId: req.requestId,
      });
      return;
    }

    next();
  };
}

export function requirePlan(allowedPlans: SubscriptionPlanId | SubscriptionPlanId[]) {
  const plans = Array.isArray(allowedPlans) ? allowedPlans : [allowedPlans];
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Authentication required' });
      return;
    }

    try {
      const subscription = await subscriptionRepo.getByUser(req.user.id);
      if (!plans.includes(subscription.plan)) {
        res.status(403).json({
          error: 'FORBIDDEN',
          message: `Required plan: ${plans.join(' or ')}. Current plan: ${subscription.plan}`,
        });
        return;
      }

      (req as any).subscription = subscription;
      next();
    } catch {
      res.status(500).json({ error: 'INTERNAL_SERVER_ERROR', message: 'Failed to check subscription' });
    }
  };
}
