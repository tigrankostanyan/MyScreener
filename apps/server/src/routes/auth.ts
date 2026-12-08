import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth, optionalAuth } from '../middleware/index.js';

const router = Router();

router.post('/register', ctrls.auth.register);
router.post('/login', ctrls.auth.login);
router.post('/refresh', ctrls.auth.refresh);
router.get('/session', optionalAuth, ctrls.auth.session);
router.get('/me', requireAuth, ctrls.auth.me);
router.post('/logout', optionalAuth, ctrls.auth.logout);
router.get('/config', ctrls.auth.config);
router.post('/google', ctrls.auth.google);

export default router;
