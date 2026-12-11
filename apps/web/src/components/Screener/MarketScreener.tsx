'use client';

import React, { useState, useRef, useCallback, useDeferredValue, useMemo, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  MarketTicker,
  ScreenerFilters,
  SavedFilterPreset,
  Watchlist,
  DetectedWall,
  BlacklistEntry,
  AlertTrigger,
  ExchangeId,
  MarketType,
} from '@/types/index';
import { FilterDrawer } from './FilterDrawer';
import { ScreenerHeader, type ScreenerViewMode } from './ScreenerHeader';
import { ScreenerTable } from './ScreenerTable';
import { ScreenerChartsGrid } from './ScreenerChartsGrid';
import { ScreenerBottomBar } from './ScreenerBottomBar';
import { WhaleTracerModal } from './WhaleTracerModal';
import { getTickerKey, pinHoveredTicker, type HoveredCoinPin } from './hoverPin';
import { filterAndSortTickers } from './filterAndSortTickers';
import { useScreenerSoundAlert } from './useScreenerSoundAlert';
import { useScreenerLookups } from './useScreenerLookups';
import { DEFAULT_SCREENER_FILTERS } from '@/lib/constants';
import { fetchCandles, getCachedCandles } from '@/lib/api-market';
import { getExchangeTerminalUrl, getTradingViewUrl } from '@/lib/terminalLinks';
import { useI18n } from '@/i18n';

interface MarketScreenerProps {
  tickers: MarketTicker[];
  isLoading?: boolean;
  filters: ScreenerFilters;
  setFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
  presets: SavedFilterPreset[];
  watchlists: Watchlist[];
  activeWalls: DetectedWall[];
  alertTriggers: AlertTrigger[];
  blacklist: BlacklistEntry[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onSavePreset: (name: string, filtersOverride?: ScreenerFilters) => void | Promise<unknown>;
  onDeletePreset?: (id: string) => void | Promise<void>;
}

const MarketScreenerComponent: React.FC<MarketScreenerProps> = ({
  tickers,
  isLoading = false,
  filters,
  setFilters,
  presets,
  watchlists,
  activeWalls,
  alertTriggers,
  blacklist,
  onSelectSymbol,
  onToggleWatchlist,
  onSavePreset,
  onDeletePreset,
}) => {
  const { t } = useI18n();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ScreenerViewMode>('table');
  const urlHydratedRef = useRef(false);

  // Hydrate screener viewMode and filters from URL search params on first mount (SSR-safe, zero hydration mismatch).
  useEffect(() => {
    if (urlHydratedRef.current || typeof window === 'undefined') return;
    urlHydratedRef.current = true;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('view') === 'charts') {
      setViewMode('charts');
    }
    const patch: Partial<ScreenerFilters> = {};
    const market = sp.get('market');
    if (market === 'ALL' || market === 'SPOT' || market === 'FUTURES') patch.marketType = market;
    const cat = sp.get('cat');
    if (cat === 'ALL' || cat === 'CRYPTO' || cat === 'STOCKS') patch.category = cat;
    const tf = sp.get('tf');
    if (tf && ['5s', '15s', '30s', '1m', '5m', '15m', '30m', '1h', '4h', '1d'].includes(tf)) {
      patch.changeTimeframe = tf as any;
      patch.timeframe = tf as any;
    }
    const chg = sp.get('chg');
    if (chg === 'none') {
      patch.changeMin = undefined;
    } else if (chg !== null && chg !== '') {
      const parsed = parseFloat(chg);
      if (Number.isFinite(parsed) && parsed >= 0) patch.changeMin = parsed;
    }
    const vol = sp.get('vol');
    if (vol === 'none') {
      patch.volumeMinUsd = undefined;
    } else if (vol !== null && vol !== '') {
      const parsed = parseFloat(vol);
      if (Number.isFinite(parsed) && parsed >= 0) patch.volumeMinUsd = parsed;
    }
    const vol24h = sp.get('vol24h');
    if (vol24h === 'none') {
      patch.volume24hMinUsd = undefined;
    } else if (vol24h !== null && vol24h !== '') {
      const parsed = parseFloat(vol24h);
      if (Number.isFinite(parsed) && parsed >= 0) patch.volume24hMinUsd = parsed;
    }
    const natrParam = sp.get('natr');
    if (natrParam !== null && natrParam !== '') {
      const parsed = parseFloat(natrParam);
      if (Number.isFinite(parsed) && parsed >= 0) patch.natrMin = parsed;
    }
    const btcCorrParam = sp.get('btcCorr');
    if (btcCorrParam !== null && btcCorrParam !== '') {
      const parsed = parseFloat(btcCorrParam);
      if (Number.isFinite(parsed)) patch.btcCorrelationMax = parsed;
    }
    const frMaxParam = sp.get('frMax');
    if (frMaxParam !== null && frMaxParam !== '') {
      const parsed = parseFloat(frMaxParam);
      if (Number.isFinite(parsed)) patch.fundingRateMax = parsed;
    }
    const q = sp.get('q');
    if (q !== null) patch.searchQuery = q;
    const venuesParam = sp.get('venues');
    if (venuesParam !== null) {
      if (venuesParam === 'all' || venuesParam === '') {
        patch.requiredVenues = [];
      } else {
        const parsedVenues = venuesParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((entry) => {
            const [ex, mt] = entry.split(':');
            if (!ex || (mt !== 'SPOT' && mt !== 'FUTURES')) return null;
            return { exchange: ex.toUpperCase() as ExchangeId, marketType: mt as MarketType };
          })
          .filter((v): v is { exchange: ExchangeId; marketType: MarketType } => v !== null);
        patch.requiredVenues = parsedVenues;
      }
    }

    if (Object.keys(patch).length > 0) {
      setFilters((prev) => {
        let nextVenues = patch.requiredVenues !== undefined ? patch.requiredVenues : prev.requiredVenues;
        if (patch.marketType && patch.marketType !== 'ALL') {
          nextVenues = (nextVenues ?? []).filter((v) => v.marketType === patch.marketType);
        }
        if (patch.category && patch.category !== 'ALL') {
          nextVenues = (nextVenues ?? []).filter((v) =>
            patch.category === 'STOCKS' ? v.exchange === 'STOCK_EXCHANGE' : v.exchange !== 'STOCK_EXCHANGE',
          );
        }
        return { ...prev, ...patch, requiredVenues: nextVenues };
      });
    }
  }, [setFilters]);

