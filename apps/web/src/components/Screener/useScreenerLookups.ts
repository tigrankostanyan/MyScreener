import { useDeferredValue, useMemo } from 'react';
import type { AlertTrigger, DetectedWall, MarketTicker, Watchlist } from '@/types/index';
import type { WallSummary } from './ScreenerTable';

export function useScreenerLookups(
  tickers: MarketTicker[],
  activeWalls: DetectedWall[],
  watchlists: Watchlist[],
  alertTriggers: AlertTrigger[],
  isFilterDrawerOpen: boolean,
) {
  const symbolOptions = useMemo(() => {
    if (!isFilterDrawerOpen) return [];
    const volBySymbol = new Map<string, number>();
    const order: string[] = [];
    for (let i = 0; i < tickers.length; i++) {
      const tk = tickers[i];
      const v = volBySymbol.get(tk.symbol) ?? 0;
      if (v === 0) order.push(tk.symbol);
      volBySymbol.set(tk.symbol, v + tk.volumeUsd);
    }
    return order.sort((a, b) => (volBySymbol.get(b) ?? 0) - (volBySymbol.get(a) ?? 0));
  }, [isFilterDrawerOpen, tickers]);

  const deferredActiveWalls = useDeferredValue(activeWalls);
  const wallsBySymbol = useMemo(() => {
    const map = new Map<string, WallSummary>();
    for (let i = 0; i < deferredActiveWalls.length; i++) {
      const w = deferredActiveWalls[i];
      const key = `${w.exchange}:${w.marketType}:${w.symbol}`;
      let entry = map.get(key);
      if (!entry) {
        entry = { bidWalls: 0, askWalls: 0, walls: [] };
        map.set(key, entry);
      }
      if (w.side === 'BID') entry.bidWalls++;
      else entry.askWalls++;
      entry.walls.push(w);
    }
    return map;
  }, [deferredActiveWalls]);

  const watchlistedKeys = useMemo(() => {
    const set = new Set<string>();
    for (const wl of watchlists) {
      for (const item of wl.items) {
        set.add(`${item.exchange}:${item.marketType}:${item.symbol}`);
      }
    }
    return set;
  }, [watchlists]);

  const latestTriggerBySymbol = useMemo(() => {
    const map = new Map<string, AlertTrigger>();
    for (let i = 0; i < alertTriggers.length; i++) {
      const tr = alertTriggers[i];
      const key = `${tr.exchange}:${tr.marketType}:${tr.symbol}`;
      const existing = map.get(key);
      if (!existing || tr.timestamp > existing.timestamp) map.set(key, tr);
    }
    return map;
  }, [alertTriggers]);

  return { symbolOptions, wallsBySymbol, watchlistedKeys, latestTriggerBySymbol };
}
