import './env.js';

import type { Express } from 'express';
import { buildServerContext, ServerContext } from './context.js';
import { createApp } from './app.js';
import { seedAdmin } from './services/auth/AdminSeeder.js';
import { DetectedWall, MarketTicker } from './types/index.js';
import { MetricsService } from './services/observability/MetricsService.js';

export interface ApiInstance {
  app: Express;
  ctx: ServerContext;
  stop(): Promise<void>;
}

let instance: Promise<ApiInstance> | null = null;

export function startApi(): Promise<ApiInstance> {
  if (!instance) {
    instance = boot().catch((err) => {
      instance = null;
      throw err;
    });
  }
  return instance;
}

async function boot(): Promise<ApiInstance> {
  const ctx = buildServerContext();
  await ctx.db.initialize();

  await seedAdmin(ctx.db, ctx.authService);

  ctx.notificationWorker.start(1000);

  const metrics = MetricsService.getInstance();

  ctx.connectorManager.onTicker((ticker: MarketTicker) => {
    metrics.inc('market_tickers_total', { exchange: ticker.exchange });
    ctx.marketState.updateTicker(ticker).catch(err => console.error('[Ticker] Error:', err));
    ctx.alertEngine.evaluateTicker(ticker).catch(err => console.error('[Alert] Ticker eval error:', err));
  });

  ctx.connectorManager.onOrderBook((orderBook) => {
    ctx.marketState.updateOrderBook(orderBook).catch(err => console.error('[OrderBook] Error:', err));
    ctx.wallEngine.processOrderBook(orderBook).catch(err => console.error('[Wall] Process error:', err));
  });

  ctx.connectorManager.onTrade((trade) => {
    ctx.marketState.addTrade(trade).catch(err => console.error('[Trade] Error:', err));
  });

  ctx.wallEngine.onWallEvent((wall: DetectedWall, eventType: string) => {
    metrics.inc('wall_events_total', { eventType });
    if (eventType === 'CONFIRMED') {
      ctx.alertEngine.evaluateWall(wall).catch(err => console.error('[Alert] Wall eval error:', err));
      ctx.sseManager.broadcastAll('wall_event', { wall, eventType });
    } else if (eventType === 'FILLED' || (eventType === 'REMOVED' && wall.durationSeconds >= 10)) {
      ctx.sseManager.broadcastAll('wall_event', { wall, eventType });
    }
  });

  ctx.alertEngine.onAlertTrigger((trigger) => {
    metrics.inc('alerts_triggered_total');
    if (trigger.userId) {
      ctx.sseManager.broadcastUser(trigger.userId, 'alert_trigger', trigger);
    } else {
      ctx.sseManager.broadcastAll('alert_trigger', trigger);
    }
  });

  if (process.env.NODE_ENV === 'production' && !process.env.METRICS_TOKEN) {
    console.warn('[Config] METRICS_TOKEN is not set in production — /api/metrics is publicly readable.');
  }
  if ((process.env.TRADING_KILL_SWITCH || '').trim().toLowerCase() === 'true') {
    console.warn('[Config] TRADING_KILL_SWITCH is enabled — all new orders will be rejected.');
  }

  const defaultExchanges = ['BINANCE', 'BYBIT', 'OKX', 'MEXC', 'GATE', 'BITGET', 'KUCOIN', 'HYPERLIQUID', 'ASTERDEX', 'KRAKEN', 'BINGX', 'LIGHTER', 'STOCK_EXCHANGE'] as const;

  metrics.registerGauge('sse_active_connections', () => ctx.sseManager.getActiveClientCount());
  for (const exchange of defaultExchanges) {
    metrics.registerGauge(
      'connector_up',
      () => (ctx.connectorManager.getConnectorStatuses().find((s) => s.exchange === exchange)?.connected ? 1 : 0),
      { exchange }
    );
  }

  ctx.connectorManager.startAll([...defaultExchanges]).catch((err) => {
    console.error('[ConnectorManager] Background startup error:', err);
  });

  const timers: NodeJS.Timeout[] = [];

  let broadcastingTickers = false;
  timers.push(setInterval(async () => {
    if (broadcastingTickers || ctx.sseManager.getActiveClientCount() === 0) return;
    broadcastingTickers = true;
    try {
      const tickers = await ctx.marketState.getAllTickers();

      const grouped = new Map<string, typeof tickers>();
      for (const t of tickers) {
        const bucket = grouped.get(t.exchange);
        if (bucket) {
          bucket.push(t);
        } else {
          grouped.set(t.exchange, [t]);
        }
      }

      ctx.sseManager.broadcastTickers(tickers, grouped);
    } catch (err) {
      console.error('[SSE] Broadcast tickers error:', err);
    } finally {
      broadcastingTickers = false;
    }
  }, 200));

  timers.push(setInterval(async () => {
    try {
      await ctx.db.cleanupExpiredSessions();
    } catch (e: any) {
      console.error('[Job] Session cleanup error:', e.message);
    }
  }, 60 * 60 * 1000));

  timers.push(setInterval(async () => {
    try {
      console.log('[Job] Running 90-day historical wall retention cleanup...');
      await ctx.db.cleanOldWallHistory(90);
    } catch (e: any) {
      console.error('[Job] Retention cleanup error:', e.message);
    }
  }, 6 * 60 * 60 * 1000));

  timers.push(setInterval(async () => {
    try {
      const refreshed = await ctx.tradingService.refreshOpenOrders();
      if (refreshed > 0) {
        console.log(`[Job] Reconciled ${refreshed} open live order(s).`);
      }
    } catch (e: any) {
      console.error('[Job] Order reconciliation error:', e.message);
    }
  }, 30 * 1000));

  const app = createApp(ctx);

  return {
    app,
    ctx,
    async stop() {
      for (const timer of timers) clearInterval(timer);
      ctx.notificationWorker.stop();
      await ctx.connectorManager.stopAll();
      await ctx.db.close();
    },
  };
}
