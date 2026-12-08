export interface HeroTicker {
  symbol: string;
  name: string;
  ticker: string;
  price: number;
  change: number;
  color: string;
  badge: string;
}

export interface ScreenerDemoRow {
  symbol: string;
  type: 'PERP' | 'SPOT';
  exchange: string;
  price: string;
  change: string;
  up: boolean;
  vol: string;
  funding: string;
  wall: string;
  wallTone: 'green' | 'yellow' | 'red';
}

export interface WallDemoRow {
  symbol: string;
  exchange: string;
  type: 'PERP' | 'SPOT';
  side: 'BID' | 'ASK';
  price: string;
  dist: string;
  vol: string;
  state: 'CONFIRMED' | 'FORMING';
  duration: string;
}

export interface ShowcaseSlide {
  index: string;
  metric: string;
  subtitle: string;
  subtitleRu?: string;
  description: string;
  descriptionRu?: string;
  sceneType: 'balance' | 'scanner' | 'globe';
}

export const EXCHANGES: string[] = [
  'Binance',
  'Bybit',
  'OKX',
  'Coinbase',
  'Kraken',
  'Bitget',
  'KuCoin',
  'Gate.io',
  'MEXC',
  'US Equities',
];

export const HERO_TOP_GAINERS: HeroTicker[] = [
  { symbol: 'BTC', name: 'Bitcoin', ticker: 'BTC', price: 96420.5, change: 3.42, color: '#F7931A', badge: '₿' },
  { symbol: 'ETH', name: 'Ethereum', ticker: 'ETH', price: 3618.2, change: 4.85, color: '#7B93FF', badge: '◆' },
  { symbol: 'SOL', name: 'Solana', ticker: 'SOL', price: 238.9, change: 7.14, color: '#14F195', badge: '◎' },
  { symbol: 'SUI', name: 'Sui', ticker: 'SUI', price: 4.185, change: 9.62, color: '#4DA2FF', badge: '◈' },
];

export const DEMO_TICKERS: ScreenerDemoRow[] = [
  { symbol: 'BTCUSDT', type: 'PERP', exchange: 'BINANCE', price: '$96,420.50', change: '+3.42%', up: true, vol: '$2.84B', funding: '+0.0124%', wall: 'BID WALL', wallTone: 'green' },
  { symbol: 'ETHUSDT', type: 'PERP', exchange: 'BYBIT', price: '$3,618.20', change: '+4.85%', up: true, vol: '$1.42B', funding: '+0.0185%', wall: 'BID WALL', wallTone: 'green' },
  { symbol: 'SOLUSDT', type: 'PERP', exchange: 'OKX', price: '$238.90', change: '+7.14%', up: true, vol: '$945.2M', funding: '+0.0310%', wall: 'FORMING', wallTone: 'yellow' },
  { symbol: 'XRPUSDT', type: 'SPOT', exchange: 'BINANCE', price: '$2.4180', change: '-1.28%', up: false, vol: '$612.4M', funding: '--', wall: 'ASK WALL', wallTone: 'red' },
  { symbol: 'SUIUSDT', type: 'PERP', exchange: 'BYBIT', price: '$4.1850', change: '+9.62%', up: true, vol: '$488.7M', funding: '+0.0420%', wall: 'BID WALL', wallTone: 'green' },
];

export const DEMO_WALLS: WallDemoRow[] = [
  { symbol: 'BTCUSDT', exchange: 'BINANCE', type: 'PERP', side: 'BID', price: '$95,800.00', dist: '0.64%', vol: '$6.42M', state: 'CONFIRMED', duration: '412s' },
  { symbol: 'ETHUSDT', exchange: 'OKX', type: 'PERP', side: 'ASK', price: '$3,680.00', dist: '1.71%', vol: '$4.18M', state: 'CONFIRMED', duration: '289s' },
  { symbol: 'SOLUSDT', exchange: 'BYBIT', type: 'PERP', side: 'BID', price: '$235.50', dist: '1.42%', vol: '$2.95M', state: 'FORMING', duration: '48s' },
  { symbol: 'SUIUSDT', exchange: 'BINANCE', type: 'PERP', side: 'BID', price: '$4.1200', dist: '1.55%', vol: '$1.84M', state: 'CONFIRMED', duration: '195s' },
];

export const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    index: '01 / 03',
    metric: '250ms',
    subtitle: 'real-time L2 depth engine',
    subtitleRu: 'движок глубины стакана L2',
    description:
      'Detect institutional bid and ask liquidity walls before price reacts. Every order book level across spot and perpetual markets updates in milliseconds with zero lag.',
    descriptionRu:
      'Находите институциональные стены ликвидности bid и ask до реакции цены. Каждый уровень стакана по споту и фьючерсам обновляется за миллисекунды без задержек.',
    sceneType: 'balance',
  },
  {
    index: '02 / 03',
    metric: '10x',
    subtitle: 'faster signal conviction',
    subtitleRu: 'быстрее подтверждение сигналов',
    description:
      'Filter 5,000+ instruments simultaneously by volume spikes, funding anomalies, open interest shifts, and confirmed whale clusters—eliminating noise from your workflow.',
    descriptionRu:
      'Фильтруйте 5 000+ инструментов одновременно по всплескам объёма, аномалиям фандинга, сдвигам открытого интереса и подтверждённым кластерам китов.',
    sceneType: 'scanner',
  },
  {
    index: '03 / 03',
    metric: '100%',
    subtitle: 'global multi-exchange coverage',
    subtitleRu: 'глобальное покрытие бирж',
    description:
      'Stream unified order flow across Binance, Bybit, OKX, Coinbase, Kraken, Bitget, KuCoin, Gate.io, MEXC, and US Equities in one high-speed institutional terminal.',
    descriptionRu:
      'Единый поток ордеров с Binance, Bybit, OKX, Coinbase, Kraken, Bitget, KuCoin, Gate.io, MEXC и рынка акций США в одном быстром терминале.',
    sceneType: 'globe',
  },
];

export const PLATFORM_NUMBERS = [
  { value: '10+', label: 'Connected Venues', labelRu: 'Подключённых бирж', sub: 'Crypto & US Equities', subRu: 'Крипта и акции США' },
  { value: '250ms', label: 'L2 Book Refresh', labelRu: 'Обновление стакана L2', sub: 'Sub-second streaming', subRu: 'Субсекундный поток' },
  { value: '5,000+', label: 'Spot & Perp Pairs', labelRu: 'Спот и фьючерсных пар', sub: 'Tracked continuously', subRu: 'Непрерывный мониторинг' },
  { value: '$12B+', label: 'Tracked Daily Depth', labelRu: 'Дневной объём стакана', sub: 'Cross-exchange books', subRu: 'Кросс-биржевая глубина' },
  { value: '99.98%', label: 'Stream Uptime', labelRu: 'Аптайм потоков', sub: 'Redundant SSE nodes', subRu: 'Резервные SSE-узлы' },
  { value: '15', label: 'Concurrent Feeds', labelRu: 'Параллельных потоков', sub: 'Multi-device sync', subRu: 'Синхронизация устройств' },
  { value: '90d', label: 'Wall History', labelRu: 'История стен', sub: 'Replay & backtest', subRu: 'Реплей и бэктест' },
  { value: '<50ms', label: 'Alert Dispatch', labelRu: 'Отправка алертов', sub: 'Telegram & Webhooks', subRu: 'Telegram и вебхуки' },
];
