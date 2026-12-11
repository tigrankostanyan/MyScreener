import type { Request } from 'express';
import catchAsync from '../utils/catchAsync.js';
import { marketService } from '../services/market.js';
import { LiquidationFeedService } from '../services/market-data/LiquidationFeedService.js';
import type {
  ExchangeFlowDirection,
  FlowVenueType,
} from '../services/market-data/ExchangeFlowService.js';
import type { ExchangeId, MarketType, ScreenerFilters } from '../types/index.js';

function parseVenueList(raw: unknown): Array<{ exchange: ExchangeId; marketType: MarketType }> {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  return raw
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
    .filter((v): v is { exchange: ExchangeId; marketType: MarketType } => v !== null);
}

function buildFilters(req: Request): ScreenerFilters {
  return {
    searchQuery: (req.query.searchQuery as string) || '',
    category: (req.query.category as any) || 'ALL',
    marketType: (req.query.marketType as any) || 'ALL',
    exchanges: req.query.exchanges ? ((req.query.exchanges as string).split(',') as any) : [],
    excludedExchanges: req.query.excludedExchanges
      ? ((req.query.excludedExchanges as string).split(',') as any)
      : [],
    excludedVenues: parseVenueList(req.query.excludedVenues),
    excludeBaseAcrossVenues: req.query.excludeBaseAcrossVenues === '1',
    requiredVenues: parseVenueList(req.query.requiredVenues),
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

  liquidations: catchAsync(async (req, res) => {
    const minUsd = Number(req.query.minUsd);
    const limit = Number(req.query.limit);
    const rawSide = String(req.query.side || 'ALL').toUpperCase();
    const side: 'ALL' | 'LONG' | 'SHORT' =
      rawSide === 'LONG' || rawSide === 'SHORT' ? rawSide : 'ALL';
    const result = LiquidationFeedService.getInstance().getFeed({
      minUsd: Number.isFinite(minUsd) && minUsd >= 0 ? minUsd : 0,
      side,
      exchange: typeof req.query.exchange === 'string' ? req.query.exchange : 'ALL',
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      limit: Number.isFinite(limit) && limit > 0 ? limit : 150,
    });
    res.json(result);
  }),

  arbRatio: catchAsync(async (req, res) => {
    const buySymbol = String(req.query.buySymbol || '').trim();
    const sellSymbol = String(req.query.sellSymbol || '').trim();
    const buyExchange = String(req.query.buyExchange || 'BINANCE').toUpperCase().trim() as ExchangeId;
    const sellExchange = String(req.query.sellExchange || 'BYBIT').toUpperCase().trim() as ExchangeId;
    const buyMarketType = (String(req.query.buyMarketType || 'SPOT').toUpperCase() === 'FUTURES'
      ? 'FUTURES'
      : 'SPOT') as MarketType;
    const sellMarketType = (String(req.query.sellMarketType || 'FUTURES').toUpperCase() === 'FUTURES'
      ? 'FUTURES'
      : 'SPOT') as MarketType;
    const days = Number(req.query.days) || 15;

    if (!buySymbol || !sellSymbol) {
      res.status(400).json({ error: 'BAD_REQUEST', message: 'buySymbol and sellSymbol are required' });
      return;
    }

    const result = await marketService.getArbRatio({
      buySymbol,
      buyExchange,
      buyMarketType,
      sellSymbol,
      sellExchange,
      sellMarketType,
      days,
    });
    res.json(result);
  }),

  arbRatiosBatch: catchAsync(async (req, res) => {
    const body = (req.body || {}) as {
      pairs?: Array<{
        id?: string;
        buySymbol?: string;
        buyExchange?: string;
        buyMarketType?: string;
        sellSymbol?: string;
        sellExchange?: string;
        sellMarketType?: string;
      }>;
      days?: number;
    };

    if (!Array.isArray(body.pairs) || body.pairs.length === 0) {
      res.status(400).json({ error: 'BAD_REQUEST', message: 'pairs array is required' });
      return;
    }

    const normalized = body.pairs
      .slice(0, 30)
      .filter((p) => p && typeof p.buySymbol === 'string' && typeof p.sellSymbol === 'string')
      .map((p) => ({
        id: typeof p.id === 'string' ? p.id : undefined,
        buySymbol: String(p.buySymbol).trim(),
        buyExchange: String(p.buyExchange || 'BINANCE').toUpperCase().trim() as ExchangeId,
        buyMarketType: (String(p.buyMarketType || 'SPOT').toUpperCase() === 'FUTURES'
          ? 'FUTURES'
          : 'SPOT') as MarketType,
        sellSymbol: String(p.sellSymbol).trim(),
        sellExchange: String(p.sellExchange || 'BYBIT').toUpperCase().trim() as ExchangeId,
        sellMarketType: (String(p.sellMarketType || 'FUTURES').toUpperCase() === 'FUTURES'
          ? 'FUTURES'
          : 'SPOT') as MarketType,
      }));

    const days = Number(body.days) || 15;
    const results = await marketService.getArbRatiosBatch(normalized, days);
    res.json({ results });
  }),

  /** Per-venue data coverage: how many tickers carry each screener-relevant field. */
  diagnostics: catchAsync(async (_req, res) => {
    const { MarketStateService } = await import('../services/market-data/MarketStateService.js');
    const all = await MarketStateService.getInstance().getAllTickers();
    const fields = [
      'lastPrice', 'volumeUsd', 'spreadPercent', 'fundingRate', 'openInterest',
      'ma20Distance', 'ma50Distance', 'ma200Distance', 'athDistance', 'atlDistance', 'volatility24h',
    ] as const;
    const tfFields = ['changesByTimeframe', 'volumesByTimeframe', 'oiChangesByTimeframe'] as const;
    const venues: Record<string, any> = {};
    for (const t of all) {
      const k = `${t.exchange}:${t.marketType}`;
      const v = (venues[k] ??= { count: 0, fields: {}, tf: {} });
      v.count++;
      for (const f of fields) {
        const val = (t as any)[f];
        if (val !== undefined && val !== null && !(typeof val === 'number' && !Number.isFinite(val))) {
          v.fields[f] = (v.fields[f] ?? 0) + 1;
        }
      }
      for (const f of tfFields) {
        const obj = (t as any)[f];
        if (!obj) continue;
        for (const [tf, val] of Object.entries(obj)) {
          if (val !== undefined) {
            const kk = `${f}.${tf}`;
            v.tf[kk] = (v.tf[kk] ?? 0) + 1;
          }
        }
      }
    }
    for (const v of Object.values(venues)) {
      v.coveragePct = {} as Record<string, number>;
      for (const [f, n] of Object.entries({ ...v.fields, ...v.tf })) {
        v.coveragePct[f] = Math.round(((n as number) / v.count) * 100);
      }
    }
    res.json({ total: all.length, venues });
  }),
};

export default marketController;
