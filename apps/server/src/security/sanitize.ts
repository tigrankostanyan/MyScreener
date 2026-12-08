import { Request, Response, NextFunction } from 'express';
import hpp from 'hpp';

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripDangerousKeys(obj: unknown, depth = 0): void {
  if (!obj || typeof obj !== 'object' || depth > 10) return;
  if (Array.isArray(obj)) {
    for (const item of obj) stripDangerousKeys(item, depth + 1);
    return;
  }
  const record = obj as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (FORBIDDEN_PROTO_KEYS.has(key) || key.startsWith('$')) {
      delete record[key];
    } else if (typeof record[key] === 'object' && record[key] !== null) {
      stripDangerousKeys(record[key], depth + 1);
    }
  }
}

export function sanitizeInputs(req: Request, _res: Response, next: NextFunction): void {
  if (req.originalUrl.startsWith('/api/billing/webhook')) {
    next();
    return;
  }
  if (req.body) stripDangerousKeys(req.body);
  if (req.query) stripDangerousKeys(req.query);
  if (req.params) stripDangerousKeys(req.params);
  next();
}

export const hppMiddleware = hpp({
  whitelist: ['exchange', 'exchanges', 'symbol', 'symbols', 'marketType', 'side', 'status', 'sort', 'fields'],
});
