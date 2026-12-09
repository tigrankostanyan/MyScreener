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
import { getTickerKey, pinHoveredTicker, type HoveredCoinPin } from './hoverPin';
import { filterAndSortTickers } from './filterAndSortTickers';
import { useScreenerSoundAlert } from './useScreenerSoundAlert';
import { useScreenerLookups } from './useScreenerLookups';
import { DEFAULT_SCREENER_FILTERS } from '@/lib/constants';
import { useI18n } from '@/i18n';

interface MarketScreenerProps {
  tickers: MarketTicker[];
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
  const [hoveredCoin, setHoveredCoin] = useState<HoveredCoinPin | null>(null);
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

  const handleHoverCoinEnter = useCallback((ticker: MarketTicker, index: number) => {
    const key = getTickerKey(ticker);
    setHoveredCoin((prev) => (prev && prev.key === key ? prev : { key, index, ticker }));
  }, []);

  const handleHoverCoinLeave = useCallback((key: string) => {
    setHoveredCoin((prev) => (prev && prev.key === key ? null : prev));
  }, []);

  const handleApplyPreset = useCallback(
    (p: SavedFilterPreset) => {
      setActivePresetId(p.id);
      setFilters({ ...DEFAULT_SCREENER_FILTERS, ...(p.filters || {}) });
    },
    [setFilters],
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

  const { symbolOptions, wallsBySymbol, watchlistedKeys, latestTriggerBySymbol } = useScreenerLookups(
    tickers,
    activeWalls,
    watchlists,
    alertTriggers,
    isFilterDrawerOpen,
  );

  const deferredTickers = useDeferredValue(tickers);
  const baseFilteredSorted = useMemo(
    () => filterAndSortTickers(deferredTickers, filters, watchlistedKeys, blacklist),
    [deferredTickers, filters, watchlistedKeys, blacklist],
  );

  const filteredAndSortedTickers = useMemo(() => {
    let arr = baseFilteredSorted;
    if (filters.onlyWithWalls) {
      arr = arr.filter((tk) => {
        const wallData = wallsBySymbol.get(`${tk.exchange}:${tk.marketType}:${tk.symbol}`);
        return Boolean(wallData && wallData.bidWalls + wallData.askWalls > 0);
      });
    }
    if (filters.maxCoins && filters.maxCoins > 0 && arr.length > filters.maxCoins) {
      arr = arr.slice(0, filters.maxCoins);
    }
    return pinHoveredTicker(arr, deferredTickers, hoveredCoin, filters.excludedSymbols);
  }, [baseFilteredSorted, filters.onlyWithWalls, filters.maxCoins, filters.excludedSymbols, wallsBySymbol, deferredTickers, hoveredCoin]);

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
              filters={filters}
              watchlistedKeys={watchlistedKeys}
              wallsBySymbol={wallsBySymbol}
              latestTriggerBySymbol={latestTriggerBySymbol}
              onSort={handleSort}
              onSelectSymbol={onSelectSymbol}
              onToggleWatchlist={onToggleWatchlist}
              onBlacklistSymbol={handleBlacklistSymbol}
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
        onSaveCurrentPreset={onSavePreset}
        onDeletePreset={onDeletePreset}
        symbolOptions={symbolOptions}
        matchedCount={filteredAndSortedTickers.length}
      />
    </div>
  );
};

export const MarketScreener = React.memo(MarketScreenerComponent);
