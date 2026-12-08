import { Router } from 'express';
import ctrls from '../controllers/index.js';
import {
  requireAuth,
  requireActiveAccess,
  presetMutationLimiter,
  validateBody,
} from '../middleware/index.js';
import { FilterPresetSchema } from '../validation/schemas.js';

const router = Router();

router.get('/', requireAuth, requireActiveAccess, ctrls.preset.list);
router.post('/', requireAuth, requireActiveAccess, presetMutationLimiter, validateBody(FilterPresetSchema), ctrls.preset.save);
router.delete('/:id', requireAuth, requireActiveAccess, presetMutationLimiter, ctrls.preset.remove);

export default router;
