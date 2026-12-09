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

export async function fetchTickers(filters?: Partial<ScreenerFilters>, limit?: number): Promise<MarketTicker[]> {
  const params = new URLSearchParams();
  if (filters) {
    if (filters.searchQuery) params.set('searchQuery', filters.searchQuery);
    if (filters.category && filters.category !== 'ALL') params.set('category', filters.category);
    if (filters.marketType && filters.marketType !== 'ALL') params.set('marketType', filters.marketType);
    if (filters.exchanges && filters.exchanges.length > 0) params.set('exchanges', filters.exchanges.join(','));
    if (filters.excludedExchanges && filters.excludedExchanges.length > 0) params.set('excludedExchanges', filters.excludedExchanges.join(','));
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
  const json = await safeFetch<{ count: number; data: MarketTicker[] }>(`/api/market/tickers?${params.toString()}`, undefined, { count: 0, data: [] });
  return json?.data || [];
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

export async function fetchActiveWalls(symbol?: string, marketType?: MarketType): Promise<DetectedWall[]> {
  const params = new URLSearchParams();
  if (symbol) params.set('symbol', symbol);
  if (marketType) params.set('marketType', marketType);
  const json = await safeFetch<{ count: number; data: DetectedWall[] }>(`/api/walls/active?${params.toString()}`, undefined, { count: 0, data: [] });
  return json?.data || [];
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
const candleClientCache = new Map<string, { data: Candle[]; ts: number }>();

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
  signal?: AbortSignal,
): Promise<Candle[]> {
  const cached = getCachedCandles(symbol, exchange, marketType, timeframe, limit);
  if (cached && cached.length >= 2) {
    return cached;
  }

  const json = await safeFetch<{ candles: Candle[] }>(
    `/api/market/candles/${encodeURIComponent(symbol)}?exchange=${encodeURIComponent(exchange)}&marketType=${encodeURIComponent(marketType)}&timeframe=${encodeURIComponent(timeframe)}&limit=${limit}`,
    signal ? { signal } : undefined,
    { candles: [] },
  );
  const candles = json?.candles || [];
  if (candles.length >= 2 && !signal?.aborted) {
    const key = candleCacheKey(symbol, exchange, marketType, timeframe, limit);
    if (candleClientCache.size >= CANDLE_CACHE_MAX) {
      const oldest = candleClientCache.keys().next().value;
      if (oldest) candleClientCache.delete(oldest);
    }
    candleClientCache.set(key, { data: candles, ts: Date.now() });
  }
  return candles;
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
