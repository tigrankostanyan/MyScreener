import { useDeferredValue, useMemo, useRef } from 'react';
import type { AlertTrigger, DetectedWall, ExchangeId, MarketTicker, MarketType, Watchlist } from '@/types/index';
import type { WallSummary } from './ScreenerTable';
import { normalizeBaseAsset } from './venueFilter';

export interface OtherVenueBadge {
  exchange: ExchangeId;
  marketType: MarketType;
}

const EXCHANGE_PRIORITY: Record<string, number> = {
  BINANCE: 1,
  BYBIT: 2,
  OKX: 3,
  BITGET: 4,
  MEXC: 5,
  GATE: 6,
  KUCOIN: 7,
  BINGX: 8,
  HYPERLIQUID: 9,
  KRAKEN: 10,
  ASTERDEX: 11,
  LIGHTER: 12,
};

export function useScreenerLookups(
  tickers: MarketTicker[],
  activeWalls: DetectedWall[],
  watchlists: Watchlist[],
  alertTriggers: AlertTrigger[],
  isFilterDrawerOpen: boolean,
) {
  // Snapshot symbol list when the drawer opens instead of re-sorting 20k+ symbols on every live tick.
  const tickersRef = useRef(tickers);
  tickersRef.current = tickers;
  const hasTickers = tickers.length > 0;
  // Re-index cross-exchange listings only when the catalog size meaningfully changes (not on price ticks).
  const catalogBucket = Math.floor(tickers.length / 50);

  const venuesByBase = useMemo(() => {
    const list = tickersRef.current;
    const map = new Map<string, OtherVenueBadge[]>();
    const seen = new Map<string, Set<string>>();
    for (let i = 0; i < list.length; i++) {
      const tk = list[i];
      if (tk.exchange === 'STOCK_EXCHANGE') continue;
      const base = normalizeBaseAsset(tk);
      if (!base) continue;
      const vKey = `${tk.exchange}:${tk.marketType}`;
      let s = seen.get(base);
      if (!s) {
        s = new Set<string>();
        seen.set(base, s);
        map.set(base, []);
      }
      if (!s.has(vKey)) {
        s.add(vKey);
        map.get(base)!.push({ exchange: tk.exchange, marketType: tk.marketType });
      }
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => {
        const pa = EXCHANGE_PRIORITY[a.exchange] ?? 99;
        const pb = EXCHANGE_PRIORITY[b.exchange] ?? 99;
        if (pa !== pb) return pa - pb;
        return a.marketType === 'FUTURES' ? -1 : 1;
      });
    }
    return map;
  }, [hasTickers, catalogBucket]);

  const symbolOptions = useMemo(() => {
    if (!isFilterDrawerOpen || !hasTickers) return [];
    const list = tickersRef.current;
    const volBySymbol = new Map<string, number>();
    const order: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const tk = list[i];
      const v = volBySymbol.get(tk.symbol) ?? 0;
      if (v === 0) order.push(tk.symbol);
      volBySymbol.set(tk.symbol, v + tk.volumeUsd);
    }
    return order.sort((a, b) => (volBySymbol.get(b) ?? 0) - (volBySymbol.get(a) ?? 0));
  }, [isFilterDrawerOpen, hasTickers]);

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

  return { symbolOptions, wallsBySymbol, watchlistedKeys, latestTriggerBySymbol, venuesByBase };
}
