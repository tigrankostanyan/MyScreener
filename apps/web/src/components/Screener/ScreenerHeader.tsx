'use client';

import React, { useState } from 'react';
import { Filter, Search, X, LayoutGrid, Table2 } from 'lucide-react';
import type { ScreenerFilters, SavedFilterPreset } from '@/types/index';
import { DEFAULT_SCREENER_FILTERS } from '@/lib/constants';
import { useI18n } from '@/i18n';
import { ScreenerHeaderMenus, type HeaderMenuKind } from './ScreenerHeaderMenus';

export type ScreenerViewMode = 'table' | 'charts';

interface ScreenerHeaderProps {
  filters: ScreenerFilters;
  setFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
  presets: SavedFilterPreset[];
  onOpenFilterDrawer: () => void;
  viewMode: ScreenerViewMode;
  setViewMode: (mode: ScreenerViewMode) => void;
  matchedCount?: number;
}

export const ScreenerHeader: React.FC<ScreenerHeaderProps> = React.memo(({
  filters,
  setFilters,
  presets,
  onOpenFilterDrawer,
  viewMode,
  setViewMode,
  matchedCount,
}) => {
  const { t } = useI18n();
  const [openMenu, setOpenMenu] = useState<HeaderMenuKind>(null);

  const activeFilterCount = [
    filters.onlyWithWalls,
    filters.onlyWatchlist,
    Boolean(filters.exchanges && filters.exchanges.length > 0),
    Boolean(filters.excludedExchanges && filters.excludedExchanges.length > 0),
    Boolean(filters.requiredVenues && filters.requiredVenues.length > 0),
    Boolean(filters.quoteAssets && filters.quoteAssets.length > 0),
    Boolean(filters.excludedSymbols && filters.excludedSymbols.length > 0),
    filters.priceMin !== undefined || filters.priceMax !== undefined,
    filters.changeMin !== undefined || filters.changeMax !== undefined,
    filters.volumeMinUsd !== undefined || filters.volumeMaxUsd !== undefined,
    filters.spreadMin !== undefined || filters.spreadMax !== undefined,
    filters.maDistanceMin !== undefined || filters.maDistanceMax !== undefined,
    filters.athDistanceMin !== undefined || filters.athDistanceMax !== undefined,
    filters.atlDistanceMin !== undefined || filters.atlDistanceMax !== undefined,
    filters.volatilityMin !== undefined || filters.volatilityMax !== undefined,
    filters.volumeSpikeMinPercent !== undefined,
  ].filter(Boolean).length;

  return (
    <div className="px-4 py-2.5 border-b border-divider bg-card flex flex-wrap items-center justify-between gap-2.5 select-none flex-none">
      <div className="flex flex-wrap items-center gap-2">
        <ScreenerHeaderMenus
          filters={filters}
          setFilters={setFilters}
          openMenu={openMenu}
          setOpenMenu={setOpenMenu}
          matchedCount={matchedCount}
        />

        <div className="relative flex items-center bg-primary border border-divider rounded-lg px-2.5 py-1 focus-within:border-accent w-44 sm:w-52">
          <Search size={13} className="text-muted shrink-0 mr-1.5" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))}
            placeholder={t('screener.filterPlaceholder')}
            className="w-full bg-transparent text-main placeholder-muted/70 focus:outline-none text-xs font-mono"
          />
          {filters.searchQuery && (
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, searchQuery: '' }))}
              className="text-muted hover:text-white cursor-pointer ml-1"
              title={t('screener.clearFilter')}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center bg-primary rounded-lg border border-divider p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'table' ? 'bg-panel text-white font-semibold' : 'text-muted hover:text-main'
            }`}
            title={t('screener.view.tableTitle')}
          >
            <Table2 size={13} />
            <span>{t('screener.view.table')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('charts')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'charts' ? 'bg-panel text-accent font-semibold' : 'text-muted hover:text-main'
            }`}
            title={t('screener.view.chartsTitle')}
          >
            <LayoutGrid size={13} />
            <span>{t('screener.view.charts')}</span>
          </button>
        </div>

        <div className="hidden 2xl:flex items-center gap-1.5">
          {presets.slice(0, 3).map((p) => (
            <button
              key={p.id}
              onClick={() => setFilters({ ...DEFAULT_SCREENER_FILTERS, ...(p.filters || {}) })}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface hover:bg-panel text-muted hover:text-white border border-divider transition-colors cursor-pointer"
            >
              {p.name}
            </button>
          ))}
        </div>

        <button
          onClick={onOpenFilterDrawer}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border cursor-pointer ${
            activeFilterCount > 0
              ? 'bg-accent text-white border-accent'
              : 'bg-surface hover:bg-panel text-main border-divider'
          }`}
        >
          <Filter size={13} />
          <span>{t('screener.filters')}</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-white text-[11px] font-mono font-bold leading-tight">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
});

ScreenerHeader.displayName = 'ScreenerHeader';
