export type MarketType = 'SPOT' | 'FUTURES';

export type ExchangeId = 
  | 'BINANCE'
  | 'BYBIT'
  | 'MEXC'
  | 'OKX'
  | 'GATE'
  | 'BITGET'
  | 'KUCOIN'
  | 'HYPERLIQUID'
  | 'ASTERDEX'
  | 'KRAKEN'
  | 'BINGX'
  | 'LIGHTER'
  | 'STOCK_EXCHANGE';

export type AssetCategory = 'CRYPTO' | 'STOCKS' | 'FOREX' | 'COMMODITIES';

export type Timeframe = '5s' | '15s' | '30s' | '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d';

export interface MarketTicker {
  symbol: string;               // e.g. "BTCUSDT" or "AAPL"
  baseAsset: string;            // e.g. "BTC"
  quoteAsset: string;           // e.g. "USDT"
  exchange: ExchangeId;
  marketType: MarketType;
  category: AssetCategory;
  lastPrice: number;
  markPrice?: number;           // For Futures (essential for wall calculations)
  indexPrice?: number;
  percentageChange: number;     // 24h %
  changesByTimeframe: {
    '5s'?: number;
    '15s'?: number;
    '30s'?: number;
    '1m'?: number;
    '5m'?: number;
    '15m'?: number;
    '30m'?: number;
    '1h'?: number;
    '4h'?: number;
    '1d'?: number;
  };
  volumeUsd: number;            // 24h Quote Volume in USD
  volume24h: number;            // 24h Base Volume
  volumesByTimeframe?: {
    '5s'?: number;
    '15s'?: number;
    '30s'?: number;
    '1m'?: number;
    '5m'?: number;
    '15m'?: number;
    '30m'?: number;
    '1h'?: number;
    '4h'?: number;
    '1d'?: number;
  };
  high24h: number;
  low24h: number;
  spreadPercent?: number;       // Bid-ask spread %
  fundingRate?: number;         // For Perpetuals, e.g. 0.0001 (0.01%)
  nextFundingTime?: number;     // timestamp in ms
  openInterest?: number;        // USD value of OI
  oiChangesByTimeframe?: {
    '5s'?: number;
    '15s'?: number;
    '30s'?: number;
    '1m'?: number;
    '5m'?: number;
    '15m'?: number;
    '30m'?: number;
    '1h'?: number;
    '4h'?: number;
    '1d'?: number;
  };
  sparkline?: number[];         // Recent price samples for mini-chart
  
  rsi?: number;                 // 14-period RSI
  macd?: {
    value: number;
    signal: number;
    histogram: number;
  };
  atr?: number;                 // 14-period Average True Range
  natr?: number;                // 14-period Normalized ATR % (ATR / close * 100)
  btcCorrelation?: number;      // Rolling correlation vs BTCUSDT (-1 to +1)
  liquidationVol5mUsd?: number; // Rolling 5m forced liquidation USD volume
  lastLiquidationSide?: 'LONG' | 'SHORT';
  whaleActivity?: {
    count: number;
    maxTradeUsd: number;
    dominantSide: 'BUY' | 'SELL';
    lastTradeAt: number;
  };
  bbWidth?: number;             // Bollinger Bands Width %
  ma20Distance?: number;        // % distance from MA20
  ma50Distance?: number;        // % distance from MA50
  ma200Distance?: number;       // % distance from MA200
  athDistance?: number;         // % from All-Time High
  atlDistance?: number;         // % from All-Time Low
  volatility24h?: number;       // (High - Low) / Low * 100

  marketCap?: number;
  peRatio?: number;
  eps?: number;
  sector?: string;
  industry?: string;

  timestamp: number;
  isLive: boolean;
  dataFreshness?: 'LIVE' | 'STALE' | 'DISCONNECTED';
}

export interface OrderBookLevel {
  price: number;
  amount: number;
  usdVolume: number;
  totalUsd?: number;
  wallFlag?: boolean;
}

export interface OrderBookSnapshot {
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  spread: number;
  spreadPercent: number;
  timestamp: number;
  lastUpdateId?: number;
}

