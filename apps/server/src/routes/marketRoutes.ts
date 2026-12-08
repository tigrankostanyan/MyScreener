import { Router } from 'express';
import { ServerContext } from '../context.js';
import { optionalAuth } from '../security/authMiddleware.js';

export function createMarketRouter(ctx: ServerContext): Router {
  const router = Router();
  const { marketController } = ctx;

  router.get('/tickers', optionalAuth, marketController.tickers);
  router.get('/symbol/:symbol', marketController.symbolDetail);
  router.get('/candles/:symbol', marketController.candles);
  router.get('/whales/:symbol', marketController.whaleTrades);
  router.get('/whale-flows', marketController.whaleFlows);
  router.get('/wallet/:address', marketController.traceWallet);

  return router;
}
