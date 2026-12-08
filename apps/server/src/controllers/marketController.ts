import { Request, Response, NextFunction } from 'express';
import { DatabaseService } from '../db/database.js';
import { MarketStateService } from '../services/market-data/MarketStateService.js';
import { WhaleTracerService } from '../services/market-data/WhaleTracerService.js';
import {
  ExchangeFlowService,
  type ExchangeFlowDirection,
  type FlowVenueType,
} from '../services/market-data/ExchangeFlowService.js';
import { WallEngine } from '../services/wall-engine/WallEngine.js';
import {
  ExchangeId,
  MarketTicker,
  MarketType,
  ScreenerFilters
} from '../types/index.js';
import { getPlanDefinition } from '../services/billing/planConfig.js';

export class MarketController {
  constructor(
    private readonly marketState: MarketStateService,
    private readonly wallEngine: WallEngine,
    private readonly db: DatabaseService
  ) {}

  private buildFilters(req: Request): ScreenerFilters {
    return {
      searchQuery: (req.query.searchQuery as string) || '',
      category: (req.query.category as any) || 'ALL',
      marketType: (req.query.marketType as any) || 'ALL',
      exchanges: req.query.exchanges ? (req.query.exchanges as string).split(',') as any : [],
      excludedExchanges: req.query.excludedExchanges ? (req.query.excludedExchanges as string).split(',') as any : [],
      requiredVenues: req.query.requiredVenues
        ? (req.query.requiredVenues as string)
            .split(',')
            .map((entry) => entry.trim())
            .filter(Boolean)
            .map((entry) => {
              const [exchange, marketType] = entry.split(':');
              if (!exchange || (marketType !== 'SPOT' && marketType !== 'FUTURES')) return null;
              return { exchange: exchange.toUpperCase() as ExchangeId, marketType: marketType as MarketType };
            })
            .filter((v): v is { exchange: ExchangeId; marketType: MarketType } => v !== null)
        : [],
      venueMatchMode: req.query.venueMatchMode === 'ANY' ? 'ANY' : 'ALL',
      quoteAssets: req.query.quoteAssets ? (req.query.quoteAssets as string).split(',').filter(Boolean).map(q => q.toUpperCase()) : [],
      symbols: req.query.symbols ? (req.query.symbols as string).split(',').filter(Boolean).map(s => s.toUpperCase()) : [],
      excludedSymbols: req.query.excludedSymbols ? (req.query.excludedSymbols as string).split(',').filter(Boolean).map(s => s.toUpperCase()) : [],
      priceMin: req.query.priceMin ? parseFloat(req.query.priceMin as string) : undefined,
      priceMax: req.query.priceMax ? parseFloat(req.query.priceMax as string) : undefined,
      changeMin: req.query.changeMin ? parseFloat(req.query.changeMin as string) : undefined,
      changeMax: req.query.changeMax ? parseFloat(req.query.changeMax as string) : undefined,
      changeTimeframe: (req.query.changeTimeframe as any) || undefined,
      timeframe: (req.query.timeframe as any) || '1d',
      volumeMinUsd: req.query.volumeMinUsd ? parseFloat(req.query.volumeMinUsd as string) : undefined,
      volumeMaxUsd: req.query.volumeMaxUsd ? parseFloat(req.query.volumeMaxUsd as string) : undefined,
      volumeTimeframe: (req.query.volumeTimeframe as any) || undefined,
      spreadMin: req.query.spreadMin ? parseFloat(req.query.spreadMin as string) : undefined,
      spreadMax: req.query.spreadMax ? parseFloat(req.query.spreadMax as string) : undefined,
      fundingRateMin: req.query.fundingRateMin ? parseFloat(req.query.fundingRateMin as string) : undefined,
      fundingRateMax: req.query.fundingRateMax ? parseFloat(req.query.fundingRateMax as string) : undefined,
      oiChangeMin: req.query.oiChangeMin ? parseFloat(req.query.oiChangeMin as string) : undefined,
      oiChangeMax: req.query.oiChangeMax ? parseFloat(req.query.oiChangeMax as string) : undefined,
      oiChangeTimeframe: (req.query.oiChangeTimeframe as any) || undefined,
      onlyWithWalls: req.query.onlyWithWalls === 'true',
      onlyWatchlist: req.query.onlyWatchlist === 'true',
      hideBlacklisted: req.query.hideBlacklisted !== 'false',
      sortBy: (req.query.sortBy as any) || 'volumeUsd',
      sortOrder: (req.query.sortOrder as any) || 'desc'
    };
  }

  tickers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = this.buildFilters(req);
      let tickers = await this.marketState.filterTickers(filters);

      if (filters.onlyWithWalls) {
        const activeWalls = this.wallEngine.getActiveWalls();
        const wallSymbols = new Set(activeWalls.map((w) => w.symbol));
        tickers = tickers.filter((t) => wallSymbols.has(t.symbol));
      }