export interface Trade {
  id: string;
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  price: number;
  amount: number;
  usdVolume: number;
  side: 'BUY' | 'SELL';
  timestamp: number;
}

export interface LiquidationEvent {
  id: string;
  symbol: string;
  baseAsset: string;
  exchange: ExchangeId;
  side: 'LONG' | 'SHORT';
  price: number;
  quantity: number;
  usdVolume: number;
  timestamp: number;
}

export interface LiquidationSummary {
  total5mUsd: number;
  long5mUsd: number;
  short5mUsd: number;
  total1hUsd: number;
  long1hUsd: number;
  short1hUsd: number;
  count5m: number;
  count1h: number;
  topSymbols: Array<{
    symbol: string;
    baseAsset: string;
    totalUsd: number;
    longUsd: number;
    shortUsd: number;
    count: number;
  }>;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type WallSide = 'BID' | 'ASK';
export type WallState = 'FORMING' | 'CONFIRMED' | 'REMOVED' | 'FILLED';

export interface WallQualityBreakdown {
  sizeScore: number;          // 0-30
  ageScore: number;           // 0-20
  distanceScore: number;      // 0-20
  stabilityScore: number;     // 0-15
  crossVenueScore: number;    // 0-15
  spoofPenalty: number;       // 0 to -35
}

export interface WallHistoricalStats {
  sampleSize: number;
  holdRate: number;           // 0-100 (%)
  fillRate: number;           // 0-100 (%)
  removedRate: number;        // 0-100 (%)
}

export interface DetectedWall {
  id: string;
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  side: WallSide;
  price: number;
  volumeAmount: number;
  volumeUsd: number;
  referencePrice: number;       // Spot lastPrice or Futures markPrice
  distancePercent: number;      // e.g. 1.25%
  distanceAtr?: number;         // Distance normalized by ATR
  firstSeenAt: number;          // timestamp in ms
  lastSeenAt: number;           // timestamp in ms
  durationSeconds: number;
  state: WallState;
  initialVolumeUsd: number;
  peakVolumeUsd: number;
  remainingVolumeUsd: number;
  tradedVolumeUsd?: number;     // Accumulated traded USD at this wall price
  fillPercentage?: number;      // 0-100
  eatTimeMinutes?: number;      // Wall corrosion time: wall.volumeUsd / avg 1m USD volume
  qualityScore?: number;        // 0-100 composite wall quality
  qualityBreakdown?: WallQualityBreakdown;
  spoofRisk?: 'LOW' | 'MEDIUM' | 'HIGH';
  crossVenueCount?: number;     // Number of other venues confirming this level
  historicalStats?: WallHistoricalStats;
  isAggregated: boolean;
  contributingExchanges?: ExchangeId[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoricalWallRecord extends DetectedWall {
  removedAt?: number;
  filledAt?: number;
  fillPercentage?: number;
}

export interface DailyWallAggregate {
  id: string;
  date: string;                 // "YYYY-MM-DD"
  symbol: string;
  exchange: ExchangeId | 'AGGREGATED';
  marketType: MarketType;
  wallCount: number;
  bidWallCount: number;
  askWallCount: number;
  avgVolumeUsd: number;
  peakVolumeUsd: number;
  avgDurationSeconds: number;
  filledCount: number;
  removedCount: number;
}

export type AlertConditionType =
  | 'PRICE_ABOVE'
  | 'PRICE_BELOW'
  | 'PERCENTAGE_CHANGE'
  | 'VOLUME_SPIKE'
  | 'WALL_DETECTED'
  | 'RSI_OVERBOUGHT'
  | 'RSI_OVERSOLD'
  | 'MACD_CROSSOVER'
  | 'FUNDING_RATE_ANOMALY';

export interface AlertCondition {
  id: string;
  type: AlertConditionType;
  params: {
    targetPrice?: number;
    timeframe?: Timeframe;
    percentageThreshold?: number;
    volumeMultiplier?: number;
    minWallVolumeUsd?: number;
    maxWallDistancePercent?: number;
    wallSide?: 'BID' | 'ASK' | 'ANY';
    rsiThreshold?: number;
    fundingRateThreshold?: number; // e.g. 0.0005 for 0.05%
  };
}

export interface AlertRule {
  id: string;
  userId?: string;
  name: string;
  enabled: boolean;
  symbols: string[];            // ['BTCUSDT', 'ETHUSDT'] or ['ALL']
  exchanges: ExchangeId[];
  marketTypes: MarketType[];
  logic: 'AND' | 'OR';
  conditions: AlertCondition[];
  cooldownSeconds: number;
  lastTriggeredAt?: number;
  notifyChannels: ('IN_APP' | 'TELEGRAM' | 'EMAIL' | 'WEBHOOK')[];
  createdAt: number;
  updatedAt: number;
}

export interface AlertTrigger {
  id: string;
  userId?: string;
  ruleId: string;
  ruleName: string;
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  message: string;
  conditionType: AlertConditionType;
  metricValue: number | string;
  triggerPrice: number;
  timestamp: number;
  channel: 'IN_APP' | 'TELEGRAM' | 'EMAIL' | 'WEBHOOK';
  read: boolean;
}

export interface BlacklistEntry {
  id: string;
  symbol?: string;              // e.g. "LUNAUSDT"
  exchange?: ExchangeId;        // if set, excludes on specific exchange
  category?: AssetCategory;     // e.g. "COMMODITIES"
  reason: string;
  addedAt: number;
}

export interface WatchlistItem {
  id: string;
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  notes?: string;
  addedAt: number;
}

export interface Watchlist {
  id: string;
  userId?: string;
  name: string;
  items: WatchlistItem[];
  createdAt: number;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export interface VenueFilter {
  exchange: ExchangeId;
  marketType: MarketType;
}

export interface ScreenerFilters {
  searchQuery: string;
  category: AssetCategory | 'ALL';
  marketType: MarketType | 'ALL';
  exchanges: ExchangeId[];
  excludedExchanges?: ExchangeId[]; // X on exchange = hide coin if listed on that exchange (both Spot & Futures)
  excludedVenues?: VenueFilter[];   // Exclude specific (exchange, marketType) venues
  excludeBaseAcrossVenues?: boolean; // If true, also hide coins whose base asset is listed on an excluded venue anywhere ("not listed on X" mode). Default: only hide rows from the excluded venue.
  requiredVenues?: VenueFilter[];   // Selected (exchange, marketType) venues
  venueMatchMode?: 'ALL' | 'ANY';   // 'ALL' = intersection (must exist on ALL selected venues, default), 'ANY' = union
  quoteAssets?: string[];           // e.g. ['USDT', 'USDC', 'USD1']
  symbols?: string[];               // asset pair / coin include list (legacy)
  excludedSymbols?: string[];       // coin blacklist
  priceMin?: number;
  priceMax?: number;
  changeMin?: number;
  changeMax?: number;
  changeDirection?: 'ANY' | 'UP' | 'DOWN'; // 'ANY' = |change| (both pumps & dumps, default), 'UP' = positive only, 'DOWN' = negative only
  changeTimeframe?: Timeframe;
  timeframe: Timeframe;
  volumeMinUsd?: number;
  volumeMaxUsd?: number;
  volumeTimeframe?: Timeframe;
  volume24hMinUsd?: number;         // Independent 24h liquidity floor (unaffected by volumeTimeframe)
  onlyWithWhales?: boolean;         // Only tickers with recent on-chain whale activity
  volume24hMaxUsd?: number;
  spreadMin?: number;
  spreadMax?: number;
  fundingRateMin?: number;          // in % (e.g. -0.05 means -0.05%)
  fundingRateMax?: number;          // in % (e.g. 0.05 means +0.05%)
  oiChangeMin?: number;
  oiChangeMax?: number;
  oiChangeTimeframe?: Timeframe;
  maDistanceType?: 'MA20' | 'MA50' | 'MA200';
  maDistanceMin?: number;
  maDistanceMax?: number;
  maTimeframe?: Timeframe;
  athDistanceMin?: number;
  athDistanceMax?: number;
  atlDistanceMin?: number;
  atlDistanceMax?: number;
  volatilityMin?: number;
  volatilityMax?: number;
  volatilityTimeframe?: Timeframe;
  natrMin?: number;
  natrMax?: number;
  btcCorrelationMin?: number;
  btcCorrelationMax?: number;
  volumeSpikeMinPercent?: number;
  volumeSpikeTimeframe?: Timeframe;
  onlyWithWalls?: boolean;
  onlyWatchlist?: boolean;
  hideBlacklisted: boolean;
  soundAlert?: boolean;
  highlightRows?: boolean;
  ignoreTickerEnabled?: boolean;
  ignoreTickerSec?: number;
  freezeOnHover?: boolean;
  compactMode?: boolean;
  maxCoins?: number;
  visibleColumns?: Partial<Record<'price' | 'change' | 'chart' | 'volume' | 'natr' | 'btcCorr' | 'spread' | 'funding' | 'oi' | 'walls' | 'blacklist', boolean>>;
  sortBy: keyof MarketTicker;
  sortOrder: 'asc' | 'desc';
}

export interface SavedFilterPreset {
  id: string;
  userId?: string;
  name: string;
  isDefault: boolean;
  filters: Partial<ScreenerFilters>;
  createdAt: number;
}

export interface ConnectorStatus {
  exchange: ExchangeId;
  name: string;
  connected: boolean;
  status: 'CONNECTED' | 'DISCONNECTED' | 'CONNECTING' | 'NOT_CONFIGURED' | 'RECONNECTING' | 'ERROR' | 'UNIMPLEMENTED';
  pingMs: number;
  lastMessageAt: number;
  subscribedSymbolsCount: number;
  error?: string;
  isProductionReady: boolean;
}

export interface UserSettings {
  theme: 'dark' | 'light';
  decimalPrecision: number;
  currency: 'USD' | 'USDT';
  refreshRateMs: number;
  defaultPresetId?: string;
  defaultCrossExchangeAggregation: boolean;
  wallMinVolumeDefaultUsd: number;
  wallMinDurationDefaultSec: number;
  wallDistanceDefaultPercent: number;
  enabledExchanges: ExchangeId[];
  soundEnabled: boolean;
  telegramBotToken?: string;
  telegramChatId?: string;
  telegramUserId?: string;
  telegramUsername?: string;
  telegramEnabled?: boolean;
  telegramLinkedAt?: number;
  emailRecipient?: string;
  webhookUrl?: string;
  finnhubApiKey?: string;
  polygonApiKey?: string;
}

export interface UserTelegramLink {
  userId: string;
  telegramChatId: string;
  telegramUserId: string;
  telegramUsername?: string;
  linkedAt: number;
  enabled: boolean;
}

export interface TelegramStatusResponse {
  connected: boolean;
  telegramChatId?: string;
  telegramUserId?: string;
  telegramUsername?: string;
  linkedAt?: number;
  enabled: boolean;
  botUsername: string;
}

export interface TelegramLinkTokenResponse {
  token: string;
  botUsername: string;
  deepLink: string;
  expiresAt: number;
}

export interface TelegramTestAlertResponse {
  success: boolean;
  messageId?: number;
  error?: string;
  deliveredAt?: number;
}

export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type UserRole = 'ADMIN' | 'TRADER' | 'USER' | 'VIEWER';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status?: 'active' | 'suspended';
  lastActiveAt?: number;
  createdAt: number;
  trialStartDate?: number;
  trialEndDate?: number;
}

export interface TrialInfo {
  status: 'active' | 'expired' | 'expired_with_subscription' | 'no_trial';
  remainingDays: number;
  remainingHours?: number;
  trialEndDate?: number;
}

export interface CurrentUserResponse {
  user: UserProfile;
  trial: TrialInfo;
  subscription?: {
    plan: string;
    status: string;
    currentPeriodEnd: number;
  };
}

export interface AuthSession {
  token: string;
  user: UserProfile;
  expiresAt: number;
}

export interface AuditLogEntry {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  createdAt: number;
}

export interface ApiErrorResponse {
  error: string;
  message: string;
  statusCode?: number;
  details?: any;
  requestId?: string;
}

export * from './subscription.js';
