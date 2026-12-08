import { Router } from 'express';
import ctrls from '../controllers/index.js';
import {
  requireAuth,
  requireActiveAccess,
  tradingAccountLimiter,
  tradingOrderLimiter,
  validateBody,
} from '../middleware/index.js';
import {
  AccountStatusSchema,
  ExchangeAccountCreateSchema,
  TradingOrderSchema,
} from '../validation/schemas.js';

const router = Router();

router.get('/accounts', requireAuth, ctrls.trading.listAccounts);
router.post('/accounts', requireAuth, requireActiveAccess, tradingAccountLimiter, validateBody(ExchangeAccountCreateSchema), ctrls.trading.createAccount);
router.delete('/accounts/:id', requireAuth, requireActiveAccess, tradingAccountLimiter, ctrls.trading.deleteAccount);
router.post('/accounts/:id/status', requireAuth, requireActiveAccess, tradingAccountLimiter, validateBody(AccountStatusSchema), ctrls.trading.setAccountStatus);
router.get('/accounts/:id/balances', requireAuth, ctrls.trading.getBalances);
router.post('/accounts/:id/validate', requireAuth, tradingAccountLimiter, ctrls.trading.validateAccount);

router.get('/orders', requireAuth, ctrls.trading.listOrders);
router.post('/orders', requireAuth, requireActiveAccess, tradingOrderLimiter, validateBody(TradingOrderSchema), ctrls.trading.placeOrder);
router.post('/orders/:id/cancel', requireAuth, requireActiveAccess, tradingOrderLimiter, ctrls.trading.cancelOrder);
router.post('/orders/:id/refresh', requireAuth, tradingOrderLimiter, ctrls.trading.refreshOrder);

export default router;
