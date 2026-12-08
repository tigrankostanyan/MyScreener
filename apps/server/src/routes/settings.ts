import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth, requireActiveAccess, validateBody } from '../middleware/index.js';
import { UserSettingsSchema } from '../validation/schemas.js';

const router = Router();

router.get('/', requireAuth, requireActiveAccess, ctrls.settings.get);
router.post('/', requireAuth, requireActiveAccess, validateBody(UserSettingsSchema), ctrls.settings.update);

export default router;
