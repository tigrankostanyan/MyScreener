import { Router } from 'express';
import ctrls from '../controllers/index.js';
import {
  requireAuth,
  requireActiveAccess,
  watchlistMutationLimiter,
  validateBody,
} from '../middleware/index.js';
import {
  WatchlistCreateSchema,
  WatchlistItemDeleteSchema,
  WatchlistItemSchema,
} from '../validation/schemas.js';

const router = Router();

router.get('/', requireAuth, requireActiveAccess, ctrls.watchlist.list);
router.post('/', requireAuth, requireActiveAccess, watchlistMutationLimiter, validateBody(WatchlistCreateSchema), ctrls.watchlist.create);
router.delete('/:id', requireAuth, requireActiveAccess, watchlistMutationLimiter, ctrls.watchlist.remove);

router.post('/:id/items', requireAuth, requireActiveAccess, watchlistMutationLimiter, validateBody(WatchlistItemSchema), ctrls.watchlist.addItem);
router.delete('/:id/items', requireAuth, requireActiveAccess, watchlistMutationLimiter, validateBody(WatchlistItemDeleteSchema), ctrls.watchlist.removeItem);

export default router;
