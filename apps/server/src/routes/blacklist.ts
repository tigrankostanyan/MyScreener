import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth, requireActiveAccess, validateBody } from '../middleware/index.js';
import { BlacklistEntrySchema } from '../validation/schemas.js';

const router = Router();

router.get('/', requireAuth, requireActiveAccess, ctrls.blacklist.list);
router.post('/', requireAuth, requireActiveAccess, validateBody(BlacklistEntrySchema), ctrls.blacklist.add);
router.delete('/:id', requireAuth, requireActiveAccess, ctrls.blacklist.remove);

export default router;
