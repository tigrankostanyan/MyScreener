import { Router } from 'express';
import ctrls from '../controllers/index.js';
import {
  requireAuth,
  requireActiveAccess,
  alertMutationLimiter,
  testAlertTriggerLimiter,
  validateBody,
} from '../middleware/index.js';
import { AlertRuleSchema } from '../validation/schemas.js';

const router = Router();

router.get('/rules', requireAuth, requireActiveAccess, ctrls.alert.listRules);
router.post('/rules', requireAuth, requireActiveAccess, alertMutationLimiter, validateBody(AlertRuleSchema), ctrls.alert.createRule);
router.delete('/rules/:id', requireAuth, requireActiveAccess, alertMutationLimiter, ctrls.alert.deleteRule);

router.get('/triggers', requireAuth, requireActiveAccess, ctrls.alert.listTriggers);
router.post('/triggers/read', requireAuth, requireActiveAccess, ctrls.alert.markTriggerRead);
router.delete('/triggers', requireAuth, requireActiveAccess, ctrls.alert.clearTriggers);
router.post('/test-trigger', requireAuth, requireActiveAccess, testAlertTriggerLimiter, ctrls.alert.testTrigger);

export default router;
