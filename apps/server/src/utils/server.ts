import type { Express } from 'express';
import type { Server as HttpServer } from 'http';
import DB from '../models/index.js';
import { initDb, closeDb, isDbReady } from './db.js';
import { sessionRepo, wallRepo } from '../repositories/index.js';
import { seedAdmin } from '../services/auth/AdminSeeder.js';
import { AuthService } from '../services/auth/AuthService.js';
import { SSEManager } from '../services/realtime/sseManager.js';
import { MarketStateService } from '../services/market-data/MarketStateService.js';
import { LiquidationFeedService } from '../services/market-data/LiquidationFeedService.js';
import { WhaleTracerService } from '../services/market-data/WhaleTracerService.js';
import { WallEngine } from '../services/wall-engine/WallEngine.js';
import { AlertEngine } from '../services/alert-engine/AlertEngine.js';
import { ConnectorManager } from '../services/connectors/ConnectorManager.js';
import { NotificationWorker } from '../services/notifications/NotificationWorker.js';
import { MetricsService } from '../services/observability/MetricsService.js';
import { ErrorTracker } from '../services/observability/ErrorTracker.js';
import { TradingService } from '../services/trading/TradingService.js';
import type { DetectedWall, MarketTicker } from '../types/index.js';

const PORT = Number(process.env.PORT) || 3002;
const DB_RETRY_MAX_DELAY_MS = 30 * 1000;

const DEFAULT_EXCHANGES = [
  'BINANCE',
  'BYBIT',
  'OKX',
  'MEXC',
  'GATE',
  'BITGET',
  'KUCOIN',
  'HYPERLIQUID',
  'ASTERDEX',
  'KRAKEN',
  'BINGX',
  'LIGHTER',
  'STOCK_EXCHANGE',
] as const;

export interface RunningServer {
  httpServer: HttpServer;
  stop: () => Promise<void>;
}

function wireDomainEvents(): NodeJS.Timeout[] {
  const sseManager = SSEManager.getInstance();
  const marketState = MarketStateService.getInstance();
  const wallEngine = WallEngine.getInstance();
  const alertEngine = AlertEngine.getInstance();
  const connectorManager = ConnectorManager.getInstance();
  const notificationWorker = NotificationWorker.getInstance();
  const metrics = MetricsService.getInstance();
  const tradingService = TradingService.getInstance();

  connectorManager.onTicker((ticker: MarketTicker) => {
    metrics.inc('market_tickers_total', { exchange: ticker.exchange });
    marketState.updateTicker(ticker).catch((err) => console.error('[Ticker] Error:', err));
    if (isDbReady()) {
      alertEngine.evaluateTicker(ticker).catch((err) => console.error('[Alert] Ticker eval error:', err));
    }
  });

  connectorManager.onOrderBook((orderBook) => {
    marketState.updateOrderBook(orderBook).catch((err) => console.error('[OrderBook] Error:', err));
    wallEngine.processOrderBook(orderBook).catch((err) => console.error('[Wall] Process error:', err));
  });

  connectorManager.onTrade((trade) => {
    wallEngine.processTrade(trade);
    marketState.addTrade(trade).catch((err) => console.error('[Trade] Error:', err));
  });

  wallEngine.onWallEvent((wall: DetectedWall, eventType: string) => {
    metrics.inc('wall_events_total', { eventType });
    if (eventType === 'CONFIRMED') {
      if (isDbReady()) {
        alertEngine.evaluateWall(wall).catch((err) => console.error('[Alert] Wall eval error:', err));
      }
      sseManager.broadcastAll('wall_event', { wall, eventType });
    } else if (eventType === 'FILLED' || (eventType === 'REMOVED' && wall.durationSeconds >= 10)) {
      sseManager.broadcastAll('wall_event', { wall, eventType });
    }
  });

  alertEngine.onAlertTrigger((trigger) => {
    metrics.inc('alerts_triggered_total');
    if (trigger.userId) {
      sseManager.broadcastUser(trigger.userId, 'alert_trigger', trigger);
    } else {
      sseManager.broadcastAll('alert_trigger', trigger);
    }
  });

  LiquidationFeedService.getInstance().onLiquidation((ev) => {
    sseManager.broadcastAll('liquidation', ev);
  });
  WhaleTracerService.getInstance().startWhaleBadgeScanner();

  if (process.env.NODE_ENV === 'production' && !process.env.METRICS_TOKEN) {
    console.warn('[Config] METRICS_TOKEN is not set in production — /api/metrics is publicly readable.');
  }
  if ((process.env.TRADING_KILL_SWITCH || '').trim().toLowerCase() === 'true') {
    console.warn('[Config] TRADING_KILL_SWITCH is enabled — all new orders will be rejected.');
  }

  metrics.registerGauge('sse_active_connections', () => sseManager.getActiveClientCount());
  for (const exchange of DEFAULT_EXCHANGES) {
    metrics.registerGauge(
      'connector_up',
      () =>
        connectorManager.getConnectorStatuses().find((s) => s.exchange === exchange)?.connected
          ? 1
          : 0,
      { exchange },
    );
  }

  connectorManager.startAll([...DEFAULT_EXCHANGES]).catch((err) => {
    console.error('[ConnectorManager] Background startup error:', err);
  });

  const timers: NodeJS.Timeout[] = [];

  let broadcastingTickers = false;
  timers.push(
    setInterval(async () => {
      if (broadcastingTickers || sseManager.getActiveClientCount() === 0) return;
      broadcastingTickers = true;
      try {
        const dirty = marketState.drainDirtyTickers();
        if (sseManager.hasClientsNeedingFullSnapshot()) {
          const tickers = await marketState.getAllTickers();
          if (tickers.length > 0) {
            const grouped = new Map<string, typeof tickers>();
            for (const t of tickers) {
              const bucket = grouped.get(t.exchange);
              if (bucket) {
                bucket.push(t);
              } else {
                grouped.set(t.exchange, [t]);
              }
            }
            sseManager.broadcastTickers(tickers, grouped);
          }
        } else if (dirty.length > 0) {
          sseManager.broadcastDirtyTickers(dirty);
        }
      } catch (err) {
        console.error('[SSE] Broadcast tickers error:', err);
      } finally {
        broadcastingTickers = false;
      }
    }, 150),
  );

  // Periodic wall reconciliation snapshot every 30s (scoped per client exchange/marketType).
  // Real-time wall transitions already stream instantly via `wall_event`.
  timers.push(
    setInterval(() => {
      if (sseManager.getActiveClientCount() === 0) return;
      try {
        const activeWalls = wallEngine.getActiveWalls();
        sseManager.broadcastWallsSnapshot(activeWalls);
      } catch (err) {
        console.error('[SSE] Broadcast walls error:', err);
      }
    }, 30_000),
  );

  timers.push(
    setInterval(async () => {
      if (!isDbReady()) return;
      try {
        await sessionRepo.cleanupExpired();
      } catch (e: any) {
        console.error('[Job] Session cleanup error:', e.message);
      }
    }, 60 * 60 * 1000),
  );

  timers.push(
    setInterval(async () => {
      if (!isDbReady()) return;
      try {
        await wallRepo.cleanOldHistory(90);
      } catch (e: any) {
        console.error('[Job] Retention cleanup error:', e.message);
      }
    }, 6 * 60 * 60 * 1000),
  );

  timers.push(
    setInterval(async () => {
      if (!isDbReady()) return;
      try {
        await tradingService.refreshOpenOrders();
      } catch (e: any) {
        console.error('[Job] Order reconciliation error:', e.message);
      }
    }, 30 * 1000),
  );

  return timers;
}

