import { watchlistRepo, subscriptionRepo } from '../repositories/index.js';
import { MarketStateService } from './market-data/MarketStateService.js';
import { WhaleTracerService } from './market-data/WhaleTracerService.js';
import {
  ExchangeFlowService,
  type ExchangeFlowDirection,
  type FlowVenueType,
} from './market-data/ExchangeFlowService.js';
import { WallEngine } from './wall-engine/WallEngine.js';
import { ConnectorManager } from './connectors/ConnectorManager.js';
import { getPlanDefinition } from './billing/planConfig.js';
import { AppError } from '../utils/appError.js';
import type { ExchangeId, MarketType, OrderBookLevel, OrderBookSnapshot, ScreenerFilters, UserProfile } from '../types/index.js';

async function fetchOnDemandOrderBook(
  exchange: ExchangeId,
  marketType: MarketType,
  symbol: string,
): Promise<OrderBookSnapshot | undefined> {
  try {
    let rawBids: Array<[string, string]> | undefined;
    let rawAsks: Array<[string, string]> | undefined;

    if (exchange === 'BINANCE') {
      const base =
        marketType === 'FUTURES'
          ? 'https://fapi.binance.com/fapi/v1/depth'
          : 'https://api.binance.com/api/v3/depth';
      const res = await fetch(`${base}?symbol=${encodeURIComponent(symbol)}&limit=20`, {
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        const json: any = await res.json();
        rawBids = json?.bids;
        rawAsks = json?.asks;
      }
    } else if (exchange === 'BYBIT') {
      const category = marketType === 'FUTURES' ? 'linear' : 'spot';
      const res = await fetch(
        `https://api.bybit.com/v5/market/orderbook?category=${category}&symbol=${encodeURIComponent(symbol)}&limit=25`,
        { signal: AbortSignal.timeout(3500) },
      );
      if (res.ok) {
        const json: any = await res.json();
        rawBids = json?.result?.b;
        rawAsks = json?.result?.a;
      }
    }

    if (!Array.isArray(rawBids) || !Array.isArray(rawAsks) || (rawBids.length === 0 && rawAsks.length === 0)) {
      return undefined;
    }

    const bids: OrderBookLevel[] = rawBids
      .map(([p, q]) => {
        const price = parseFloat(p);
        const amount = parseFloat(q);
        return { price, amount, usdVolume: price * amount };
      })
      .filter((l) => l.price > 0 && l.amount > 0);

    const asks: OrderBookLevel[] = rawAsks
      .map(([p, q]) => {
        const price = parseFloat(p);
        const amount = parseFloat(q);
        return { price, amount, usdVolume: price * amount };
      })
      .filter((l) => l.price > 0 && l.amount > 0);

    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(6) : 0;
    const spreadPercent = bestBid > 0 ? +((spread / bestBid) * 100).toFixed(4) : 0;

    return {
      symbol,
      exchange,
      marketType,
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: Date.now(),
    };
  } catch {
    return undefined;
  }
}

async function fetchOnDemandTrades(
  exchange: ExchangeId,
  marketType: MarketType,
  symbol: string,
): Promise<Array<{ id: string; symbol: string; exchange: ExchangeId; marketType: MarketType; price: number; amount: number; usdVolume: number; side: 'BUY' | 'SELL'; timestamp: number }>> {
  try {
    if (exchange === 'BINANCE') {
      const url =
        marketType === 'FUTURES'
          ? `https://fapi.binance.com/fapi/v1/aggTrades?symbol=${encodeURIComponent(symbol)}&limit=40`
          : `https://api.binance.com/api/v3/trades?symbol=${encodeURIComponent(symbol)}&limit=40`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) return [];
      const raw: any[] = await res.json();
      if (!Array.isArray(raw)) return [];
      return raw
        .map((r) => {
          const price = parseFloat(r.p ?? r.price ?? '0');
          const amount = parseFloat(r.q ?? r.qty ?? '0');
          const side: 'BUY' | 'SELL' = (r.m ?? r.isBuyerMaker) ? 'SELL' : 'BUY';
          return {
            id: String(r.a ?? r.id ?? `${r.T ?? r.time}`),
            symbol,
            exchange,
            marketType,
            price,
            amount,
            usdVolume: price * amount,
            side,
            timestamp: Number(r.T ?? r.time) || Date.now(),
          };
        })
        .filter((t) => t.price > 0 && t.amount > 0)
        .reverse();
    }
    if (exchange === 'BYBIT') {
      const category = marketType === 'FUTURES' ? 'linear' : 'spot';
      const res = await fetch(
        `https://api.bybit.com/v5/market/recent-trade?category=${category}&symbol=${encodeURIComponent(symbol)}&limit=40`,
        { signal: AbortSignal.timeout(4000) },
      );
      if (!res.ok) return [];
      const json: any = await res.json();
      const list: any[] = Array.isArray(json?.result?.list) ? json.result.list : [];
      return list
        .map((r) => {
          const price = parseFloat(r.price || '0');
          const amount = parseFloat(r.size || '0');
          const side: 'BUY' | 'SELL' = String(r.side || '').toUpperCase() === 'SELL' ? 'SELL' : 'BUY';
          return {
            id: String(r.execId || r.time),
            symbol,
            exchange,
            marketType,
            price,
            amount,
            usdVolume: price * amount,
            side,
            timestamp: Number(r.time) || Date.now(),
          };
        })
        .filter((t) => t.price > 0 && t.amount > 0);
    }
    return [];
  } catch {
    return [];
  }
}

