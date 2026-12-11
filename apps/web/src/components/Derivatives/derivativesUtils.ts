import { useEffect, useState } from 'react';
import type { Candle, ExchangeId, MarketType, Timeframe, Watchlist } from '@/types/index';
import { ALL_EXCHANGES } from '@/lib/constants';
import { fetchCandles } from '@/lib/api-market';

export const CRYPTO_EXCHANGES = ALL_EXCHANGES.filter((ex) => ex !== 'STOCK_EXCHANGE');

export const CHART_COUNTS = [4, 6, 8, 12] as const;
export type ChartCount = (typeof CHART_COUNTS)[number];
export type DerivativesViewMode = 'table' | 'charts';

export const NUMERIC_INPUT_CLS =
  'h-8 bg-primary border border-divider rounded-lg px-2.5 text-main text-xs font-mono placeholder-muted/60 focus:border-accent focus:outline-none w-24';

export function getChartGridConfig(count: ChartCount): { cols: string; chartHeight: number } {
  if (count === 4) return { cols: 'grid-cols-1 xl:grid-cols-2', chartHeight: 280 };
  if (count === 6) return { cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3', chartHeight: 235 };
  if (count === 8) return { cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4', chartHeight: 215 };
  return { cols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', chartHeight: 195 };
}

export function buildWatchlistedKeys(watchlists: Watchlist[]): Set<string> {
  const set = new Set<string>();
  for (const wl of watchlists) {
    for (const item of wl.items) {
      set.add(`${item.exchange}:${item.marketType}:${item.symbol}`);
    }
  }
  return set;
}

export function useTileCandles(
  symbol: string,
  exchange: ExchangeId,
  marketType: MarketType,
  timeframe: Timeframe,
  limit = 90,
): Candle[] {
  const [candles, setCandles] = useState<Candle[]>([]);

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchCandles(symbol, exchange, marketType, timeframe, limit)
        .then((data) => {
          if (!cancelled && data.length > 0) setCandles(data);
        })
        .catch(() => {});
    };

    load();
    const refreshMs =
      timeframe === '30s' || timeframe === '1m'
        ? 5_000
        : timeframe === '5m' || timeframe === '15m'
          ? 10_000
          : 30_000;
    const timer = window.setInterval(load, refreshMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [symbol, exchange, marketType, timeframe, limit]);

  return candles;
}
