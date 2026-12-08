import { Request, Response, NextFunction } from 'express';
import { MetricsService } from '../services/observability/MetricsService.js';

function normalizePath(p: string): string {
  return p
    .split('/')
    .map((seg) => (/^\d+$/.test(seg) || /^[0-9a-f]{8,}$/i.test(seg) ? ':id' : seg))
    .join('/');
}

function routeLabel(req: Request): string {
  if (req.route?.path) {
    return `${req.baseUrl || ''}${req.route.path}`;
  }
  return normalizePath(req.path || req.originalUrl || '/');
}

export function httpMetricsMiddleware(metrics: MetricsService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const start = process.hrtime.bigint();

    res.on('finish', () => {
      const durationSec = Number(process.hrtime.bigint() - start) / 1e9;
      const method = req.method;
      const route = routeLabel(req);
      metrics.inc('http_requests_total', { method, route, status: String(res.statusCode) });
      metrics.observe('http_request_duration_seconds', durationSec, { method, route });
    });

    next();
  };
}
