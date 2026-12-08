import { watchlistRepo, subscriptionRepo } from '../repositories/index.js';
import { MarketStateService } from './market-data/MarketStateService.js';
import { WhaleTracerService } from './market-data/WhaleTracerService.js';
import {
  ExchangeFlowService,
  type ExchangeFlowDirection,
  type FlowVenueType,
} from './market-data/ExchangeFlowService.js';
import { WallEngine } from './wall-engine/WallEngine.js';
import { getPlanDefinition } from './billing/planConfig.js';
import { AppError } from '../utils/appError.js';
import type { ExchangeId, MarketType, ScreenerFilters, UserProfile } from '../types/index.js';

export const marketService = {
  async getTickers(filters: ScreenerFilters, viewer?: UserProfile, limit?: number) {
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    let tickers = await marketState.filterTickers(filters);

    if (filters.onlyWithWalls) {
      const activeWalls = wallEngine.getActiveWalls();
      const wallSymbols = new Set(activeWalls.map((w) => w.symbol));
      tickers = tickers.filter((t) => wallSymbols.has(t.symbol));
    }

    if (filters.onlyWatchlist) {
      if (!viewer?.id) {
        return { count: 0, data: [] };
      }
      const watchlists = await watchlistRepo.findByUser(viewer.id);
      const wlSymbols = new Set(
        watchlists.flatMap((w) => w.items.map((i) => `${i.exchange}:${i.symbol}`)),
      );
      tickers = tickers.filter((t) => wlSymbols.has(`${t.exchange}:${t.symbol}`));
    }

    if (viewer && (viewer.role || '').toUpperCase() !== 'ADMIN') {
      const subscription = await subscriptionRepo.getByUser(viewer.id);
      const allowedSet = new Set<string>(
        getPlanDefinition(subscription.plan).limits.allowedExchanges,
      );
      tickers = tickers.filter((t) => allowedSet.has(t.exchange));
    }

    if (Number.isFinite(limit) && (limit as number) > 0) {
      tickers = tickers.slice(0, limit);
    }

    return { count: tickers.length, data: tickers };
  },

  async getSymbolDetail(
    symbol: string,
    exchange: ExchangeId = 'BINANCE',
    marketType: MarketType = 'SPOT',
    timeframe = '1h',
  ) {
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    const cleanSymbol = symbol.toUpperCase().trim();

    const ticker = await marketState.getTicker(exchange, marketType, cleanSymbol);
    if (!ticker) {
      throw new AppError(
        `No market data available for ${cleanSymbol} on ${exchange} ${marketType}`,
        404,
        'SYMBOL_NOT_FOUND',
      );
    }

    const [orderBook, trades] = await Promise.all([
      marketState.getOrderBook(exchange, marketType, cleanSymbol),
      marketState.getTrades(exchange, marketType, cleanSymbol),
    ]);
    const candles = marketState.getCandles(exchange, marketType, cleanSymbol, 80, timeframe);
    const walls = wallEngine
      .getActiveWalls(cleanSymbol, marketType)
      .filter((w) => w.exchange === exchange || w.isAggregated);

    return { ticker, orderBook, trades, candles, walls };
  },

  async getCandles(
    symbol: string,
    exchange: ExchangeId = 'BINANCE',
    marketType: MarketType = 'SPOT',
    timeframe = '1h',
    limit = 60,
  ) {
    const cleanSymbol = symbol.toUpperCase().trim();
    const capped = Math.min(200, Math.max(10, limit));
    const candles = await MarketStateService.getInstance().getCandlesAsync(
      exchange,
      marketType,
      cleanSymbol,
      capped,
      timeframe,
    );
    return { symbol: cleanSymbol, exchange, marketType, timeframe, candles };
  },

  async getWhaleTrades(symbol: string, minVolumeUsd = 10_000) {
    return WhaleTracerService.getInstance().getWhaleTrades(
      symbol.toUpperCase().trim(),
      minVolumeUsd,
    );
  },

  async traceWallet(address: string, coin = 'BTC', referenceVolumeUsd = 10_000) {
    return WhaleTracerService.getInstance().traceWallet(
      address.trim(),
      coin,
      referenceVolumeUsd,
    );
  },

  async getWhaleFlows(params: {
    minUsd: number;
    direction: ExchangeFlowDirection | 'ALL';
    venueType: FlowVenueType | 'ALL';
    exchange: string;
    asset?: string;
    forceRefresh: boolean;
  }) {
    return ExchangeFlowService.getInstance().getExchangeFlows(params);
  },
};

export default marketService;
