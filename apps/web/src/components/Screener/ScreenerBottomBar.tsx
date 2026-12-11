'use client';

import React from 'react';
import { X, ArrowUp, RotateCcw } from 'lucide-react';
import type { ScreenerFilters } from '@/types/index';
import { DEFAULT_SCREENER_FILTERS, EXCHANGE_LABELS, formatTimeframeLabel } from '@/lib/constants';
import { useI18n } from '@/i18n';

interface ScreenerBottomBarProps {
  shownCount: number;
  totalCount: number;
  filters: ScreenerFilters;
  setFilters?: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
  onScrollToTop?: () => void;
}

export const ScreenerBottomBar: React.FC<ScreenerBottomBarProps> = ({
  shownCount,
  totalCount,
  filters,
  setFilters,
  onScrollToTop,
}) => {
  const { t, locale } = useI18n();
  const chips: { key: string; label: string; onRemove: () => void }[] = [];

  if (setFilters) {
    if (filters.category !== 'ALL') {
      chips.push({
        key: 'category',
        label: filters.category === 'CRYPTO' ? t('screener.category.crypto') : t('screener.category.stocks'),
        onRemove: () => setFilters((p) => ({ ...p, category: 'ALL' })),
      });
    }
    if (filters.marketType !== 'ALL') {
      chips.push({
        key: 'marketType',
        label: filters.marketType === 'FUTURES' ? t('screener.market.futures') : t('screener.market.spot'),
        onRemove: () => setFilters((p) => ({ ...p, marketType: 'ALL' })),
      });
    }
    if (filters.searchQuery) {
      chips.push({
        key: 'search',
        label: `"${filters.searchQuery}"`,
        onRemove: () => setFilters((p) => ({ ...p, searchQuery: '' })),
      });
    }
    if (filters.onlyWithWalls) {
      chips.push({
        key: 'walls',
        label: t('screener.bottom.wallsOnly'),
        onRemove: () => setFilters((p) => ({ ...p, onlyWithWalls: false })),
      });
    }
    if (filters.onlyWatchlist) {
      chips.push({
        key: 'watchlist',
        label: t('screener.bottom.watchlistOnly'),
        onRemove: () => setFilters((p) => ({ ...p, onlyWatchlist: false })),
      });
    }
    if (filters.requiredVenues && filters.requiredVenues.length > 0) {
      const mode = filters.venueMatchMode ?? 'ALL';
      const sep = mode === 'ALL' ? ' + ' : ' / ';
      const venueText = filters.requiredVenues
        .map(
          (v) =>
            `${EXCHANGE_LABELS[v.exchange]} ${
              v.marketType === 'FUTURES' ? t('screener.market.futures') : t('screener.market.spot')
            }`,
        )
        .join(sep);
      chips.push({
        key: 'requiredVenues',
        label:
          filters.requiredVenues.length > 1 && mode === 'ALL'
            ? t('screener.bottom.overlap', { venues: venueText })
            : venueText,
        onRemove: () => setFilters((p) => ({ ...p, requiredVenues: [] })),
      });
    }
    if (filters.exchanges && filters.exchanges.length > 0) {
      chips.push({
        key: 'exchanges',
        label:
          filters.exchanges.length === 1
            ? t('screener.bottom.exchangeSingle', { count: filters.exchanges.length })
            : t('screener.bottom.exchangePlural', { count: filters.exchanges.length }),
        onRemove: () => setFilters((p) => ({ ...p, exchanges: [] })),
      });
    }
    if (filters.excludedExchanges && filters.excludedExchanges.length > 0) {
      chips.push({
        key: 'excludedExchanges',
        label: t('screener.bottom.exclude', {
          exchanges: filters.excludedExchanges.map((ex) => EXCHANGE_LABELS[ex]).join(', '),
        }),
        onRemove: () => setFilters((p) => ({ ...p, excludedExchanges: [] })),
      });
    }
    if (filters.excludedVenues && filters.excludedVenues.length > 0) {
      chips.push({
        key: 'excludedVenues',
        label: t('screener.bottom.exclude', {
          exchanges: filters.excludedVenues
            .map(
              (v) =>
                `${EXCHANGE_LABELS[v.exchange]} ${
                  v.marketType === 'FUTURES' ? t('screener.market.futures') : t('screener.market.spot')
                }`,
            )
            .join(', '),
        }),
        onRemove: () => setFilters((p) => ({ ...p, excludedVenues: [] })),
      });
    }
    if (filters.excludedSymbols && filters.excludedSymbols.length > 0) {
      chips.push({
        key: 'excludedSymbols',
        label: t('screener.bottom.hiddenCount', { count: filters.excludedSymbols.length }),
        onRemove: () => setFilters((p) => ({ ...p, excludedSymbols: [] })),
      });
    }
    if (filters.changeMin !== undefined || filters.changeMax !== undefined) {
      const tf = filters.changeTimeframe || filters.timeframe || '5m';
      const rangeText =
        filters.changeMin !== undefined && filters.changeMax !== undefined
          ? `${filters.changeMin}%..${filters.changeMax}%`
          : filters.changeMin !== undefined
            ? `≥ ${filters.changeMin}%`
            : `≤ ${filters.changeMax}%`;
      chips.push({
        key: 'changeRange',
        label: t('screener.bottom.moveRange', { tf: formatTimeframeLabel(tf, locale), range: rangeText }),
        onRemove: () => setFilters((p) => ({ ...p, changeMin: undefined, changeMax: undefined })),
      });
    }
  }

  return (
    <div className="min-h-10 py-2 bg-[#0E131D] border-t border-white/[0.06] px-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 flex-none">
      <div className="flex flex-wrap items-center gap-2">
        <span>
          {t('screener.bottom.showing')} <strong className="text-slate-100 font-mono tabular-nums">{shownCount}</strong>{' '}
          {t('screener.bottom.of')} <strong className="text-slate-100 font-mono tabular-nums">{totalCount}</strong>{' '}
          {t('screener.bottom.instruments')}
        </span>

        {chips.map((chip) => (
          <span
            key={chip.key}
            className="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-slate-200 text-xs font-medium"
          >
            <span>{chip.label}</span>
            <button
              type="button"
              onClick={chip.onRemove}
              className="p-0.5 rounded hover:bg-white/[0.08] text-slate-400 hover:text-slate-100 cursor-pointer"
              aria-label={t('screener.bottom.removeFilterAria', { label: chip.label })}
            >
              <X size={11} />
            </button>
          </span>
        ))}

        {chips.length > 1 && setFilters && (
          <button
            type="button"
            onClick={() => setFilters({ ...DEFAULT_SCREENER_FILTERS })}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-accent transition-colors cursor-pointer font-medium"
          >
            <RotateCcw size={11} />
            <span>{t('screener.bottom.resetAll')}</span>
          </button>
        )}
      </div>

      {onScrollToTop && (
        <button
          type="button"
          onClick={onScrollToTop}
          className="inline-flex items-center gap-1 h-7 px-2.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-md text-slate-200 text-xs font-medium transition-colors cursor-pointer"
          title={t('screener.bottom.scrollTopTitle')}
        >
          <ArrowUp size={12} />
          <span>{t('screener.bottom.top')}</span>
        </button>
      )}
    </div>
  );
};
