import cors from 'cors';

function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const add = (value?: string) => {
    if (!value) return;
    for (const part of value.split(',')) {
      const trimmed = part.trim().replace(/\/+$/, '');
      if (trimmed) origins.add(trimmed);
    }
  };

  add(process.env.CORS_ORIGINS);
  add(process.env.CLIENT_URL);
  add(process.env.FRONTEND_URL);

  const appDomain = (process.env.APP_DOMAIN || '').trim();
  if (appDomain && appDomain !== 'localhost') {
    origins.add(`https://${appDomain}`);
    origins.add(`https://www.${appDomain}`);
  }

  return origins;
}

const TRYCLOUDFLARE_ORIGIN_RE = /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/i;

function isLocalAppDomain(): boolean {
  const appDomain = (process.env.APP_DOMAIN || '').trim().toLowerCase();
  return !appDomain || appDomain === 'localhost' || appDomain === '127.0.0.1';
}

function matchesOriginPattern(origin: string, pattern: string): boolean {
  if (pattern === origin) return true;
  if (!pattern.includes('*')) return false;
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '[^./]+');
  return new RegExp(`^${escaped}$`, 'i').test(origin);
}

export function createCorsMiddleware() {
  const isProd = process.env.NODE_ENV === 'production';
  const allowLocalTunnel = !isProd || isLocalAppDomain();
  const allowedOrigins = buildAllowedOrigins();

  return cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      for (const pattern of allowedOrigins) {
        if (matchesOriginPattern(normalized, pattern)) {
          return callback(null, true);
        }
      }
      if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
        return callback(null, true);
      }
      if (allowLocalTunnel && TRYCLOUDFLARE_ORIGIN_RE.test(normalized)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-session-token',
      'x-session-entropy',
      'X-Requested-With',
      'X-Request-Id',
    ],
    maxAge: 86400,
  });
}

export const corsMiddleware = createCorsMiddleware();
export default corsMiddleware;
