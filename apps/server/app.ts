import './src/utils/env.js';

import express, { Express, Request, Response } from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { PUBLIC_DIR } from './src/services/storage/diskCleanup.js';

import security from './src/security/index.js';
import registerApi from './src/utils/api.js';
import startServer from './src/utils/server.js';
import globalErrorHandler from './src/controllers/error.js';
import {
  ipBlockGuard,
  correlationMiddleware,
  securityHeadersMiddleware,
  structuredLoggerMiddleware,
  httpMetricsMiddleware,
} from './src/middleware/index.js';
import { MetricsService } from './src/services/observability/MetricsService.js';

process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || '8';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', security.trustProxy());

  // Reject auto-blocked abusive IPs first.
  app.use(ipBlockGuard);
  app.use(correlationMiddleware);
  app.use(security.helmet);
  app.use(security.cors);

  app.use(
    compression({
      level: 1,
      threshold: 1024,
      filter: (req, res) => {
        if (req.headers['x-no-compression'] || req.path === '/api/realtime/stream') {
          return false;
        }
        return compression.filter(req, res);
      },
    }),
  );

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', uptime: Math.round(process.uptime()) });
  });

  // Serve uploaded media assets from apps/server/public/images.
  // Mount under /api/images (required on cPanel/Passenger where Node is mounted at /api)
  // as well as /images for backwards compatibility.
  const imagesStatic = express.static(path.join(PUBLIC_DIR, 'images'), {
    etag: true,
    maxAge: '30d',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  });
  app.use('/api/images', imagesStatic);
  app.use('/images', imagesStatic);

  app.use(cookieParser());
  app.use(
    express.json({
      limit: '8mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );
  app.use(express.urlencoded({ extended: true, limit: '64kb' }));

  app.use(security.wafGuard);
  app.use(security.sanitizeInputs);
  app.use(security.hpp);
  app.use(securityHeadersMiddleware);
  app.use(structuredLoggerMiddleware);
  app.use(httpMetricsMiddleware(MetricsService.getInstance()));

  app.use((req, _res, next) => {
    req.time = Date.now();
    next();
  });

  registerApi(app);

  // Pure JSON 404 fallback.
  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: `Cannot find ${req.originalUrl} on this server`,
      requestId: req.requestId,
    });
  });

  app.use('/api', globalErrorHandler);

  return app;
}

const app = createApp();

export default app;

const isPassenger = Boolean(
  process.env.PASSENGER_APP_ENV ||
    process.env.IN_PASSENGER ||
    typeof (globalThis as any).PhusionPassenger !== 'undefined' ||
    process.argv[1]?.includes('lsnode') ||
    process.argv[1]?.includes('passenger'),
);

const isMain =
  isPassenger ||
  (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) ||
  Boolean(process.argv[1]?.match(/(^|[/\\])app\.(ts|js|cjs)$/));

if (isMain && process.env.NODE_ENV !== 'test') {
  startServer(app);
}
