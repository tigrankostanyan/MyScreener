import type {
  MarketTicker,
  ExchangeId,
  MarketType,
  DetectedWall,
  HistoricalWallRecord,
  DailyWallAggregate,
  ScreenerFilters,
  OrderBookSnapshot,
  Trade,
  Candle,
} from '@/types/index';
import { authFetch, safeFetch } from './api-core';

const inFlightTickerFetches = new Map<string, Promise<MarketTicker[]>>();
const recentTickerCache = new Map<string, { data: MarketTicker[]; ts: number }>();

export async function fetchTickers(filters?: Partial<ScreenerFilters>, limit?: number): Promise<MarketTicker[]> {
  const params = new URLSearchParams();
  if (filters) {
    if (filters.searchQuery) params.set('searchQuery', filters.searchQuery);
    if (filters.category && filters.category !== 'ALL') params.set('category', filters.category);
    if (filters.marketType && filters.marketType !== 'ALL') params.set('marketType', filters.marketType);
    if (filters.exchanges && filters.exchanges.length > 0) params.set('exchanges', filters.exchanges.join(','));
    if (filters.excludedExchanges && filters.excludedExchanges.length > 0) params.set('excludedExchanges', filters.excludedExchanges.join(','));
    if (filters.excludedVenues && filters.excludedVenues.length > 0) {
      params.set(
        'excludedVenues',
        filters.excludedVenues.map((v) => `${v.exchange}:${v.marketType}`).join(','),
      );
    }
    if (filters.excludeBaseAcrossVenues) params.set('excludeBaseAcrossVenues', '1');
    if (filters.requiredVenues && filters.requiredVenues.length > 0) {
      params.set(
        'requiredVenues',
        filters.requiredVenues.map((v) => `${v.exchange}:${v.marketType}`).join(','),
      );
      if (filters.venueMatchMode) params.set('venueMatchMode', filters.venueMatchMode);
    }
    if (filters.quoteAssets && filters.quoteAssets.length > 0) params.set('quoteAssets', filters.quoteAssets.join(','));
    if (filters.symbols && filters.symbols.length > 0) params.set('symbols', filters.symbols.join(','));
    if (filters.excludedSymbols && filters.excludedSymbols.length > 0) params.set('excludedSymbols', filters.excludedSymbols.join(','));
    if (filters.timeframe) params.set('timeframe', filters.timeframe);
    if (filters.changeTimeframe) params.set('changeTimeframe', filters.changeTimeframe);
    if (filters.volumeTimeframe) params.set('volumeTimeframe', filters.volumeTimeframe);
    if (filters.oiChangeTimeframe) params.set('oiChangeTimeframe', filters.oiChangeTimeframe);
    if (filters.priceMin !== undefined) params.set('priceMin', String(filters.priceMin));
    if (filters.priceMax !== undefined) params.set('priceMax', String(filters.priceMax));
    if (filters.changeMin !== undefined) params.set('changeMin', String(filters.changeMin));
    if (filters.changeMax !== undefined) params.set('changeMax', String(filters.changeMax));
    if (filters.volumeMinUsd !== undefined) params.set('volumeMinUsd', String(filters.volumeMinUsd));
    if (filters.volumeMaxUsd !== undefined) params.set('volumeMaxUsd', String(filters.volumeMaxUsd));
    if (filters.spreadMin !== undefined) params.set('spreadMin', String(filters.spreadMin));
    if (filters.spreadMax !== undefined) params.set('spreadMax', String(filters.spreadMax));
    if (filters.fundingRateMin !== undefined) params.set('fundingRateMin', String(filters.fundingRateMin));
    if (filters.fundingRateMax !== undefined) params.set('fundingRateMax', String(filters.fundingRateMax));
    if (filters.oiChangeMin !== undefined) params.set('oiChangeMin', String(filters.oiChangeMin));
    if (filters.oiChangeMax !== undefined) params.set('oiChangeMax', String(filters.oiChangeMax));
    if (filters.athDistanceMin !== undefined) params.set('athDistanceMin', String(filters.athDistanceMin));
    if (filters.athDistanceMax !== undefined) params.set('athDistanceMax', String(filters.athDistanceMax));
    if (filters.atlDistanceMin !== undefined) params.set('atlDistanceMin', String(filters.atlDistanceMin));
    if (filters.atlDistanceMax !== undefined) params.set('atlDistanceMax', String(filters.atlDistanceMax));
    if (filters.volatilityMin !== undefined) params.set('volatilityMin', String(filters.volatilityMin));
    if (filters.volatilityMax !== undefined) params.set('volatilityMax', String(filters.volatilityMax));
    if (filters.volumeSpikeMinPercent !== undefined) params.set('volumeSpikeMinPercent', String(filters.volumeSpikeMinPercent));
    if (filters.onlyWithWalls) params.set('onlyWithWalls', 'true');
    if (filters.onlyWatchlist) params.set('onlyWatchlist', 'true');
    if (filters.hideBlacklisted !== undefined) params.set('hideBlacklisted', String(filters.hideBlacklisted));
    if (filters.sortBy) params.set('sortBy', String(filters.sortBy));
    if (filters.sortOrder) params.set('sortOrder', filters.sortOrder);
  }
  if (limit !== undefined && limit > 0) params.set('limit', String(limit));
  const url = `/api/market/tickers?${params.toString()}`;
  const cached = recentTickerCache.get(url);
  if (cached && Date.now() - cached.ts < 2500) {
    return cached.data;
  }
  const existing = inFlightTickerFetches.get(url);
  if (existing) return existing;

  const req = safeFetch<{ count: number; data: MarketTicker[] }>(url, undefined, { count: 0, data: [] })
    .then((json) => {
      const data = json?.data || [];
      if (data.length > 0) recentTickerCache.set(url, { data, ts: Date.now() });
      return data;
    })
    .finally(() => {
      inFlightTickerFetches.delete(url);
    });
  inFlightTickerFetches.set(url, req);
  return req;
}

