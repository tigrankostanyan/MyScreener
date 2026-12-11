import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/index.js';

const router = Router();

router.get('/diagnostics', requireAuth, requireRole('ADMIN'), ctrls.market.diagnostics);
router.get('/tickers', optionalAuth, ctrls.market.tickers);
router.get('/symbol/:symbol', ctrls.market.symbolDetail);
router.get('/candles/:symbol', ctrls.market.candles);
router.get('/whales/:symbol', ctrls.market.whaleTrades);
router.get('/whale-flows', ctrls.market.whaleFlows);
router.get('/liquidations', ctrls.market.liquidations);
router.get('/arb-ratio', ctrls.market.arbRatio);
router.post('/arb-ratios', ctrls.market.arbRatiosBatch);
router.get('/wallet/:address', ctrls.market.traceWallet);

export default router;
