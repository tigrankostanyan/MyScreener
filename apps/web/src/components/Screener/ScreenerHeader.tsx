'use client';

import React, { useState } from 'react';
import { Filter, LayoutGrid, Table2, Rows3, Sparkles, Flame, Activity, Percent, RotateCcw, Layers, Radar } from 'lucide-react';
import type { ScreenerFilters, SavedFilterPreset } from '@/types/index';
import { DEFAULT_SCREENER_FILTERS, INITIAL_SCREENER_FILTERS } from '@/lib/constants';
import { useI18n } from '@/i18n';
import { ScreenerHeaderMenus, type HeaderMenuKind } from './ScreenerHeaderMenus';

interface QuickScalperPreset {
  id: string;
  label: string;
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  apply: (prev: ScreenerFilters) => ScreenerFilters;
  isActive: (f: ScreenerFilters) => boolean;
}

const QUICK_SCALPER_PRESETS: QuickScalperPreset[] = [
  {
    id: 'in-play',
    label: 'In-Play Movers',
    title: '24h Vol >= $20M, 5m Vol >= $250K, NATR >= 1.0%, |5m Chg| >= 0.5%',
    icon: Flame,
    apply: (prev) => ({
      ...INITIAL_SCREENER_FILTERS,
      requiredVenues: prev.requiredVenues?.length ? prev.requiredVenues : INITIAL_SCREENER_FILTERS.requiredVenues,
      compactMode: prev.compactMode,
      changeTimeframe: '5m',
      timeframe: '5m',
      volumeTimeframe: '5m',
      volume24hMinUsd: 20_000_000,
      volumeMinUsd: 250_000,
      changeMin: 0.5,
      natrMin: 1.0,
      sortBy: 'percentageChange',
      sortOrder: 'desc',
    }),
    isActive: (f) => !f.onlyWithWalls && f.volume24hMinUsd === 20_000_000 && f.volumeMinUsd === 250_000 && f.changeMin === 0.5 && f.natrMin === 1.0,
  },
  {
    id: 'impulse-combo',
    label: 'In-Play + Wall',
    title: 'Impulse combo: 24h Vol >= $20M, 5m Vol >= $250K, NATR >= 1.0%, |5m Chg| >= 0.5%, active limit wall, sound alert ON',
    icon: Layers,
    apply: (prev) => ({
      ...INITIAL_SCREENER_FILTERS,
      requiredVenues: prev.requiredVenues?.length ? prev.requiredVenues : INITIAL_SCREENER_FILTERS.requiredVenues,
      compactMode: prev.compactMode,
      changeTimeframe: '5m',
      timeframe: '5m',
      volumeTimeframe: '5m',
      volume24hMinUsd: 20_000_000,
      volumeMinUsd: 250_000,
      changeMin: 0.5,
      natrMin: 1.0,
      onlyWithWalls: true,
      soundAlert: true,
      sortBy: 'percentageChange',
      sortOrder: 'desc',
    }),
    isActive: (f) => Boolean(f.onlyWithWalls) && f.volume24hMinUsd === 20_000_000 && f.changeMin === 0.5 && f.natrMin === 1.0,
  },
  {
    id: 'whale-flow',
    label: 'Whale Flow',
    title: 'Coins with Hyperliquid on-chain whale activity, 24h Vol >= $10M, sound alert ON',
    icon: Radar,
    apply: (prev) => ({
      ...INITIAL_SCREENER_FILTERS,
      requiredVenues: prev.requiredVenues?.length ? prev.requiredVenues : INITIAL_SCREENER_FILTERS.requiredVenues,
      compactMode: prev.compactMode,
      volume24hMinUsd: 10_000_000,
      volumeMinUsd: undefined,
      onlyWithWhales: true,
      soundAlert: true,
      sortBy: 'volumeUsd',
      sortOrder: 'desc',
    }),
    isActive: (f) => Boolean(f.onlyWithWhales),
  },
  {
    id: 'high-natr',
    label: 'High NATR',
    title: 'High Volatility: 24h Vol >= $10M, NATR >= 1.5%, 5m Vol >= $100K',
    icon: Activity,
    apply: (prev) => ({
      ...INITIAL_SCREENER_FILTERS,
      requiredVenues: prev.requiredVenues?.length ? prev.requiredVenues : INITIAL_SCREENER_FILTERS.requiredVenues,
      compactMode: prev.compactMode,
      volume24hMinUsd: 10_000_000,
      volumeMinUsd: 100_000,
      natrMin: 1.5,
      sortBy: 'natr',
      sortOrder: 'desc',
    }),
    isActive: (f) => f.natrMin === 1.5 && f.sortBy === 'natr',
  },
  {
    id: 'uncorrelated',
    label: 'BTC ρ < 0.35',
    title: 'Independent movers decoupled from BTC (24h Vol >= $10M, BTC Corr <= 0.35)',
    icon: Sparkles,
    apply: (prev) => ({
      ...INITIAL_SCREENER_FILTERS,
      requiredVenues: prev.requiredVenues?.length ? prev.requiredVenues : INITIAL_SCREENER_FILTERS.requiredVenues,
      compactMode: prev.compactMode,
      volume24hMinUsd: 10_000_000,
      volumeMinUsd: 100_000,
      btcCorrelationMax: 0.35,
      sortBy: 'percentageChange',
      sortOrder: 'desc',
    }),
    isActive: (f) => f.btcCorrelationMax === 0.35,
  },
  {
    id: 'funding-squeeze',
    label: 'Short Squeeze FR',
    title: 'Negative Funding Rate <= -0.02% (24h Vol >= $10M, potential short squeeze)',
    icon: Percent,
    apply: (prev) => ({
      ...INITIAL_SCREENER_FILTERS,
      requiredVenues: prev.requiredVenues?.length ? prev.requiredVenues : INITIAL_SCREENER_FILTERS.requiredVenues,
      compactMode: prev.compactMode,
      volume24hMinUsd: 10_000_000,
      volumeMinUsd: 50_000,
      fundingRateMax: -0.02,
      sortBy: 'fundingRate',
      sortOrder: 'asc',
    }),
    isActive: (f) => f.fundingRateMax === -0.02 && f.sortBy === 'fundingRate',
  },
];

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
    filters.onlyWithWhales,
    filters.onlyWatchlist,
    Boolean(filters.exchanges && filters.exchanges.length > 0),
    Boolean(
      (filters.excludedExchanges && filters.excludedExchanges.length > 0) ||
      (filters.excludedVenues && filters.excludedVenues.length > 0),
    ),
    Boolean(filters.requiredVenues && filters.requiredVenues.length > 0),
    Boolean(filters.quoteAssets && filters.quoteAssets.length > 0),
    Boolean(filters.excludedSymbols && filters.excludedSymbols.length > 0),
    filters.priceMin !== undefined || filters.priceMax !== undefined,
    filters.changeMin !== undefined || filters.changeMax !== undefined,
    filters.volumeMinUsd !== undefined || filters.volumeMaxUsd !== undefined,
    filters.volume24hMinUsd !== undefined || filters.volume24hMaxUsd !== undefined,
    filters.spreadMin !== undefined || filters.spreadMax !== undefined,
    filters.maDistanceMin !== undefined || filters.maDistanceMax !== undefined,
    filters.athDistanceMin !== undefined || filters.athDistanceMax !== undefined,
    filters.atlDistanceMin !== undefined || filters.atlDistanceMax !== undefined,
    filters.volatilityMin !== undefined || filters.volatilityMax !== undefined,
    filters.natrMin !== undefined || filters.natrMax !== undefined,
    filters.btcCorrelationMin !== undefined || filters.btcCorrelationMax !== undefined,
    filters.fundingRateMin !== undefined || filters.fundingRateMax !== undefined,
    filters.oiChangeMin !== undefined || filters.oiChangeMax !== undefined,
    filters.volumeSpikeMinPercent !== undefined,
  ].filter(Boolean).length;

  const hasQuickPresetActive = QUICK_SCALPER_PRESETS.some((p) => p.isActive(filters));

  return (
    <div className="border-b border-white/[0.06] bg-card select-none flex-none">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ScreenerHeaderMenus
          filters={filters}
          setFilters={setFilters}
          openMenu={openMenu}
          setOpenMenu={setOpenMenu}
          matchedCount={matchedCount}
        />
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex items-center h-9 bg-[#0B0F17] rounded-lg border border-white/[0.08] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1.5 h-full px-3 rounded-md text-[13px] font-medium transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 ${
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
            className={`flex items-center gap-1.5 h-full px-3 rounded-md text-[13px] font-medium transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-accent/50 ${
              viewMode === 'charts' ? 'bg-white/[0.08] text-accent font-semibold' : 'text-slate-400 hover:text-slate-100'
            }`}
            title={t('screener.view.chartsTitle')}
          >
            <LayoutGrid size={14} />
            <span>{t('screener.view.charts')}</span>
          </button>
        </div>

        {viewMode === 'table' && (
          <button
            type="button"
            onClick={() => setFilters((prev) => ({ ...prev, compactMode: !prev.compactMode }))}
            className={`flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer ${
              filters.compactMode
                ? 'bg-accent/15 text-accent border-accent/40 font-semibold'
                : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border-white/[0.08]'
            }`}
            title="Compact Scalper Mode (20+ rows on screen)"
          >
            <Rows3 size={14} />
            <span className="hidden xl:inline">Compact</span>
          </button>
        )}

        {presets.length > 0 && (
          <div className="hidden 2xl:flex items-center gap-1.5 pl-1 border-l border-white/[0.08]">
            {presets.slice(0, 3).map((p) => (
              <button
                key={p.id}
                onClick={() => {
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
                  setFilters({
                    ...DEFAULT_SCREENER_FILTERS,
                    ...rawFilters,
                    visibleColumns: {
                      ...DEFAULT_SCREENER_FILTERS.visibleColumns,
                      ...(rawFilters.visibleColumns || {}),
                    },
                  });
                }}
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

      {/* 1-Click Pro Scalper Presets & Hotkeys Strip */}
      <div className="px-4 py-1.5 border-t border-white/[0.045] bg-[#0B0F17]/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">Setups:</span>
          {QUICK_SCALPER_PRESETS.map((preset) => {
            const Icon = preset.icon;
            const active = preset.isActive(filters);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  setFilters((prev) =>
                    active
                      ? {
                          ...INITIAL_SCREENER_FILTERS,
                          requiredVenues: prev.requiredVenues?.length ? prev.requiredVenues : INITIAL_SCREENER_FILTERS.requiredVenues,
                          compactMode: prev.compactMode,
                        }
                      : preset.apply(prev),
                  )
                }
                title={preset.title}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium border cursor-pointer transition ${
                  active
                    ? 'bg-accent/20 text-accent border-accent/50 font-semibold'
                    : 'bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 border-white/[0.07]'
                }`}
              >
                <Icon size={11} />
                <span>{preset.label}</span>
              </button>
            );
          })}
          {hasQuickPresetActive && (
            <button
              type="button"
              onClick={() =>
                setFilters((prev) => ({
                  ...INITIAL_SCREENER_FILTERS,
                  requiredVenues: prev.requiredVenues?.length ? prev.requiredVenues : INITIAL_SCREENER_FILTERS.requiredVenues,
                  compactMode: prev.compactMode,
                }))
              }
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-slate-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] cursor-pointer transition"
              title="Reset to default Binance Futures view"
            >
              <RotateCcw size={10} />
              <span>Reset</span>
            </button>
          )}
        </div>
        <div className="hidden lg:flex items-center gap-2 font-mono text-[10px] text-slate-500">
          <span><kbd className="px-1 py-0.5 rounded bg-white/[0.05] text-slate-300">1-4</kbd> TF</span>
          <span><kbd className="px-1 py-0.5 rounded bg-white/[0.05] text-slate-300">C</kbd> Copy</span>
          <span><kbd className="px-1 py-0.5 rounded bg-white/[0.05] text-slate-300">T</kbd> TV</span>
          <span><kbd className="px-1 py-0.5 rounded bg-white/[0.05] text-slate-300">E</kbd> Exchange</span>
          <span><kbd className="px-1 py-0.5 rounded bg-white/[0.05] text-slate-300">F</kbd> Filters</span>
        </div>
      </div>
    </div>
  );
});

ScreenerHeader.displayName = 'ScreenerHeader';
