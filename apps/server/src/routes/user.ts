import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth, requireActiveAccess } from '../middleware/index.js';

const router = Router();

router.use(requireAuth);
router.use(requireActiveAccess);

router.get('/export', ctrls.user.exportData);
router.delete('/me', ctrls.user.deleteAccount);

export default router;
