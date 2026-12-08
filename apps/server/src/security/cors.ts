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

export function createCorsMiddleware() {
  const isProd = process.env.NODE_ENV === 'production';
  const allowedOrigins = buildAllowedOrigins();

  return cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }
      if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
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
