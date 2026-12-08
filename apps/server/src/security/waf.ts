import { Request, Response, NextFunction } from 'express';
import { recordAbuse } from '../middleware/ipBlacklist.js';
import { logSecurityEvent } from './securityLogger.js';

const SKIP_VALUE_KEYS = new Set([
  'password',
  'passwordCurrent',
  'passwordConfirm',
  'newPassword',
  'currentPassword',
  'apiKey',
  'apiSecret',
  'passphrase',
  'imageData',
  'credential',
  'telegramBotToken',
  'finnhubApiKey',
  'polygonApiKey',
  'webhookUrl',
]);

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const ATTACK_PATTERNS: Array<{ type: string; re: RegExp }> = [
  {
    type: 'sqli',
    re: /(?:\bunion\s+(?:all\s+)?select\b|\bselect\b[\s\S]{1,40}\bfrom\s+information_schema\b|(?:'|")\s*(?:or|and)\s+['"]?\d+['"]?\s*=\s*['"]?\d+|\b(?:waitfor\s+delay|benchmark\s*\(|sleep\s*\(|load_file\s*\(|into\s+outfile)\b)/i,
  },
  {
    type: 'xss',
    re: /(?:<\s*script\b|javascript\s*:|<\s*iframe\b|<\s*svg\b[^>]*\bon\w+\s*=|\bon(?:error|load|mouseover|focus)\s*=\s*['"`]?\w|document\.cookie)/i,
  },
  {
    type: 'path_traversal',
    re: /(?:\.\.[\\/]|%2e%2e(?:%2f|%5c|[\\/])|\/etc\/passwd\b|win\.ini\b)/i,
  },
  {
    type: 'null_byte',
    re: /(?:\0|%00)/i,
  },
];

function matchPattern(str: string): string | null {
  if (!str) return null;
  for (const { type, re } of ATTACK_PATTERNS) {
    if (re.test(str)) return type;
  }
  return null;
}

function scanValue(val: unknown, depth = 0): string | null {
  if (depth > 8 || val == null) return null;
  if (typeof val === 'string') return matchPattern(val);
  if (Array.isArray(val)) {
    for (const item of val) {
      const hit = scanValue(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (typeof val === 'object') {
    for (const key of Object.keys(val as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(key)) return 'prototype_pollution';
      if (key.startsWith('$')) return 'nosql_injection';
      const child = (val as Record<string, unknown>)[key];
      if (SKIP_VALUE_KEYS.has(key)) {
        if (typeof child === 'string' && child.includes('\0')) return 'null_byte';
        continue;
      }
      const hit = scanValue(child, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

export function detectAttack(req: Request): string | null {
  if (req.originalUrl.startsWith('/api/billing/webhook')) {
    return null;
  }

  let decodedUrl = req.originalUrl || '';
  try {
    decodedUrl = decodeURIComponent(decodedUrl);
  } catch {
  }

  const urlHit = matchPattern(decodedUrl);
  if (urlHit) return urlHit;

  return scanValue(req.query) || scanValue(req.params) || scanValue(req.body);
}

export function wafGuard(req: Request, res: Response, next: NextFunction): void {
  const attackType = detectAttack(req);
  if (!attackType) {
    next();
    return;
  }

  const ip = req.ip || req.socket.remoteAddress || '';
  logSecurityEvent({
    event: 'WAF_BLOCKED',
    level: 'error',
    ip,
    userId: req.user?.id,
    userAgent: req.headers['user-agent'],
    route: req.originalUrl,
    details: { attackType, path: req.path },
  });
  recordAbuse(ip, `waf:${attackType}`);

  res.status(403).json({
    error: 'SECURITY_VIOLATION',
    message: 'Request blocked due to suspicious activity.',
    requestId: req.requestId,
  });
}
