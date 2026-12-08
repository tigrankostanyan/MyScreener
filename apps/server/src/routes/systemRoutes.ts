import { Router, Request, Response, NextFunction } from 'express';
import { ServerContext } from '../context.js';
import { requireAuth, requireRole } from '../security/authMiddleware.js';

function requireMetricsToken(req: Request, res: Response, next: NextFunction): void {
  const token = process.env.METRICS_TOKEN;
  if (!token) return next();
  if (req.headers.authorization === `Bearer ${token}`) return next();
  res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid metrics token' });
}

export function createSystemRouter(ctx: ServerContext): Router {
  const router = Router();
  const { systemController, auditController, connectorController } = ctx;

  router.get('/health', systemController.health);
  router.get('/metrics', requireMetricsToken, systemController.metrics);
  router.get('/integrations/status', systemController.integrationsStatus);
  router.get('/audit/logs', requireAuth, auditController.list);
  router.get('/connectors/health', connectorController.health);
  router.get('/system/errors', requireAuth, requireRole('ADMIN'), systemController.errors);
  router.get('/run-tests', requireAuth, requireRole('ADMIN'), systemController.runTests);

  return router;
}