      if (filters.onlyWatchlist) {
        const userId = req.user?.id;
        if (!userId) {
          res.json({ count: 0, data: [] });
          return;
        }
        const watchlists = await this.db.getWatchlists(userId);
        const wlSymbols = new Set(watchlists.flatMap((w) => w.items.map((i) => `${i.exchange}:${i.symbol}`)));
        tickers = tickers.filter((t) => wlSymbols.has(`${t.exchange}:${t.symbol}`));
      }

      const viewer = req.user;
      if (viewer && (viewer.role || '').toUpperCase() !== 'ADMIN') {
        const subscription = await this.db.getUserSubscription(viewer.id);
        const allowedSet = new Set<string>(getPlanDefinition(subscription.plan).limits.allowedExchanges);
        tickers = tickers.filter((t) => allowedSet.has(t.exchange));
      }

      const limit = Number(req.query.limit);
      if (Number.isFinite(limit) && limit > 0) {
        tickers = tickers.slice(0, limit);
      }

      res.json({ count: tickers.length, data: tickers });
    } catch (err) {
      next(err);
    }
  };

  symbolDetail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const symbol = req.params.symbol.toUpperCase().trim();
      const exchange = (req.query.exchange as ExchangeId) || 'BINANCE';
      const marketType = (req.query.marketType as MarketType) || 'SPOT';

      const ticker = await this.marketState.getTicker(exchange, marketType, symbol);
      if (!ticker) {
        res.status(404).json({
          error: 'SYMBOL_NOT_FOUND',
          message: `No market data available for ${symbol} on ${exchange} ${marketType}`
        });
        return;
      }

      const orderBook = await this.marketState.getOrderBook(exchange, marketType, symbol);
      const trades = await this.marketState.getTrades(exchange, marketType, symbol);
      const timeframe = (req.query.timeframe as string) || '1h';
      const candles = this.marketState.getCandles(exchange, marketType, symbol, 80, timeframe);
      const walls = this.wallEngine
        .getActiveWalls(symbol, marketType)
        .filter((w) => w.exchange === exchange || w.isAggregated);

      res.json({
        ticker,
        orderBook,
        trades,
        candles,
        walls
      });
    } catch (e: any) {
      next(e);
    }
  };

  candles = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const symbol = req.params.symbol.toUpperCase().trim();
      const exchange = (req.query.exchange as ExchangeId) || 'BINANCE';
      const marketType = (req.query.marketType as MarketType) || 'SPOT';
      const timeframe = (req.query.timeframe as string) || '1h';
      const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 60));

      const candles = await this.marketState.getCandlesAsync(exchange, marketType, symbol, limit, timeframe);
      res.json({ symbol, exchange, marketType, timeframe, candles });
    } catch (e: any) {
      next(e);
    }
  };

  whaleTrades = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const symbol = req.params.symbol.toUpperCase().trim();
      const minVolumeUsd = Number(req.query.minVolumeUsd) || 10_000;
      const result = await WhaleTracerService.getInstance().getWhaleTrades(symbol, minVolumeUsd);
      res.json(result);
    } catch (e: any) {
      next(e);
    }
  };

  traceWallet = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const address = req.params.address.trim();
      const coin = (req.query.coin as string) || 'BTC';
      const referenceVolumeUsd = Number(req.query.referenceVolumeUsd) || 10_000;
      const analysis = await WhaleTracerService.getInstance().traceWallet(address, coin, referenceVolumeUsd);
      res.json(analysis);
    } catch (e: any) {
      next(e);
    }
  };

  whaleFlows = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const minUsd = Number(req.query.minUsd);
      const rawDir = String(req.query.direction || 'ALL').toUpperCase();
      const direction: ExchangeFlowDirection | 'ALL' =
        rawDir === 'INFLOW' || rawDir === 'OUTFLOW' || rawDir === 'EXCHANGE_TRANSFER' ? rawDir : 'ALL';
      const rawVenue = String(req.query.venueType || 'ALL').toUpperCase();
      const venueType: FlowVenueType | 'ALL' = rawVenue === 'CEX' || rawVenue === 'DEX' ? rawVenue : 'ALL';
      const exchange = typeof req.query.exchange === 'string' ? req.query.exchange : 'ALL';
      const asset = typeof req.query.asset === 'string' ? req.query.asset : undefined;
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

      const result = await ExchangeFlowService.getInstance().getExchangeFlows({
        minUsd: Number.isFinite(minUsd) && minUsd >= 0 ? minUsd : 50_000,
        direction,
        venueType,
        exchange,
        asset,
        forceRefresh,
      });
      res.json(result);
    } catch (e: any) {
      next(e);
    }
  };
}
