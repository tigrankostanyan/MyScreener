import type { AlertTrigger, DetectedWall, ScreenerFilters } from '@/types/index';

export interface WallSummary {
  bidWalls: number;
  askWalls: number;
  walls: DetectedWall[];
}

export type VisibleColumns = NonNullable<ScreenerFilters['visibleColumns']>;

const TICKER_ACCENTS: Record<string, string> = {
  BTC: 'text-[#F7931A]',
  ETH: 'text-[#627EEA]',
  SOL: 'text-[#14F195]',
  BNB: 'text-[#F3BA2F]',
  XRP: 'text-[#38BDF8]',
  ADA: 'text-[#3B82F6]',
  DOGE: 'text-[#EAB308]',
  LINK: 'text-[#60A5FA]',
  AVAX: 'text-[#EF4444]',
  SUI: 'text-[#38BDF8]',
  DOT: 'text-[#EC4899]',
  NVDA: 'text-[#84CC16]',
  AAPL: 'text-[#CBD5E1]',
  TSLA: 'text-[#EF4444]',
};

export function getSymbolAvatar(symbol: string): { label: string; text: string } {
  const clean = symbol.toUpperCase().replace(/(USDT|USDC|USD1|USD|PERP|-SWAP|_USDT)$/, '');
  const base = clean || symbol.toUpperCase();
  const label = base.slice(0, 3);
  const text = TICKER_ACCENTS[base] ?? 'text-main';
  return { label, text };
}

export function getRowSignalColor(
  wallData: WallSummary | undefined,
  trigger: AlertTrigger | undefined,
): 'green' | 'red' | 'yellow' | null {
  if (trigger && Date.now() - trigger.timestamp < 15000) {
    switch (trigger.conditionType) {
      case 'PRICE_ABOVE':
      case 'MACD_CROSSOVER':
        return 'green';
      case 'PRICE_BELOW':
        return 'red';
      case 'WALL_DETECTED':
        return 'yellow';
      default:
        break;
    }
  }

  if (wallData && wallData.walls && wallData.walls.length > 0) {
    if (wallData.walls.some((w) => w.state === 'FORMING')) return 'yellow';
    if (wallData.bidWalls > 0) return 'green';
    if (wallData.askWalls > 0) return 'red';
  }

  return null;
}