export function startServer(app: Express): typeof DB {
  let httpServer: HttpServer | null = null;
  let timers: NodeJS.Timeout[] = [];
  let shuttingDown = false;

  process.on('unhandledRejection', (reason) => {
    const err = reason instanceof Error ? reason : new Error(String(reason));
    ErrorTracker.getInstance().capture(err, { code: 'UNHANDLED_REJECTION' });
    console.error('[Process] Unhandled rejection:', reason);
  });

  process.on('uncaughtException', (err) => {
    ErrorTracker.getInstance().capture(err, { code: 'UNCAUGHT_EXCEPTION' });
    console.error('[Process] Uncaught exception:', err);
  });

  const closeResources = async () => {
    for (const timer of timers) clearInterval(timer);
    try {
      NotificationWorker.getInstance().stop();
    } catch {}
    try {
      await ConnectorManager.getInstance().stopAll();
    } catch {}
    try {
      await closeDb();
    } catch {}
    process.exit(0);
  };

  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down gracefully...`);
    const forceExit = setTimeout(() => process.exit(1), 5_000);
    if (forceExit.unref) forceExit.unref();
    if (httpServer) {
      httpServer.close(() => {
        void closeResources();
      });
      // Immediately close keep-alive & SSE sockets so the port is freed right away on reload.
      httpServer.closeAllConnections?.();
    } else {
      void closeResources();
    }
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  const listenWithRetry = (attempt = 1) => {
    if (shuttingDown) return;
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n✅ Server started successfully on port ${PORT}`);
      console.log(`📡 API: http://localhost:${PORT}/api`);
      console.log(`🕒 ${new Date().toLocaleString()}\n`);
    });
    httpServer = server;
    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE' && attempt <= 15 && !shuttingDown) {
        const delay = Math.min(3000, attempt * 500);
        console.warn(`[Server] Port ${PORT} is busy (attempt ${attempt}), retrying in ${delay}ms...`);
        server.close();
        setTimeout(() => listenWithRetry(attempt + 1), delay);
        return;
      }
      console.error(`[Server] Failed to listen on port ${PORT}:`, err);
    });
  };

  timers = wireDomainEvents();
  listenWithRetry();

  const connectWithRetry = (attempt = 1) => {
    initDb()
      .then(async () => {
        console.log('DB connection ready');
        await seedAdmin(AuthService.getInstance());
        NotificationWorker.getInstance().start(1000);
      })
      .catch((e: any) => {
        const delay = Math.min(DB_RETRY_MAX_DELAY_MS, attempt * 3000);
        console.error(
          `DB init failed (attempt ${attempt}): ${e?.message || e}. Retrying in ${delay}ms (market feeds remain active)`,
        );
        setTimeout(() => connectWithRetry(attempt + 1), delay);
      });
  };

  connectWithRetry();
  return DB;
}

export default startServer;