export interface SymbolDetail {
  ticker: MarketTicker;
  orderBook: OrderBookSnapshot;
  trades: Trade[];
  candles: Candle[];
  walls: DetectedWall[];
}

export async function fetchSymbolDetail(
  symbol: string,
  exchange: ExchangeId = 'BINANCE',
  marketType: MarketType = 'SPOT',
  timeframe: string = '1h',
): Promise<SymbolDetail> {
  return authFetch<SymbolDetail>(
    `/api/market/symbol/${encodeURIComponent(symbol)}?exchange=${encodeURIComponent(exchange)}&marketType=${encodeURIComponent(marketType)}&timeframe=${encodeURIComponent(timeframe)}`,
  );
}

const inFlightWallFetches = new Map<string, Promise<DetectedWall[]>>();

export async function fetchActiveWalls(symbol?: string, marketType?: MarketType): Promise<DetectedWall[]> {
  const params = new URLSearchParams();
  if (symbol) params.set('symbol', symbol);
  if (marketType) params.set('marketType', marketType);
  const url = `/api/walls/active?${params.toString()}`;
  const existing = inFlightWallFetches.get(url);
  if (existing) return existing;
  const req = safeFetch<{ count: number; data: DetectedWall[] }>(url, undefined, { count: 0, data: [] })
    .then((json) => json?.data || [])
    .finally(() => {
      inFlightWallFetches.delete(url);
    });
  inFlightWallFetches.set(url, req);
  return req;
}

export async function fetchWallHistory(
  symbol?: string,
  exchange?: string,
  limit = 100,
): Promise<HistoricalWallRecord[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (symbol) params.set('symbol', symbol);
  if (exchange) params.set('exchange', exchange);
  const json = await safeFetch<{ count: number; data: HistoricalWallRecord[] }>(`/api/walls/history?${params.toString()}`, undefined, { count: 0, data: [] });
  return json?.data || [];
}

export async function fetchDailyAggregates(days = 30): Promise<DailyWallAggregate[]> {
  const json = await safeFetch<{ count: number; data: DailyWallAggregate[] }>(`/api/walls/daily-aggregates?days=${days}`, undefined, { count: 0, data: [] });
  return json?.data || [];
}

export interface WallConfig {
  minVolumeUsd: number;
  maxDistancePercent: number;
  minDurationSeconds: number;
  crossExchangeAggregation: boolean;
}

export async function updateWallConfig(config: Partial<WallConfig>): Promise<WallConfig> {
  const res = await authFetch<{ status: string; config: WallConfig }>('/api/walls/config', {
    method: 'POST',
    body: JSON.stringify(config),
  });
  return res.config;
}

const CANDLE_CACHE_MAX = 400;
const CANDLE_MAX_CONCURRENT = 6;
const candleClientCache = new Map<string, { data: Candle[]; ts: number }>();
const inFlightCandleFetches = new Map<string, Promise<Candle[]>>();
let activeCandleRequests = 0;
const candleQueue: Array<() => void> = [];

function runQueuedCandleFetch<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const start = () => {
      activeCandleRequests++;
      task()
        .then(resolve, reject)
        .finally(() => {
          activeCandleRequests--;
          const next = candleQueue.shift();
          if (next) next();
        });
    };
    if (activeCandleRequests < CANDLE_MAX_CONCURRENT) start();
    else candleQueue.push(start);
  });
}

function candleCacheKey(
  symbol: string,
  exchange: ExchangeId,
  marketType: MarketType,
  timeframe: string,
  limit: number,
): string {
  return `${exchange}:${marketType}:${symbol.toUpperCase()}:${timeframe.toLowerCase()}:${limit}`;
}

