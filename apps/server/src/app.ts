import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import helmet from 'helmet';
import { ServerContext } from './context.js';
import { errorHandler } from './utils/errorHandler.js';
import { MetricsService } from './services/observability/MetricsService.js';
import {
  correlationMiddleware,
  securityHeadersMiddleware,
  structuredLoggerMiddleware,
} from './security/securityMiddlewares.js';
import { httpMetricsMiddleware } from './security/observabilityMiddleware.js';
import { trustProxy } from './security/trustProxy.js';
import { ipBlockGuard } from './security/ipBlacklist.js';
import { wafGuard } from './security/waf.js';
import { sanitizeInputs, hppMiddleware } from './security/sanitize.js';

import { createAuthRouter } from './routes/authRoutes.js';
import { createRealtimeRouter } from './routes/realtimeRoutes.js';
import { createMarketRouter } from './routes/marketRoutes.js';
import { createWallRouter } from './routes/wallRoutes.js';
import { createAlertRouter } from './routes/alertRoutes.js';
import { createWatchlistRouter } from './routes/watchlistRoutes.js';
import { createBlacklistRouter } from './routes/blacklistRoutes.js';
import { createPresetRouter } from './routes/presetRoutes.js';
import { createSettingsRouter } from './routes/settingsRoutes.js';
import { createTelegramRouter } from './routes/telegramRoutes.js';
import { createBillingRouter } from './routes/billingRoutes.js';
import { createAdminRouter } from './routes/adminRoutes.js';
import { createSystemRouter } from './routes/systemRoutes.js';
import { createUserRouter } from './routes/userRoutes.js';
import { createTradingRouter } from './routes/tradingRoutes.js';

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

export function createApp(ctx: ServerContext): Express {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const allowedOrigins = buildAllowedOrigins();

  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy());

  app.use(ipBlockGuard);
  app.use(correlationMiddleware);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-origin' },
    })
  );

  app.use(
    cors({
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
    })
  );

  app.use(
    compression({
      level: 4,
      threshold: 1024,
      filter: (req, res) => {
        if (req.headers['x-no-compression'] || req.path === '/api/realtime/stream') {
          return false;
        }
        return compression.filter(req, res);
      },
    })
  );

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', uptime: Math.round(process.uptime()) });
  });

  app.use(cookieParser());

  app.use(
    express.json({
      limit: '8mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '64kb' }));

  app.use(wafGuard);
  app.use(sanitizeInputs);
  app.use(hppMiddleware);
  app.use(securityHeadersMiddleware);
  app.use(structuredLoggerMiddleware);
  app.use(httpMetricsMiddleware(MetricsService.getInstance()));

  app.use('/api/auth', createAuthRouter(ctx));
  app.use('/api/realtime', createRealtimeRouter(ctx));
  app.use('/api/market', createMarketRouter(ctx));
  app.use('/api/walls', createWallRouter(ctx));
  app.use('/api/alerts', createAlertRouter(ctx));
  app.use('/api/watchlists', createWatchlistRouter(ctx));
  app.use('/api/blacklist', createBlacklistRouter(ctx));
  app.use('/api/presets', createPresetRouter(ctx));
  app.use('/api/settings', createSettingsRouter(ctx));
  app.use('/api/telegram', createTelegramRouter(ctx));
  app.use('/api/billing', createBillingRouter(ctx));
  app.use('/api/admin', createAdminRouter(ctx));
  app.use('/api/user', createUserRouter(ctx));
  app.use('/api/trading', createTradingRouter(ctx));
  app.use('/api', createSystemRouter(ctx));

  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: `Cannot find ${req.originalUrl} on this server`,
      requestId: req.requestId,
    });
  });

  app.use('/api', errorHandler);
  return app;
}
