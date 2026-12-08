import { Router } from 'express';
import { ServerContext } from '../context.js';
import { requireAuth } from '../security/authMiddleware.js';
import { requireActiveAccess } from '../security/accessMiddleware.js';
import { tradingAccountLimiter, tradingOrderLimiter } from '../security/rateLimiter.js';
import { validateBody } from '../utils/validate.js';
import { AccountStatusSchema, ExchangeAccountCreateSchema, TradingOrderSchema } from '../validation/schemas.js';

export function createTradingRouter(ctx: ServerContext): Router {
  const router = Router();
  const { tradingController } = ctx;

  router.get('/accounts', requireAuth, tradingController.listAccounts);
  router.post('/accounts', requireAuth, requireActiveAccess, tradingAccountLimiter, validateBody(ExchangeAccountCreateSchema), tradingController.createAccount);
  router.delete('/accounts/:id', requireAuth, requireActiveAccess, tradingAccountLimiter, tradingController.deleteAccount);
  router.post('/accounts/:id/status', requireAuth, requireActiveAccess, tradingAccountLimiter, validateBody(AccountStatusSchema), tradingController.setAccountStatus);
  router.get('/accounts/:id/balances', requireAuth, tradingController.getBalances);
  router.post('/accounts/:id/validate', requireAuth, tradingAccountLimiter, tradingController.validateAccount);

  router.get('/orders', requireAuth, tradingController.listOrders);
  router.post('/orders', requireAuth, requireActiveAccess, tradingOrderLimiter, validateBody(TradingOrderSchema), tradingController.placeOrder);
  router.post('/orders/:id/cancel', requireAuth, requireActiveAccess, tradingOrderLimiter, tradingController.cancelOrder);
  router.post('/orders/:id/refresh', requireAuth, tradingOrderLimiter, tradingController.refreshOrder);

  return router;
}
