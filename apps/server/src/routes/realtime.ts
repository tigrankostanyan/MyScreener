import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth, requireActiveAccess } from '../middleware/index.js';

const router = Router();

router.get('/stream', requireAuth, requireActiveAccess, ctrls.realtime.stream);
router.get('/focus', requireAuth, requireActiveAccess, ctrls.realtime.focus);

export default router;
