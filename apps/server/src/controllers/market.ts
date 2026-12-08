import type { Request } from 'express';
import catchAsync from '../utils/catchAsync.js';
import { marketService } from '../services/market.js';
import type {
  ExchangeFlowDirection,
  FlowVenueType,
} from '../services/market-data/ExchangeFlowService.js';
import type { ExchangeId, MarketType, ScreenerFilters } from '../types/index.js';

function buildFilters(req: Request): ScreenerFilters {
  return {
    searchQuery: (req.query.searchQuery as string) || '',
    category: (req.query.category as any) || 'ALL',
    marketType: (req.query.marketType as any) || 'ALL',
    exchanges: req.query.exchanges ? ((req.query.exchanges as string).split(',') as any) : [],
    excludedExchanges: req.query.excludedExchanges
      ? ((req.query.excludedExchanges as string).split(',') as any)
      : [],
    requiredVenues: req.query.requiredVenues
      ? (req.query.requiredVenues as string)
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean)
          .map((entry) => {
            const [exchange, marketType] = entry.split(':');
            if (!exchange || (marketType !== 'SPOT' && marketType !== 'FUTURES')) return null;
            return {
              exchange: exchange.toUpperCase() as ExchangeId,
              marketType: marketType as MarketType,
            };
          })
          .filter((v): v is { exchange: ExchangeId; marketType: MarketType } => v !== null)
      : [],
    venueMatchMode: req.query.venueMatchMode === 'ANY' ? 'ANY' : 'ALL',
    quoteAssets: req.query.quoteAssets
      ? (req.query.quoteAssets as string)
          .split(',')
          .filter(Boolean)
          .map((q) => q.toUpperCase())
      : [],
    symbols: req.query.symbols
      ? (req.query.symbols as string)
          .split(',')
          .filter(Boolean)
          .map((s) => s.toUpperCase())
      : [],
    excludedSymbols: req.query.excludedSymbols
      ? (req.query.excludedSymbols as string)
          .split(',')
          .filter(Boolean)
          .map((s) => s.toUpperCase())
      : [],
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
    fundingRateMin: req.query.fundingRateMin
      ? parseFloat(req.query.fundingRateMin as string)
      : undefined,
    fundingRateMax: req.query.fundingRateMax
      ? parseFloat(req.query.fundingRateMax as string)
      : undefined,
    oiChangeMin: req.query.oiChangeMin ? parseFloat(req.query.oiChangeMin as string) : undefined,
    oiChangeMax: req.query.oiChangeMax ? parseFloat(req.query.oiChangeMax as string) : undefined,
    oiChangeTimeframe: (req.query.oiChangeTimeframe as any) || undefined,
    onlyWithWalls: req.query.onlyWithWalls === 'true',
    onlyWatchlist: req.query.onlyWatchlist === 'true',
    hideBlacklisted: req.query.hideBlacklisted !== 'false',
    sortBy: (req.query.sortBy as any) || 'volumeUsd',
    sortOrder: (req.query.sortOrder as any) || 'desc',
  };
}

export const marketController = {
  tickers: catchAsync(async (req, res) => {
    const filters = buildFilters(req);
    const limit = Number(req.query.limit);
    const result = await marketService.getTickers(
      filters,
      req.user,
      Number.isFinite(limit) ? limit : undefined,
    );
    res.json(result);
  }),

  symbolDetail: catchAsync(async (req, res) => {
    const result = await marketService.getSymbolDetail(
      req.params.symbol,
      (req.query.exchange as ExchangeId) || 'BINANCE',
      (req.query.marketType as MarketType) || 'SPOT',
      (req.query.timeframe as string) || '1h',
    );
    res.json(result);
  }),

  candles: catchAsync(async (req, res) => {
    const result = await marketService.getCandles(
      req.params.symbol,
      (req.query.exchange as ExchangeId) || 'BINANCE',
      (req.query.marketType as MarketType) || 'SPOT',
      (req.query.timeframe as string) || '1h',
      Number(req.query.limit) || 60,
    );
    res.json(result);
  }),

  whaleTrades: catchAsync(async (req, res) => {
    const result = await marketService.getWhaleTrades(
      req.params.symbol,
      Number(req.query.minVolumeUsd) || 10_000,
    );
    res.json(result);
  }),

  traceWallet: catchAsync(async (req, res) => {
    const result = await marketService.traceWallet(
      req.params.address,
      (req.query.coin as string) || 'BTC',
      Number(req.query.referenceVolumeUsd) || 10_000,
    );
    res.json(result);
  }),

  whaleFlows: catchAsync(async (req, res) => {
    const minUsd = Number(req.query.minUsd);
    const rawDir = String(req.query.direction || 'ALL').toUpperCase();
    const direction: ExchangeFlowDirection | 'ALL' =
      rawDir === 'INFLOW' || rawDir === 'OUTFLOW' || rawDir === 'EXCHANGE_TRANSFER'
        ? rawDir
        : 'ALL';
    const rawVenue = String(req.query.venueType || 'ALL').toUpperCase();
    const venueType: FlowVenueType | 'ALL' =
      rawVenue === 'CEX' || rawVenue === 'DEX' ? rawVenue : 'ALL';

    const result = await marketService.getWhaleFlows({
      minUsd: Number.isFinite(minUsd) && minUsd >= 0 ? minUsd : 50_000,
      direction,
      venueType,
      exchange: typeof req.query.exchange === 'string' ? req.query.exchange : 'ALL',
      asset: typeof req.query.asset === 'string' ? req.query.asset : undefined,
      forceRefresh: req.query.refresh === '1' || req.query.refresh === 'true',
    });
    res.json(result);
  }),
};

export default marketController;
