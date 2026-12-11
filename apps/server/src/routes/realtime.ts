import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { optionalAuth } from '../middleware/index.js';

const router = Router();

// TEMP_PUBLIC_SCREENER: restore `requireAuth, requireActiveAccess` when closing guest preview.
router.get('/stream', optionalAuth, ctrls.realtime.stream);
router.get('/focus', optionalAuth, ctrls.realtime.focus);

export default router;