function candleTtlMs(timeframe: string): number {
  const tf = timeframe.toLowerCase();
  if (tf === '1m') return 20_000;
  if (tf === '5m' || tf === '15m' || tf === '30m') return 45_000;
  return 90_000;
}

export function getCachedCandles(
  symbol: string,
  exchange: ExchangeId = 'BINANCE',
  marketType: MarketType = 'SPOT',
  timeframe: string = '1h',
  limit = 60,
): Candle[] | null {
  const key = candleCacheKey(symbol, exchange, marketType, timeframe, limit);
  const entry = candleClientCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > candleTtlMs(timeframe)) {
    candleClientCache.delete(key);
    return null;
  }
  return entry.data;
}

export async function fetchCandles(
  symbol: string,
  exchange: ExchangeId = 'BINANCE',
  marketType: MarketType = 'SPOT',
  timeframe: string = '1h',
  limit = 60,
  _signal?: AbortSignal,
): Promise<Candle[]> {
  const cached = getCachedCandles(symbol, exchange, marketType, timeframe, limit);
  if (cached && cached.length >= 2) {
    return cached;
  }

  const key = candleCacheKey(symbol, exchange, marketType, timeframe, limit);
  const existing = inFlightCandleFetches.get(key);
  if (existing) {
    return existing;
  }

  // Never bind a single caller's AbortSignal to the shared in-flight request: otherwise React
  // StrictMode double-mounts or rank shifts abort the shared promise and leave mounted tiles
  // stuck with [] ("Loading live candlesticks...") forever.
  const req = runQueuedCandleFetch(() =>
    safeFetch<{ candles: Candle[] }>(
      `/api/market/candles/${encodeURIComponent(symbol)}?exchange=${encodeURIComponent(exchange)}&marketType=${encodeURIComponent(marketType)}&timeframe=${encodeURIComponent(timeframe)}&limit=${limit}`,
      undefined,
      { candles: [] },
    ),
  )
    .then((json) => {
      const candles = json?.candles || [];
      if (candles.length >= 2) {
        if (candleClientCache.size >= CANDLE_CACHE_MAX) {
          const oldest = candleClientCache.keys().next().value;
          if (oldest) candleClientCache.delete(oldest);
        }
        candleClientCache.set(key, { data: candles, ts: Date.now() });
      }
      return candles;
    })
    .finally(() => {
      inFlightCandleFetches.delete(key);
    });

  inFlightCandleFetches.set(key, req);
  return req;
}

export interface WhaleTradeItem {
  hash: string;
  coin: string;
  side: 'BUY' | 'SELL';
  price: number;
  size: number;
  volumeUsd: number;
  time: number;
  buyer?: string;
  seller?: string;
  aggressorWallet?: string;
  source: 'HYPERLIQUID';
}

export interface WalletHistoryAnalysis {
  address: string;
  coin: string;
  referenceVolumeUsd: number;
  totalFillsAnalyzed: number;
  similarVolumeCount: number;
  maxHistoricalFillUsd: number;
  avgFillUsd: number;
  hasPriorSimilarVolume: boolean;
  verdict: 'NEW_WHALE_ENTRY' | 'REPEAT_WHALE' | 'ROUTINE_FLOW';
  verdictReason: string;
  openPosition?: {
    coin: string;
    side: 'LONG' | 'SHORT';
    sizeUsd: number;
    entryPrice: number;
    unrealizedPnl: number;
    leverage?: number;
  };
  recentLargeFills: Array<{
    coin: string;
    side: string;
    price: number;
    size: number;
    volumeUsd: number;
    closedPnl: number;
    time: number;
    hash: string;
  }>;
}

export async function fetchWhaleTrades(
  symbol: string,
  minVolumeUsd = 10_000,
): Promise<{ coin: string; trades: WhaleTradeItem[]; note?: string }> {
  return safeFetch<{ coin: string; trades: WhaleTradeItem[]; note?: string }>(
    `/api/market/whales/${encodeURIComponent(symbol)}?minVolumeUsd=${minVolumeUsd}`,
    undefined,
    { coin: symbol, trades: [] },
  );
}

export async function traceWallet(
  address: string,
  coin: string,
  referenceVolumeUsd = 10_000,
): Promise<WalletHistoryAnalysis | null> {
  return safeFetch<WalletHistoryAnalysis | null>(
    `/api/market/wallet/${encodeURIComponent(address)}?coin=${encodeURIComponent(coin)}&referenceVolumeUsd=${referenceVolumeUsd}`,
    undefined,
    null,
  );
}

export type ExchangeFlowDirection = 'INFLOW' | 'OUTFLOW' | 'EXCHANGE_TRANSFER';
export type FlowVenueType = 'CEX' | 'DEX';

