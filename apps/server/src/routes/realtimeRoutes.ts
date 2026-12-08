import { Router } from 'express';
import { ServerContext } from '../context.js';
import { requireAuth } from '../security/authMiddleware.js';
import { requireActiveAccess } from '../security/accessMiddleware.js';
import { getPlanDefinition } from '../services/billing/planConfig.js';

export function createRealtimeRouter(ctx: ServerContext): Router {
  const router = Router();
  const { sseManager } = ctx;

  router.get('/stream', requireAuth, requireActiveAccess, async (req, res, next) => {
    try {
      const user = req.user!;

      let allowedExchanges: string[] | undefined;
      if ((user.role || '').toUpperCase() !== 'ADMIN') {
        const subscription = await ctx.db.getUserSubscription(user.id);
        allowedExchanges = getPlanDefinition(subscription.plan).limits.allowedExchanges;
      }

      const clientId = `sse_${user.id}_${Math.random().toString(36).substring(2, 9)}`;
      const supportsDelta = req.query.delta === '1';
      const added = sseManager.addClient(clientId, user, res, allowedExchanges, supportsDelta);
      if (added) {
        const activeWalls = ctx.wallEngine.getActiveWalls();
        const filteredWalls = allowedExchanges
          ? activeWalls.filter((w) => allowedExchanges!.includes(w.exchange))
          : activeWalls;
        sseManager.sendToClient(clientId, 'walls_snapshot', filteredWalls);
      }
    } catch (err) {
      next(err);
    }
  });

  router.get('/focus', requireAuth, requireActiveAccess, async (req, res, next) => {
    try {
      const symbol = String(req.query.symbol || '').toUpperCase().trim();
      const exchange = (String(req.query.exchange || 'BINANCE').toUpperCase().trim()) as any;
      const marketType = (String(req.query.marketType || 'SPOT').toUpperCase().trim()) as any;
      const timeframe = String(req.query.timeframe || '15m').trim();

      if (!symbol) {
        res.status(400).json({ error: 'BAD_REQUEST', message: 'symbol query parameter is required' });
        return;
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });

      let closed = false;
      let lastObTs = 0;
      let lastTradeKey = '';
      let lastCandleCount = -1;
      let lastWallSig = '';
      let tickCount = 0;

      const pushUpdate = async (force = false) => {
        if (closed || res.writableEnded || res.destroyed) return;
        try {
          const [orderBook, trades] = await Promise.all([
            ctx.marketState.getOrderBook(exchange, marketType, symbol),
            ctx.marketState.getTrades(exchange, marketType, symbol),
          ]);
          const walls = ctx.wallEngine
            .getActiveWalls(symbol, marketType)
            .filter((w) => w.exchange === exchange || w.isAggregated);

          const obTs = orderBook?.timestamp ?? 0;
          const tradeKey = trades.length > 0 ? `${trades.length}:${trades[0].timestamp}:${trades[0].price}` : '0';
          const wallSig = walls.map((w) => `${w.id}:${w.volumeUsd}:${w.state}`).join('|');

          tickCount++;
          const includeCandles = force || tickCount % 8 === 0;
          const candles = includeCandles
            ? ctx.marketState.getCandles(exchange, marketType, symbol, 100, timeframe)
            : undefined;

          const changed =
            force ||
            obTs !== lastObTs ||
            tradeKey !== lastTradeKey ||
            wallSig !== lastWallSig ||
            (candles !== undefined && candles.length !== lastCandleCount);

          if (!changed) return;

          lastObTs = obTs;
          lastTradeKey = tradeKey;
          lastWallSig = wallSig;
          if (candles !== undefined) lastCandleCount = candles.length;

          const payload: Record<string, unknown> = {
            orderBook,
            trades,
            walls,
          };
          if (candles !== undefined) payload.candles = candles;

          res.write(`event: focus_update\ndata: ${JSON.stringify(payload)}\n\n`);
        } catch {
        }
      };

      await pushUpdate(true);

      const timer = setInterval(() => {
        void pushUpdate(false);
      }, 250);

      const heartbeat = setInterval(() => {
        if (!closed && !res.writableEnded && !res.destroyed) {
          res.write(`: hb\n\n`);
        }
      }, 15_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(timer);
        clearInterval(heartbeat);
        try {
          res.end();
        } catch {
        }
      };

      req.on('close', cleanup);
      res.on('close', cleanup);
      res.on('error', cleanup);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
