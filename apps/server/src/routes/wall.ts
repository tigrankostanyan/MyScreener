import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth, requireActiveAccess, validateBody } from '../middleware/index.js';
import { WallConfigSchema } from '../validation/schemas.js';

const router = Router();

router.get('/active', ctrls.wall.active);
router.get('/history', ctrls.wall.history);
router.get('/daily-aggregates', ctrls.wall.dailyAggregates);
router.get('/config', ctrls.wall.getConfig);
router.post('/config', requireAuth, requireActiveAccess, validateBody(WallConfigSchema), ctrls.wall.setConfig);

export default router;
