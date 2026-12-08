import { Router, Request, Response, NextFunction } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth, requireRole } from '../middleware/index.js';

function requireMetricsToken(req: Request, res: Response, next: NextFunction): void {
  const token = process.env.METRICS_TOKEN;
  if (!token) return next();
  if (req.headers.authorization === `Bearer ${token}`) return next();
  res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid metrics token' });
}

const router = Router();

router.get('/health', ctrls.system.health);
router.get('/metrics', requireMetricsToken, ctrls.system.metrics);
router.get('/integrations/status', ctrls.system.integrationsStatus);
router.get('/audit/logs', requireAuth, ctrls.audit.list);
router.get('/connectors/health', ctrls.connector.health);
router.get('/system/errors', requireAuth, requireRole('ADMIN'), ctrls.system.errors);

export default router;