export interface ArbRatioVerification {
  days: number;
  overlapDays: number;
  medianRatio: number | null;
  minRatio: number | null;
  maxRatio: number | null;
  minAbsSpreadPct: number | null;
  isPeggedToOne: boolean;
  sourceTimeframe?: '1d' | '1h';
  checkedAt: number;
}

export interface ArbRatioPairRequest {
  id?: string;
  buySymbol: string;
  buyExchange: ExchangeId;
  buyMarketType: MarketType;
  sellSymbol: string;
  sellExchange: ExchangeId;
  sellMarketType: MarketType;
  days?: number;
}

const ARB_RATIO_CACHE = new Map<string, ArbRatioVerification>();
const ARB_RATIO_TTL_MS = 10 * 60 * 1000;

function extractSymbolMultiplier(symbol: string): number {
  const trimmed = symbol.trim();
  if (/^k(?=[A-Z]{2,})/.test(trimmed)) return 1000;
  const upper = trimmed.toUpperCase();
  const m = upper.match(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/);
  if (!m) return 1;
  return m[1] === '1M' ? 1_000_000 : Number(m[1]);
}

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

    // Ensure the connector subscribes to live L2 depth & trades for this symbol.
    ConnectorManager.getInstance().subscribeSymbols(exchange, [cleanSymbol], marketType);

    const ticker = await marketState.getTicker(exchange, marketType, cleanSymbol);
    if (!ticker) {
      throw new AppError(
        `No market data available for ${cleanSymbol} on ${exchange} ${marketType}`,
        404,
        'SYMBOL_NOT_FOUND',
      );
    }

    let [orderBook, trades, candles] = await Promise.all([
      marketState.getOrderBook(exchange, marketType, cleanSymbol),
      marketState.getTrades(exchange, marketType, cleanSymbol),
      marketState.getCandlesAsync(exchange, marketType, cleanSymbol, 100, timeframe),
    ]);

    if (!orderBook) {
      orderBook = await fetchOnDemandOrderBook(exchange, marketType, cleanSymbol);
      if (orderBook) {
        await marketState.updateOrderBook(orderBook);
      }
    }

    if (trades.length === 0) {
      const seededTrades = await fetchOnDemandTrades(exchange, marketType, cleanSymbol);
      if (seededTrades.length > 0) {
        for (let i = seededTrades.length - 1; i >= 0; i--) {
          await marketState.addTrade(seededTrades[i]);
        }
        trades = seededTrades;
      }
    }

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

  async getArbRatio(params: ArbRatioPairRequest): Promise<ArbRatioVerification> {
    const days = Math.min(30, Math.max(5, params.days || 15));
    const buySym = params.buySymbol.toUpperCase().trim();
    const sellSym = params.sellSymbol.toUpperCase().trim();
    const cacheKey = `${params.buyExchange}:${params.buyMarketType}:${buySym}|${params.sellExchange}:${params.sellMarketType}:${sellSym}|${days}`;

    const cached = ARB_RATIO_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.checkedAt < ARB_RATIO_TTL_MS) {
      return cached;
    }

    const marketState = MarketStateService.getInstance();
    const buyMult = extractSymbolMultiplier(params.buySymbol);
    const sellMult = extractSymbolMultiplier(params.sellSymbol);

    const computeRatiosFromCandles = (
      buyCandles: Array<{ time: number; close: number }>,
      sellCandles: Array<{ time: number; close: number }>,
      bucketMs: number,
      excludeRecentBuckets: number,
      minSamples: number,
      maxSamples: number,
    ): number[] => {
      const buyByBucket = new Map<number, number>();
      for (const c of buyCandles) {
        if (c.close > 0 && Number.isFinite(c.close)) {
          const tsMs = c.time > 1e12 ? c.time : c.time * 1000;
          buyByBucket.set(Math.floor(tsMs / bucketMs), c.close / buyMult);
        }
      }

      const cutoffBucket = Math.floor(Date.now() / bucketMs) - excludeRecentBuckets;
      const priorRatios: number[] = [];
      const allRatios: number[] = [];

      for (const c of sellCandles) {
        if (c.close <= 0 || !Number.isFinite(c.close)) continue;
        const tsMs = c.time > 1e12 ? c.time : c.time * 1000;
        const bucket = Math.floor(tsMs / bucketMs);
        const buyClose = buyByBucket.get(bucket);
        if (!buyClose || buyClose <= 0) continue;
        const ratio = (c.close / sellMult) / buyClose;
        if (!Number.isFinite(ratio) || ratio <= 0) continue;
        allRatios.push(ratio);
        if (bucket <= cutoffBucket) {
          priorRatios.push(ratio);
        }
      }

      return priorRatios.length >= minSamples
        ? priorRatios.slice(-maxSamples)
        : allRatios.slice(-maxSamples);
    };

    const [buyDaily, sellDaily] = await Promise.all([
      marketState.getCandlesAsync(params.buyExchange, params.buyMarketType, buySym, days + 2, '1d'),
      marketState.getCandlesAsync(params.sellExchange, params.sellMarketType, sellSym, days + 2, '1d'),
    ]);

    let sourceTimeframe: '1d' | '1h' = '1d';
    let sample = computeRatiosFromCandles(buyDaily, sellDaily, 86_400_000, 1, 3, days);

    // Fallback to 1h candles (72h window) for newly listed pairs or venues with limited daily history.
    if (sample.length < 3) {
      const [buyHourly, sellHourly] = await Promise.all([
        marketState.getCandlesAsync(params.buyExchange, params.buyMarketType, buySym, 72, '1h'),
        marketState.getCandlesAsync(params.sellExchange, params.sellMarketType, sellSym, 72, '1h'),
      ]);
      const hourlySample = computeRatiosFromCandles(buyHourly, sellHourly, 3_600_000, 2, 6, 72);
      if (hourlySample.length >= 6) {
        sample = hourlySample;
        sourceTimeframe = '1h';
      }
    }

    let result: ArbRatioVerification;

    if (sample.length < 3) {
      result = {
        days,
        overlapDays: sample.length,
        medianRatio: null,
        minRatio: null,
        maxRatio: null,
        minAbsSpreadPct: null,
        isPeggedToOne: false,
        sourceTimeframe,
        checkedAt: Date.now(),
      };
    } else {
      const sorted = [...sample].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const median =
        sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const min = sorted[0];
      const max = sorted[sorted.length - 1];

      let minAbsSpreadPct = Infinity;
      for (let i = 0; i < sorted.length; i++) {
        const absPct = Math.abs((sorted[i] - 1) * 100);
        if (absPct < minAbsSpreadPct) minAbsSpreadPct = absPct;
      }

      // Historical baseline is pegged to 0% spread (~1.0 ratio) if median is within 0.975..1.025 (±2.5%)
      // AND the pair actually touched within ±2.0% of 0% spread in the baseline window.
      const isPeggedToOne = median >= 0.975 && median <= 1.025 && minAbsSpreadPct <= 2.0;

      result = {
        days,
        overlapDays: sourceTimeframe === '1h' ? Math.max(1, Math.round(sample.length / 24)) : sample.length,
        medianRatio: +median.toFixed(4),
        minRatio: +min.toFixed(4),
        maxRatio: +max.toFixed(4),
        minAbsSpreadPct: Number.isFinite(minAbsSpreadPct) ? +minAbsSpreadPct.toFixed(2) : null,
        isPeggedToOne,
        sourceTimeframe,
        checkedAt: Date.now(),
      };
    }

    if (ARB_RATIO_CACHE.size > 1500) {
      const oldest = ARB_RATIO_CACHE.keys().next().value;
      if (oldest) ARB_RATIO_CACHE.delete(oldest);
    }
    ARB_RATIO_CACHE.set(cacheKey, result);
    return result;
  },

  async getArbRatiosBatch(
    pairs: ArbRatioPairRequest[],
    days = 15,
  ): Promise<Record<string, ArbRatioVerification>> {
    const capped = pairs.slice(0, 20);
    const results: Record<string, ArbRatioVerification> = {};
    const CONCURRENCY = 4;
    let cursor = 0;

    const runWorker = async () => {
      while (cursor < capped.length) {
        const idx = cursor++;
        const item = capped[idx];
        const key =
          item.id ||
          `${item.buyExchange}:${item.buyMarketType}:${item.buySymbol}->${item.sellExchange}:${item.sellMarketType}:${item.sellSymbol}`;
        try {
          results[key] = await marketService.getArbRatio({ ...item, days: item.days ?? days });
        } catch {
          results[key] = {
            days,
            overlapDays: 0,
            medianRatio: null,
            minRatio: null,
            maxRatio: null,
            minAbsSpreadPct: null,
            isPeggedToOne: false,
            checkedAt: Date.now(),
          };
        }
      }
    };

    const workers = Array.from({ length: Math.min(CONCURRENCY, capped.length) }, () => runWorker());
    await Promise.all(workers);
    return results;
  },
};

export default marketService;
