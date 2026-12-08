import crypto from 'crypto';
import { SecurityEvent } from '../models/SecurityEvent.js';

const SENSITIVE_FIELDS = [
  'password',
  'passwordconfirm',
  'passwordcurrent',
  'token',
  'accesstoken',
  'refreshtoken',
  'jwt',
  'cookie',
  'authorization',
  'googlecredential',
  'csrftoken',
  'secret',
  'client_secret',
  'apikey',
  'apisecret',
  'passphrase',
];

export function sanitizeForLog(obj: unknown, depth = 0): unknown {
  if (!obj || typeof obj !== 'object' || depth > 3) return obj;
  if (Array.isArray(obj)) return obj.map((v) => sanitizeForLog(v, depth + 1));
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const lower = key.toLowerCase();
    if (SENSITIVE_FIELDS.some((f) => lower.includes(f))) {
      cleaned[key] = '[FILTERED]';
      continue;
    }
    if (typeof value === 'object' && value !== null) {
      cleaned[key] = sanitizeForLog(value, depth + 1);
    } else if (typeof value === 'string' && value.length > 500) {
      cleaned[key] = value.substring(0, 500) + '...[TRUNCATED]';
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export function hashActorId(value?: string | null): string {
  if (!value) return 'anonymous';
  return crypto.createHash('sha256').update(String(value)).digest('hex').substring(0, 12);
}

export function redactIp(ip?: string | null): string | null {
  if (!ip || typeof ip !== 'string') return null;
  const normalized = ip.replace(/^::ffff:/i, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(normalized)) {
    const parts = normalized.split('.');
    return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  if (normalized.includes(':')) {
    const groups = normalized.split(':').slice(0, 3);
    return `${groups.join(':')}::/48`;
  }
  return null;
}

export interface SecurityEventInput {
  event: string;
  level?: 'info' | 'warn' | 'error';
  userId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  route?: string | null;
  details?: Record<string, unknown>;
}

export function logSecurityEvent(input: SecurityEventInput): void {
  const payload = {
    event: input.event,
    level: input.level ?? 'info',
    userId: input.userId ? hashActorId(input.userId) : null,
    ip: redactIp(input.ip),
    userAgent: input.userAgent ? String(input.userAgent).slice(0, 512) : null,
    route: input.route ? String(input.route).slice(0, 255) : null,
    details: input.details ? JSON.stringify(sanitizeForLog(input.details)) : null,
    createdAt: Date.now(),
  };

  void SecurityEvent.create(payload).catch(() => {
  });
}
