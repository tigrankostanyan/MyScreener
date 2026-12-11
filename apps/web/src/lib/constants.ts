import type { ScreenerFilters, Timeframe, ExchangeId, AssetCategory, MarketType } from '@/types/index';

export const UNREAD_ALERT_LIMIT = 200;

export const WALL_ENGINE_DEFAULTS = {
  minVolumeUsd: 100_000,
  maxDistancePercent: 5,
  crossExchangeAggregation: false,
} as const;

export const WALL_VOLUME_THRESHOLDS = [100_000, 250_000, 500_000, 1_000_000, 2_000_000] as const;
export const WALL_DISTANCE_THRESHOLDS = [1.0, 2.5, 5.0, 10.0] as const;

export const TIMEFRAMES: Timeframe[] = ['30s', '1m', '5m', '15m', '1h', '4h', '1d'];
export const SCREENER_CHANGE_TIMEFRAMES: Timeframe[] = ['5s', '15s', '30s', '1m', '5m', '15m', '30m', '1h', '4h', '1d'];

export function formatTimeframeLabel(tf: Timeframe, locale: 'en' | 'ru' = 'en'): string {
  if (locale === 'ru') {
    return tf
      .replace(/s$/, 'с')
      .replace(/m$/, 'м')
      .replace(/h$/, 'ч')
      .replace(/d$/, 'д');
  }
  return tf;
}

export const ALL_EXCHANGES: ExchangeId[] = [
  'BINANCE',
  'BYBIT',
  'MEXC',
  'OKX',
  'GATE',
  'BITGET',
  'KUCOIN',
  'HYPERLIQUID',
  'ASTERDEX',
  'KRAKEN',
  'BINGX',
  'LIGHTER',
  'STOCK_EXCHANGE',
];

export const EXCHANGE_LABELS: Record<ExchangeId, string> = {
  BINANCE: 'Binance',
  BYBIT: 'Bybit',
  MEXC: 'MEXC',
  OKX: 'OKX',
  GATE: 'Gate.io',
  BITGET: 'Bitget',
  KUCOIN: 'KuCoin',
  HYPERLIQUID: 'Hyperliquid',
  ASTERDEX: 'AsterDEX',
  KRAKEN: 'Kraken',
  BINGX: 'BingX',
  LIGHTER: 'Lighter',
  STOCK_EXCHANGE: 'Stock Exchange',
};

export const QUOTE_ASSETS = ['USDT', 'USDC', 'USD1', 'FDUSD', 'BTC', 'ETH', 'USD'] as const;

export const ASSET_CATEGORIES: AssetCategory[] = ['CRYPTO', 'STOCKS'];
export const MARKET_TYPES: MarketType[] = ['SPOT', 'FUTURES'];

export const DEFAULT_SCREENER_FILTERS: ScreenerFilters = {
  searchQuery: '',
  category: 'ALL',
  marketType: 'ALL',
  exchanges: [],
  excludedExchanges: [],
  excludedVenues: [],
  requiredVenues: [],
  venueMatchMode: 'ALL',
  quoteAssets: [],
  symbols: [],
  excludedSymbols: [],
  priceMin: undefined,
  priceMax: undefined,
  changeMin: undefined,
  changeMax: undefined,
  changeDirection: 'ANY',
  changeTimeframe: '5m',
  timeframe: '5m',
  volumeMinUsd: undefined,
  volumeMaxUsd: undefined,
  volumeTimeframe: '5m',
  volume24hMinUsd: undefined,
  volume24hMaxUsd: undefined,
  spreadMin: undefined,
  spreadMax: undefined,
  fundingRateMin: undefined,
  fundingRateMax: undefined,
  oiChangeMin: undefined,
  oiChangeMax: undefined,
  oiChangeTimeframe: '1h',
  maDistanceType: undefined,
  maDistanceMin: undefined,
  maDistanceMax: undefined,
  maTimeframe: '1h',
  athDistanceMin: undefined,
  athDistanceMax: undefined,
  atlDistanceMin: undefined,
  atlDistanceMax: undefined,
  volatilityMin: undefined,
  volatilityMax: undefined,
  volatilityTimeframe: '1d',
  volumeSpikeMinPercent: undefined,
  volumeSpikeTimeframe: '5m',
  onlyWithWalls: false,
  onlyWatchlist: false,
  hideBlacklisted: true,
  soundAlert: false,
  highlightRows: true,
  ignoreTickerEnabled: true,
  ignoreTickerSec: 0.5,
  freezeOnHover: true,
  compactMode: false,
  maxCoins: undefined,
  visibleColumns: {
    price: true,
    change: true,
    chart: true,
    volume: true,
    natr: true,
    btcCorr: true,
    spread: true,
    funding: true,
    oi: true,
    walls: true,
    blacklist: true,
  },
  sortBy: 'percentageChange',
  sortOrder: 'desc',
};

export const INITIAL_SCREENER_FILTERS: ScreenerFilters = {
  ...DEFAULT_SCREENER_FILTERS,
  requiredVenues: [{ exchange: 'BINANCE', marketType: 'FUTURES' }],
  venueMatchMode: 'ALL',
  timeframe: '5m',
  changeTimeframe: '5m',
  volumeTimeframe: '5m',
  volumeMinUsd: 50_000,
  changeDirection: 'ANY',
  changeMin: undefined,
  sortBy: 'percentageChange',
  sortOrder: 'desc',
};
