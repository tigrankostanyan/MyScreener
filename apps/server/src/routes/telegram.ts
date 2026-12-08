import { Router } from 'express';
import ctrls from '../controllers/index.js';
import {
  requireAuth,
  requireActiveAccess,
  testAlertTriggerLimiter,
} from '../middleware/index.js';

const router = Router();

router.get('/status', requireAuth, requireActiveAccess, ctrls.telegram.status);
router.post('/link-token', requireAuth, requireActiveAccess, ctrls.telegram.linkToken);
router.post('/test-alert', requireAuth, requireActiveAccess, testAlertTriggerLimiter, ctrls.telegram.testAlert);
router.post('/disconnect', requireAuth, requireActiveAccess, ctrls.telegram.disconnect);
router.post('/webhook', ctrls.telegram.webhook);

export default router;