export interface WhaleExchangeFlow {
  id: string;
  txHash: string;
  chain: 'ETHEREUM';
  blockNumber: number;
  timestamp: number;
  asset: string;
  isStablecoin: boolean;
  amount: number;
  amountUsd: number;
  direction: ExchangeFlowDirection;
  venueType: FlowVenueType;
  fromAddress: string;
  toAddress: string;
  fromLabel?: string;
  toLabel?: string;
  exchangeName: string;
  explorerUrl: string;
}

export interface WhaleFlowsResponse {
  updatedAt: number;
  latestBlock: number;
  rpcSource: string;
  note?: string;
  summary: {
    totalInflowUsd: number;
    totalOutflowUsd: number;
    netFlowUsd: number;
    stablecoinInflowUsd: number;
    dexVolumeUsd: number;
    count: number;
  };
  flows: WhaleExchangeFlow[];
}

export async function fetchWhaleFlows(params?: {
  minUsd?: number;
  direction?: ExchangeFlowDirection | 'ALL';
  venueType?: FlowVenueType | 'ALL';
  exchange?: string;
  asset?: string;
  refresh?: boolean;
}): Promise<WhaleFlowsResponse> {
  const qs = new URLSearchParams();
  if (params?.minUsd !== undefined) qs.set('minUsd', String(params.minUsd));
  if (params?.direction && params.direction !== 'ALL') qs.set('direction', params.direction);
  if (params?.venueType && params.venueType !== 'ALL') qs.set('venueType', params.venueType);
  if (params?.exchange && params.exchange !== 'ALL') qs.set('exchange', params.exchange);
  if (params?.asset) qs.set('asset', params.asset);
  if (params?.refresh) qs.set('refresh', '1');
  return safeFetch<WhaleFlowsResponse>(`/api/market/whale-flows?${qs.toString()}`, undefined, {
    updatedAt: Date.now(),
    latestBlock: 0,
    rpcSource: '',
    summary: { totalInflowUsd: 0, totalOutflowUsd: 0, netFlowUsd: 0, stablecoinInflowUsd: 0, dexVolumeUsd: 0, count: 0 },
    flows: [],
  });
}

export interface ArbRatioVerification {
  days: number;
  overlapDays: number;
  medianRatio: number | null;
  minRatio: number | null;
  maxRatio: number | null;
  minAbsSpreadPct?: number | null;
  isPeggedToOne: boolean;
  sourceTimeframe?: '1d' | '1h';
  checkedAt: number;
}

export interface ArbRatioPairInput {
  id: string;
  buySymbol: string;
  buyExchange: ExchangeId;
  buyMarketType: MarketType;
  sellSymbol: string;
  sellExchange: ExchangeId;
  sellMarketType: MarketType;
}

export async function fetchArbRatio(params: {
  buySymbol: string;
  buyExchange: ExchangeId;
  buyMarketType: MarketType;
  sellSymbol: string;
  sellExchange: ExchangeId;
  sellMarketType: MarketType;
  days?: number;
}): Promise<ArbRatioVerification | null> {
  const qs = new URLSearchParams({
    buySymbol: params.buySymbol,
    buyExchange: params.buyExchange,
    buyMarketType: params.buyMarketType,
    sellSymbol: params.sellSymbol,
    sellExchange: params.sellExchange,
    sellMarketType: params.sellMarketType,
    days: String(params.days ?? 15),
  });
  return safeFetch<ArbRatioVerification | null>(`/api/market/arb-ratio?${qs.toString()}`, undefined, null);
}

export async function fetchArbRatiosBatch(
  pairs: ArbRatioPairInput[],
  days = 15,
): Promise<Record<string, ArbRatioVerification>> {
  if (pairs.length === 0) return {};
  const res = await safeFetch<{ results?: Record<string, ArbRatioVerification> }>(
    '/api/market/arb-ratios',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pairs, days }),
    },
    { results: {} },
  );
  return res?.results || {};
}

export interface LiquidationsFeedResponse {
  events: import('@/types/index').LiquidationEvent[];
  summary: import('@/types/index').LiquidationSummary;
}

export async function fetchLiquidations(params?: {
  minUsd?: number;
  side?: 'ALL' | 'LONG' | 'SHORT';
  exchange?: string;
  search?: string;
  limit?: number;
}): Promise<LiquidationsFeedResponse> {
  const qs = new URLSearchParams();
  if (params?.minUsd && params.minUsd > 0) qs.set('minUsd', String(params.minUsd));
  if (params?.side && params.side !== 'ALL') qs.set('side', params.side);
  if (params?.exchange && params.exchange !== 'ALL') qs.set('exchange', params.exchange);
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  if (params?.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return authFetch<LiquidationsFeedResponse>(`/api/market/liquidations${query ? `?${query}` : ''}`);
}
