import type { MarketTicker } from '@/types/index';

export interface HoveredCoinPin {
  key: string;
  index: number;
  ticker: MarketTicker;
}

export function getTickerKey(ticker: Pick<MarketTicker, 'exchange' | 'marketType' | 'symbol'>): string {
  return `${ticker.exchange}:${ticker.marketType}:${ticker.symbol}`;
}

export function pinHoveredTicker(
  filteredTickers: MarketTicker[],
  allTickers: MarketTicker[],
  hovered: HoveredCoinPin | null,
  excludedSymbols?: string[],
): MarketTicker[] {
  if (!hovered) return filteredTickers;

  if (excludedSymbols && excludedSymbols.length > 0) {
    const symUpper = hovered.ticker.symbol.toUpperCase();
    const baseUpper = hovered.ticker.baseAsset?.toUpperCase();
    for (let i = 0; i < excludedSymbols.length; i++) {
      const ex = excludedSymbols[i].toUpperCase();
      if (ex === symUpper || (baseUpper && ex === baseUpper)) {
        return filteredTickers;
      }
    }
  }

  let liveTicker: MarketTicker | undefined;
  for (let i = 0; i < allTickers.length; i++) {
    const t = allTickers[i];
    if (getTickerKey(t) === hovered.key) {
      liveTicker = t;
      break;
    }
  }
  const pinnedTicker = liveTicker ?? hovered.ticker;

  const withoutHovered: MarketTicker[] = [];
  for (let i = 0; i < filteredTickers.length; i++) {
    const t = filteredTickers[i];
    if (getTickerKey(t) !== hovered.key) {
      withoutHovered.push(t);
    }
  }

  const targetIndex = Math.max(0, Math.min(hovered.index, withoutHovered.length));
  withoutHovered.splice(targetIndex, 0, pinnedTicker);
  return withoutHovered;
}
