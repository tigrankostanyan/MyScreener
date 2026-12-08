import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth } from '../middleware/index.js';

const router = Router();

router.get('/config', ctrls.billing.config);
router.get('/plans', ctrls.billing.plans);
router.get('/subscription', requireAuth, ctrls.billing.subscription);
router.get('/events', requireAuth, ctrls.billing.events);
router.get('/history', requireAuth, ctrls.billing.events);

export default router;
