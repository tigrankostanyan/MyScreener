import catchAsync from '../utils/catchAsync.js';
import { subscriptionRepo } from '../repositories/index.js';
import { SSEManager } from '../services/realtime/sseManager.js';
import { WallEngine } from '../services/wall-engine/WallEngine.js';
import { MarketStateService } from '../services/market-data/MarketStateService.js';
import { ConnectorManager } from '../services/connectors/ConnectorManager.js';
import { getPlanDefinition } from '../services/billing/planConfig.js';

const FOCUS_BOOK_LEVELS = 100;
const FOCUS_TRADES = 150;

export const realtimeController = {
  stream: catchAsync(async (req, res) => {
    const sseManager = SSEManager.getInstance();
    const wallEngine = WallEngine.getInstance();

    // TEMP_PUBLIC_SCREENER: allow guest SSE connections when req.user is absent.
    const guestId = `guest_${Math.random().toString(36).substring(2, 10)}`;
    const user = req.user ?? ({ id: guestId, role: 'USER', email: '' } as any);

    let allowedExchanges: string[] | undefined;
    if (req.user && (user.role || '').toUpperCase() !== 'ADMIN') {
      const subscription = await subscriptionRepo.getByUser(user.id);
      allowedExchanges = getPlanDefinition(subscription.plan).limits.allowedExchanges;
    }

    // Optional client-side exchange narrowing (?exchanges=BINANCE,BYBIT) to cut browser traffic/CPU.
    // Always intersected with plan limits so clients can only narrow, never expand entitlements.
    const rawExchanges = typeof req.query.exchanges === 'string' ? req.query.exchanges : '';
    const requestedExchanges = rawExchanges
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((s) => /^[A-Z0-9_]{2,24}$/.test(s));

    let effectiveExchanges = allowedExchanges;
    if (requestedExchanges.length > 0) {
      if (allowedExchanges && allowedExchanges.length > 0) {
        const planSet = new Set(allowedExchanges);
        const narrowed = requestedExchanges.filter((ex) => planSet.has(ex));
        effectiveExchanges = narrowed.length > 0 ? narrowed : allowedExchanges;
      } else {
        effectiveExchanges = Array.from(new Set(requestedExchanges));
      }
    }

    const rawMt = typeof req.query.marketType === 'string' ? req.query.marketType.trim().toUpperCase() : '';
    const marketTypeScope = rawMt === 'SPOT' || rawMt === 'FUTURES' ? rawMt : undefined;

    const clientId = `sse_${user.id}_${Math.random().toString(36).substring(2, 9)}`;
    const supportsDelta = req.query.delta === '1';
    const skipSnapshot = req.query.skipSnapshot === '1';
    const added = sseManager.addClient(clientId, user, res, effectiveExchanges, supportsDelta, skipSnapshot, marketTypeScope);
    if (added) {
      const activeWalls = wallEngine.getActiveWalls();
      const filteredWalls = activeWalls.filter((w) => {
        if (effectiveExchanges && !effectiveExchanges.includes(w.exchange)) return false;
        if (marketTypeScope && w.marketType !== marketTypeScope) return false;
        return true;
      });
      sseManager.sendToClient(clientId, 'walls_snapshot', filteredWalls);
    }
  }),

  focus: catchAsync(async (req, res) => {
    const symbol = String(req.query.symbol || '').toUpperCase().trim();
    const exchange = String(req.query.exchange || 'BINANCE').toUpperCase().trim() as any;
    const marketType = String(req.query.marketType || 'SPOT').toUpperCase().trim() as any;
    const timeframe = String(req.query.timeframe || '15m').trim();

    if (!symbol) {
      res.status(400).json({ error: 'BAD_REQUEST', message: 'symbol query parameter is required' });
      return;
    }

    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();

    // Ensure connector streams live depth & trades for the focused symbol.
    ConnectorManager.getInstance().subscribeSymbols(exchange, [symbol], marketType);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    let closed = false;
    let lastObTs = 0;
    let lastTradeKey = '';
    let lastTickerKey = '';
    let lastCandleCount = -1;
    let lastWallSig = '';
    let tickCount = 0;

    const pushUpdate = async (force = false) => {
      if (closed || res.writableEnded || res.destroyed) return;
      try {
        let [ticker, orderBook, trades] = await Promise.all([
          marketState.getTicker(exchange, marketType, symbol),
          marketState.getOrderBook(exchange, marketType, symbol),
          marketState.getTrades(exchange, marketType, symbol),
        ]);

        // Resilient fallback: if a focused Binance symbol's WS trade stream is silent > 3s,
        // refresh recent aggTrades (weight 1) every 2s so the Focus Trade Tape never freezes.
        const latestTradeAgeMs = trades.length > 0 ? Date.now() - trades[0].timestamp : Infinity;
        if (exchange === 'BINANCE' && latestTradeAgeMs > 3000 && tickCount % 8 === 0) {
          try {
            const aggUrl =
              marketType === 'FUTURES'
                ? `https://fapi.binance.com/fapi/v1/aggTrades?symbol=${encodeURIComponent(symbol)}&limit=20`
                : `https://api.binance.com/api/v3/trades?symbol=${encodeURIComponent(symbol)}&limit=20`;
            const aggRes = await fetch(aggUrl, { signal: AbortSignal.timeout(2500) });
            if (aggRes.ok) {
              const raw: any[] = await aggRes.json();
              if (Array.isArray(raw) && raw.length > 0) {
                const newestExistingTs = trades[0]?.timestamp ?? 0;
                const newestExistingId = trades[0]?.id ?? '';
                let addedAny = false;
                for (let i = 0; i < raw.length; i++) {
                  const r = raw[i];
                  const ts = Number(r.T ?? r.time) || Date.now();
                  const id = String(r.a ?? r.id ?? ts);
                  if (ts < newestExistingTs || (ts === newestExistingTs && id === newestExistingId)) continue;
                  const px = parseFloat(r.p ?? r.price ?? '0');
                  const qty = parseFloat(r.q ?? r.qty ?? '0');
                  if (!(px > 0 && qty > 0)) continue;
                  await marketState.addTrade({
                    id,
                    symbol,
                    exchange,
                    marketType,
                    price: px,
                    amount: qty,
                    usdVolume: px * qty,
                    side: (r.m ?? r.isBuyerMaker) ? 'SELL' : 'BUY',
                    timestamp: ts,
                  });
                  addedAny = true;
                }
                if (addedAny) {
                  trades = await marketState.getTrades(exchange, marketType, symbol);
                }
              }
            }
          } catch {
          }
        }
        const walls = wallEngine
          .getActiveWalls(symbol, marketType)
          .filter((w) => w.exchange === exchange || w.isAggregated);

        const obTs = orderBook?.timestamp ?? 0;
        const tradeKey =
          trades.length > 0 ? `${trades[0].id}:${trades[0].timestamp}:${trades[0].price}` : '0';
        const tickerKey = ticker ? `${ticker.lastPrice}:${ticker.markPrice ?? ''}:${ticker.timestamp}` : '';
        const wallSig = walls.map((w) => `${w.id}:${w.volumeUsd}:${w.state}`).join('|');

        tickCount++;
        const includeCandles = force || tickCount % 8 === 0;
        const candles = includeCandles
          ? await marketState.getCandlesAsync(exchange, marketType, symbol, 100, timeframe)
          : undefined;

        const changed =
          force ||
          obTs !== lastObTs ||
          tradeKey !== lastTradeKey ||
          tickerKey !== lastTickerKey ||
          wallSig !== lastWallSig ||
          (candles !== undefined && candles.length !== lastCandleCount);

        if (!changed) return;

        lastObTs = obTs;
        lastTradeKey = tradeKey;
        lastTickerKey = tickerKey;
        lastWallSig = wallSig;
        if (candles !== undefined) lastCandleCount = candles.length;

        const payload: Record<string, unknown> = {
          ticker,
          orderBook: orderBook
            ? { ...orderBook, bids: orderBook.bids.slice(0, FOCUS_BOOK_LEVELS), asks: orderBook.asks.slice(0, FOCUS_BOOK_LEVELS) }
            : orderBook,
          trades: trades.slice(0, FOCUS_TRADES),
          walls,
        };
        if (candles !== undefined) payload.candles = candles;

        res.write(`event: focus_update\ndata: ${JSON.stringify(payload)}\n\n`);
      } catch {}
    };

    await pushUpdate(true);

    const timer = setInterval(() => {
      void pushUpdate(false);
    }, 250);

    const heartbeat = setInterval(() => {
      if (!closed && !res.writableEnded && !res.destroyed) {
        res.write(': hb\n\n');
      }
    }, 15_000);

    const cleanup = () => {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      clearInterval(heartbeat);
      try {
        res.end();
      } catch {}
    };

    req.on('close', cleanup);
    res.on('close', cleanup);
    res.on('error', cleanup);
  }),
};

export default realtimeController;