  // Keep viewMode and key filters synced in the URL so page refresh preserves state.
  useEffect(() => {
    if (typeof window === 'undefined' || !urlHydratedRef.current) return;
    const sp = new URLSearchParams(window.location.search);
    if (viewMode === 'charts') sp.set('view', 'charts');
    else sp.delete('view');

    if (filters.marketType && filters.marketType !== 'ALL') sp.set('market', filters.marketType);
    else sp.delete('market');

    if (filters.category && filters.category !== 'ALL') sp.set('cat', filters.category);
    else sp.delete('cat');

    const activeTf = filters.changeTimeframe || filters.timeframe || '5m';
    if (activeTf !== '5m') sp.set('tf', activeTf);
    else sp.delete('tf');

    if (filters.changeMin !== undefined) sp.set('chg', String(filters.changeMin));
    else sp.delete('chg');

    if (filters.volumeMinUsd !== undefined) sp.set('vol', String(filters.volumeMinUsd));
    else sp.delete('vol');

    if (filters.volume24hMinUsd !== undefined) sp.set('vol24h', String(filters.volume24hMinUsd));
    else sp.delete('vol24h');

    if (filters.natrMin !== undefined) sp.set('natr', String(filters.natrMin));
    else sp.delete('natr');

    if (filters.btcCorrelationMax !== undefined) sp.set('btcCorr', String(filters.btcCorrelationMax));
    else sp.delete('btcCorr');

    if (filters.fundingRateMax !== undefined) sp.set('frMax', String(filters.fundingRateMax));
    else sp.delete('frMax');

    if (filters.searchQuery?.trim()) sp.set('q', filters.searchQuery.trim());
    else sp.delete('q');

    if (filters.requiredVenues && filters.requiredVenues.length > 0) {
      sp.set('venues', filters.requiredVenues.map((v) => `${v.exchange}:${v.marketType}`).join(','));
    } else {
      sp.delete('venues');
    }

    const qs = sp.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [viewMode, filters.marketType, filters.category, filters.changeTimeframe, filters.timeframe, filters.changeMin, filters.volumeMinUsd, filters.volume24hMinUsd, filters.natrMin, filters.btcCorrelationMax, filters.fundingRateMax, filters.searchQuery, filters.requiredVenues]);
  const [hoveredCoin, setHoveredCoin] = useState<HoveredCoinPin | null>(null);
  const [whaleModalSymbol, setWhaleModalSymbol] = useState<string | null>(null);
  const [hiddenToastSymbol, setHiddenToastSymbol] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);

