import { Request, Response, NextFunction } from 'express';
import { isPrivateIP } from '../security/trustProxy.js';
import { logSecurityEvent } from '../security/securityLogger.js';

const ABUSE_WINDOW_MS = 10 * 60 * 1000;
const ABUSE_THRESHOLD = 25;
const BLOCK_DURATION_MS = 30 * 60 * 1000;

interface AbuseEntry {
  strikes: number;
  resetAt: number;
}

interface BlockEntry {
  reason: string;
  expiresAt: number;
}

const abuseStore = new Map<string, AbuseEntry>();
const blockedStore = new Map<string, BlockEntry>();

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of abuseStore.entries()) {
    if (entry.resetAt <= now) abuseStore.delete(ip);
  }
  for (const [ip, entry] of blockedStore.entries()) {
    if (entry.expiresAt <= now) blockedStore.delete(ip);
  }
}, 5 * 60 * 1000);
if (typeof cleanupTimer.unref === 'function') {
  cleanupTimer.unref();
}

function isBlockable(ip: string): boolean {
  return Boolean(ip) && !isPrivateIP(ip);
}

export function recordAbuse(ip: string, reason: string): void {
  if (!isBlockable(ip)) return;
  const now = Date.now();
  const current = abuseStore.get(ip);

  if (!current || current.resetAt <= now) {
    abuseStore.set(ip, { strikes: 1, resetAt: now + ABUSE_WINDOW_MS });
    return;
  }

  current.strikes += 1;
  if (current.strikes >= ABUSE_THRESHOLD) {
    blockedStore.set(ip, { reason: reason || 'abuse', expiresAt: now + BLOCK_DURATION_MS });
    abuseStore.delete(ip);
    logSecurityEvent({
      event: 'IP_BLOCKED',
      level: 'warn',
      ip,
      details: { reason: 'ip_blocked', trigger: reason, strikes: current.strikes },
    });
  }
}

export function blockIp(ip: string, reason: string, ttlMs = BLOCK_DURATION_MS): void {
  if (!isBlockable(ip)) return;
  blockedStore.set(ip, { reason: reason || 'manual', expiresAt: Date.now() + ttlMs });
  logSecurityEvent({
    event: 'IP_BLOCKED',
    level: 'warn',
    ip,
    details: { reason: 'ip_blocked', trigger: reason, manual: true },
  });
}

export function isIpBlocked(ip: string): boolean {
  if (!isBlockable(ip)) return false;
  const entry = blockedStore.get(ip);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    blockedStore.delete(ip);
    return false;
  }
  return true;
}

export function ipBlockGuard(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || '';
  if (!isIpBlocked(ip)) {
    next();
    return;
  }
  logSecurityEvent({
    event: 'BLOCKED_IP_REJECTED',
    level: 'warn',
    ip,
    userAgent: req.headers['user-agent'],
    route: req.originalUrl,
  });
  res.status(403).json({
    error: 'IP_BLOCKED',
    message: 'Your address has been temporarily blocked due to abusive activity.',
    requestId: req.requestId,
  });
}
