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
    <div className="px-4 py-3 border-b border-white/[0.06] bg-card flex flex-wrap items-center justify-between gap-3 select-none flex-none">
      <div className="flex flex-wrap items-center gap-2">
        <ScreenerHeaderMenus
          filters={filters}
          setFilters={setFilters}
          openMenu={openMenu}
          setOpenMenu={setOpenMenu}
          matchedCount={matchedCount}
        />

        <div className="hidden sm:block w-px h-5 bg-white/[0.08] mx-0.5 shrink-0" aria-hidden="true" />

        <div className="relative flex items-center h-9 bg-[#0B0F17] border border-white/[0.08] rounded-lg px-3 focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/15 w-48 sm:w-56 transition-colors">
          <Search size={14} className="text-slate-500 shrink-0 mr-2" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))}
            placeholder={t('screener.filterPlaceholder')}
            className="w-full bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none text-[13px] font-mono"
          />
          {filters.searchQuery && (
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, searchQuery: '' }))}
              className="text-slate-500 hover:text-slate-100 cursor-pointer ml-1"
              title={t('screener.clearFilter')}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex items-center h-9 bg-[#0B0F17] rounded-lg border border-white/[0.08] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1.5 h-full px-3 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
              viewMode === 'table' ? 'bg-white/[0.08] text-slate-100 font-semibold' : 'text-slate-400 hover:text-slate-100'
            }`}
            title={t('screener.view.tableTitle')}
          >
            <Table2 size={14} />
            <span>{t('screener.view.table')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('charts')}
            className={`flex items-center gap-1.5 h-full px-3 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
              viewMode === 'charts' ? 'bg-white/[0.08] text-accent font-semibold' : 'text-slate-400 hover:text-slate-100'
            }`}
            title={t('screener.view.chartsTitle')}
          >
            <LayoutGrid size={14} />
            <span>{t('screener.view.charts')}</span>
          </button>
        </div>

        {presets.length > 0 && (
          <div className="hidden 2xl:flex items-center gap-1.5 pl-1 border-l border-white/[0.08]">
            {presets.slice(0, 3).map((p) => (
              <button
                key={p.id}
                onClick={() => setFilters({ ...DEFAULT_SCREENER_FILTERS, ...(p.filters || {}) })}
                className="h-9 px-3 rounded-lg text-[13px] font-medium bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-slate-100 border border-white/[0.08] transition-colors cursor-pointer"
              >
                {p.name}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={onOpenFilterDrawer}
          className={`flex items-center gap-2 h-9 px-3.5 rounded-lg text-[13px] font-semibold transition-colors border cursor-pointer ${
            activeFilterCount > 0
              ? 'bg-accent hover:bg-accent/90 text-white border-accent'
              : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border-white/[0.08]'
          }`}
        >
          <Filter size={14} />
          <span>{t('screener.filters')}</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-mono tabular-nums font-bold leading-none">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
});

ScreenerHeader.displayName = 'ScreenerHeader';
