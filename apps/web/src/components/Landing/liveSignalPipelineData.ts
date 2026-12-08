import type { CoinSymbol } from './CryptoCoinIcons';

export const SCREENER_TABS = {
  Spot: [
    { symbol: 'BTC' as CoinSymbol, quote: '/USDT', price: '96,420.50', change: '+3.42%', up: true },
    { symbol: 'ETH' as CoinSymbol, quote: '/USDT', price: '3,618.20', change: '+4.85%', up: true },
    { symbol: 'SOL' as CoinSymbol, quote: '/USDT', price: '238.90', change: '+7.14%', up: true },
    { symbol: 'XRP' as CoinSymbol, quote: '/USDT', price: '2.4180', change: '-1.28%', up: false },
  ],
  Perps: [
    { symbol: 'BTC' as CoinSymbol, quote: 'PERP', price: '96,455.00', change: '+3.51%', up: true },
    { symbol: 'SUI' as CoinSymbol, quote: 'PERP', price: '4.1850', change: '+9.62%', up: true },
    { symbol: 'SOL' as CoinSymbol, quote: 'PERP', price: '239.15', change: '+7.28%', up: true },
    { symbol: 'ETH' as CoinSymbol, quote: 'PERP', price: '3,621.40', change: '+4.92%', up: true },
  ],
  Walls: [
    { symbol: 'BTC' as CoinSymbol, quote: 'BID', price: '$6.42M', change: '-0.18%', up: true },
    { symbol: 'ETH' as CoinSymbol, quote: 'ASK', price: '$4.18M', change: '+0.42%', up: false },
    { symbol: 'SOL' as CoinSymbol, quote: 'BID', price: '$2.95M', change: '-0.15%', up: true },
    { symbol: 'SUI' as CoinSymbol, quote: 'BID', price: '$1.84M', change: '-0.29%', up: true },
  ],
} as const;

export type ScreenerTabKey = keyof typeof SCREENER_TABS;

export const PIPELINE_STAGES = [
  { id: 0, code: '01', labelEn: 'Detect Wall', labelRu: 'Поиск стены', latency: '0ms' },
  { id: 1, code: '02', labelEn: 'Multi-Venue Filter', labelRu: 'Фильтр бирж', latency: '90ms' },
  { id: 2, code: '03', labelEn: 'Verify L2 Depth', labelRu: 'Проверка L2', latency: '180ms' },
  { id: 3, code: '04', labelEn: 'Dispatch Alert', labelRu: 'Отправка алерта', latency: '218ms' },
] as const;

export const PIPELINE_WALLS: {
  symbol: CoinSymbol;
  pair: string;
  venue: string;
  size: string;
  dist: string;
  duration: string;
  path: string;
}[] = [
  {
    symbol: 'BTC',
    pair: 'BTCUSDT',
    venue: 'BINANCE PERP',
    size: '$6.42M',
    dist: '-0.18%',
    duration: '412s',
    path: 'M2 24 C 14 22, 22 10, 34 14 C 46 18, 56 6, 70 8',
  },
  {
    symbol: 'SOL',
    pair: 'SOLUSDT',
    venue: 'BYBIT PERP',
    size: '$2.95M',
    dist: '-0.15%',
    duration: '198s',
    path: 'M2 22 C 16 26, 28 16, 40 12 C 52 8, 60 14, 70 5',
  },
];

export const PIPELINE_L2_LEVELS = [
  { price: '96,420.5', size: '$6.42M', width: '92%', bid: true },
  { price: '96,385.0', size: '$3.84M', width: '64%', bid: true },
  { price: '96,465.0', size: '$2.15M', width: '42%', bid: false },
  { price: '96,510.0', size: '$1.48M', width: '28%', bid: false },
];