  const handleOpenFilterDrawer = useCallback(() => setIsFilterDrawerOpen(true), []);
  const handleCloseFilterDrawer = useCallback(() => setIsFilterDrawerOpen(false), []);

  const handleScrollToTop = useCallback(() => {
    tableScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setHoveredCoin(null);
  }, [viewMode]);

  // Pro scalper keyboard hotkeys: 1-4 (TF), C (copy hovered symbol), T (TradingView), E (Exchange), F (Filters).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === '1' || key === '2' || key === '3' || key === '4') {
        const tfMap = { '1': '1m', '2': '5m', '3': '15m', '4': '1h' } as const;
        const nextTf = tfMap[key];
        setFilters((prev) => ({
          ...prev,
          changeTimeframe: nextTf,
          timeframe: nextTf,
          // Keep volumeTimeframe untouched if user set a volume filter (e.g. 24h liquidity floor),
          // so switching 1m/5m change timeframe never accidentally wipes the screener.
          ...(prev.volumeMinUsd === undefined && prev.volumeMaxUsd === undefined ? { volumeTimeframe: nextTf } : {}),
        }));
      } else if (key === 'f') {
        e.preventDefault();
        setIsFilterDrawerOpen((v) => !v);
      } else if (hoveredCoin?.ticker) {
        const tk = hoveredCoin.ticker;
        if (key === 'c') {
          const base =
            tk.baseAsset ||
            tk.symbol.replace(/(-USDT-SWAP|-USD-SWAP|-SWAP|_USDT|-USDT|USDT)$/i, '') ||
            tk.symbol;
          navigator.clipboard?.writeText(base).catch(() => {});
        } else if (key === 't') {
          window.open(getTradingViewUrl(tk.exchange, tk.symbol, tk.marketType), '_blank', 'noopener,noreferrer');
        } else if (key === 'e') {
          window.open(getExchangeTerminalUrl(tk.exchange, tk.symbol, tk.marketType), '_blank', 'noopener,noreferrer');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hoveredCoin, setFilters]);

  const handleHoverCoinEnter = useCallback((ticker: MarketTicker, index: number) => {
    const key = getTickerKey(ticker);
    setHoveredCoin((prev) => (prev && prev.key === key ? prev : { key, index, ticker }));
  }, []);

  const handleHoverCoinLeave = useCallback((key: string) => {
    setHoveredCoin((prev) => (prev && prev.key === key ? null : prev));
  }, []);

  const handleApplyPreset = useCallback(
    (p: SavedFilterPreset) => {
      let rawFilters: Partial<ScreenerFilters> = {};
      if (typeof p.filters === 'string') {
        try {
          rawFilters = JSON.parse(p.filters) || {};
        } catch {
          rawFilters = {};
        }
      } else if (p.filters && typeof p.filters === 'object') {
        rawFilters = p.filters;
      }
      setActivePresetId(p.id);
      setFilters({
        ...DEFAULT_SCREENER_FILTERS,
        ...rawFilters,
        visibleColumns: {
          ...DEFAULT_SCREENER_FILTERS.visibleColumns,
          ...(rawFilters.visibleColumns || {}),
        },
      });
    },
    [setFilters],
  );

  const handleSavePresetWithSelection = useCallback(
    async (name: string, filtersOverride?: ScreenerFilters) => {
      const created = (await onSavePreset(name, filtersOverride)) as SavedFilterPreset | undefined;
      if (created?.id) {
        setActivePresetId(created.id);
      }
      return created;
    },
    [onSavePreset],
  );

  const handleDeletePresetWithSelection = useCallback(
    async (id: string) => {
      if (activePresetId === id) setActivePresetId(null);
      if (onDeletePreset) await onDeletePreset(id);
    },
    [activePresetId, onDeletePreset],
  );

  const handleBlacklistSymbol = useCallback(
    (symbol: string) => {
      const upper = symbol.toUpperCase().trim();
      if (!upper) return;
      setHoveredCoin((prev) =>
        prev && (prev.ticker.symbol.toUpperCase() === upper || prev.ticker.baseAsset?.toUpperCase() === upper)
          ? null
          : prev,
      );
      setFilters((prev) => {
        const cur = prev.excludedSymbols ?? [];
        if (cur.includes(upper)) return prev;
        return { ...prev, excludedSymbols: [...cur, upper] };
      });
      setHiddenToastSymbol(upper);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setHiddenToastSymbol(null), 5000);
    },
    [setFilters],
  );

  const handleUndoBlacklist = useCallback(() => {
    if (!hiddenToastSymbol) return;
    const sym = hiddenToastSymbol;
    setFilters((prev) => ({
      ...prev,
      excludedSymbols: (prev.excludedSymbols ?? []).filter((s) => s !== sym),
    }));
    setHiddenToastSymbol(null);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, [hiddenToastSymbol, setFilters]);

  const handleSort = useCallback(
    (field: keyof MarketTicker) => {
      setFilters((prev) => ({
        ...prev,
        sortBy: field,
        sortOrder: prev.sortBy === field && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      }));
    },
    [setFilters],
  );

  const { symbolOptions, wallsBySymbol, watchlistedKeys, latestTriggerBySymbol, venuesByBase } = useScreenerLookups(
    tickers,
    activeWalls,
    watchlists,
    alertTriggers,
    isFilterDrawerOpen,
  );

  // Tickers are already throttled to 100ms in useRealtime; don't double-defer them.
  const deferredTickers = tickers;
  // Filter inputs stay instant; the heavy filter pass runs at lower priority.
  const deferredFilters = useDeferredValue(filters);

  // Always honour the user's selected venues strictly (never leak BingX/Gate tickers while Binance is loading).
  const effectiveFilters = deferredFilters;

  const baseFilteredSorted = useMemo(
    () => filterAndSortTickers(deferredTickers, effectiveFilters, watchlistedKeys, blacklist),
    [deferredTickers, effectiveFilters, watchlistedKeys, blacklist],
  );

  const filteredAndSortedTickers = useMemo(() => {
    let arr = baseFilteredSorted;
    if (filters.onlyWithWalls) {
      arr = arr.filter((tk) => {
        const wallData = wallsBySymbol.get(`${tk.exchange}:${tk.marketType}:${tk.symbol}`);
        return Boolean(wallData && wallData.bidWalls + wallData.askWalls > 0);
      });
    }
    if (filters.onlyWithWhales) {
      arr = arr.filter((tk) => Boolean(tk.whaleActivity));
    }
    if (filters.maxCoins && filters.maxCoins > 0 && arr.length > filters.maxCoins) {
      arr = arr.slice(0, filters.maxCoins);
    }
    return pinHoveredTicker(arr, deferredTickers, hoveredCoin, filters.excludedSymbols);
  }, [baseFilteredSorted, filters.onlyWithWalls, filters.onlyWithWhales, filters.maxCoins, filters.excludedSymbols, wallsBySymbol, deferredTickers, hoveredCoin]);

  // Prefetch candles for top 8 matched coins (debounced, table mode only) in the active filter timeframe
  // so switching to Charts is instant without saturating the browser's connection pool.
  const rawFilterTf = filters.changeTimeframe || filters.timeframe || '5m';
  const prefetchTf =
    rawFilterTf === '5s' || rawFilterTf === '15s' || rawFilterTf === '30s'
      ? '1m'
      : rawFilterTf === '30m'
        ? '15m'
        : rawFilterTf;

  const topPrefetchKey =
    viewMode === 'table'
      ? filteredAndSortedTickers
          .slice(0, 4)
          .map((tk) => `${tk.exchange}:${tk.marketType}:${tk.symbol}`)
          .join('|')
      : '';

  useEffect(() => {
    if (!topPrefetchKey) return;
    const top = filteredAndSortedTickers.slice(0, 4);
    const timer = window.setTimeout(() => {
      for (const tk of top) {
        if (!getCachedCandles(tk.symbol, tk.exchange, tk.marketType, prefetchTf, 80)) {
          fetchCandles(tk.symbol, tk.exchange, tk.marketType, prefetchTf, 80).catch(() => {});
        }
      }
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [topPrefetchKey, prefetchTf]);

  useScreenerSoundAlert(
    filteredAndSortedTickers,
    filters.soundAlert,
    filters.ignoreTickerEnabled,
    filters.ignoreTickerSec,
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary">
      <div className="flex-none">
        <ScreenerHeader
          filters={filters}
          setFilters={setFilters}
          presets={presets}
          onOpenFilterDrawer={handleOpenFilterDrawer}
          viewMode={viewMode}
          setViewMode={setViewMode}
          matchedCount={filteredAndSortedTickers.length}
        />
      </div>

      <div className="flex-1 overflow-hidden min-h-0 bg-card flex flex-col">
        <div key={viewMode} className="flex-1 overflow-hidden min-h-0 flex flex-col animate-view-fade">
          {viewMode === 'table' ? (
            <ScreenerTable
              tickers={filteredAndSortedTickers}
              isLoading={isLoading && tickers.length === 0}
              filters={filters}
              watchlistedKeys={watchlistedKeys}
              wallsBySymbol={wallsBySymbol}
              latestTriggerBySymbol={latestTriggerBySymbol}
              venuesByBase={venuesByBase}
              onSort={handleSort}
              onSelectSymbol={onSelectSymbol}
              onToggleWatchlist={onToggleWatchlist}
              onBlacklistSymbol={handleBlacklistSymbol}
              onOpenWhales={setWhaleModalSymbol}
              onHoverCoinEnter={handleHoverCoinEnter}
              onHoverCoinLeave={handleHoverCoinLeave}
              scrollContainerRef={tableScrollRef}
            />
          ) : (
            <ScreenerChartsGrid
              tickers={filteredAndSortedTickers}
              filters={filters}
              watchlistedKeys={watchlistedKeys}
              wallsBySymbol={wallsBySymbol}
              onSelectSymbol={onSelectSymbol}
              onToggleWatchlist={onToggleWatchlist}
              onBlacklistSymbol={handleBlacklistSymbol}
              onHoverCoinEnter={handleHoverCoinEnter}
              onHoverCoinLeave={handleHoverCoinLeave}
            />
          )}
        </div>

        <ScreenerBottomBar
          shownCount={filteredAndSortedTickers.length}
          totalCount={tickers.length}
          filters={filters}
          setFilters={setFilters}
          onScrollToTop={handleScrollToTop}
        />
      </div>

      {hiddenToastSymbol && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-[9998] flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0D1422]/95 backdrop-blur-xl border border-[#24C4E8]/30 ring-1 ring-inset ring-white/[0.06] shadow-[0_20px_50px_rgba(0,0,0,0.65),0_4px_16px_rgba(0,0,0,0.4)] text-[13px] text-slate-100 animate-toast-in"
        >
          <span>{t('screener.hiddenToast', { symbol: hiddenToastSymbol })}</span>
          <button
            type="button"
            onClick={handleUndoBlacklist}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#24C4E8]/15 hover:bg-[#24C4E8]/25 border border-[#24C4E8]/30 text-[#38BDF8] text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>{t('screener.undo')}</span>
          </button>
        </div>
      )}

      <FilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={handleCloseFilterDrawer}
        filters={filters}
        setFilters={setFilters}
        presets={presets}
        activePresetId={activePresetId}
        onApplyPreset={handleApplyPreset}
        onSaveCurrentPreset={handleSavePresetWithSelection}
        onDeletePreset={handleDeletePresetWithSelection}
        symbolOptions={symbolOptions}
        matchedCount={filteredAndSortedTickers.length}
      />
      <WhaleTracerModal symbol={whaleModalSymbol} onClose={() => setWhaleModalSymbol(null)} />
    </div>
  );
};

export const MarketScreener = React.memo(MarketScreenerComponent);
