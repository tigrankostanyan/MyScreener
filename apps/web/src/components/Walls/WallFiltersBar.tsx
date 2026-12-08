import React from 'react';
import { Ban, X, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { ExchangeId, MarketType } from '@/types/index';
import { WALL_DISTANCE_THRESHOLDS, ALL_EXCHANGES, EXCHANGE_LABELS } from '@/lib/constants';
import { formatUsdCompact } from '@/lib/format';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n';

export interface WallStats {
  total: number;
  totalVolume: number;
  bidCount: number;
  askCount: number;
  bidVolume: number;
  askVolume: number;
  confirmedCount: number;
  formingCount: number;
}

interface WallFiltersBarProps {
  stats: WallStats;
  marketTypeFilter: 'ALL' | MarketType;
  onChangeMarketType: (val: 'ALL' | MarketType) => void;
  minVolumeUsd: number;
  onUpdateMinVolume: (val: number) => void;
  maxVolumeUsd: number | undefined;
  onChangeMaxVolume: (val: number | undefined) => void;
  maxDistancePercent: number;
  onUpdateMaxDistance: (val: number) => void;
  selectedExchanges: ExchangeId[];
  onToggleExchange: (ex: ExchangeId) => void;
  localBlacklist: string[];
  blacklistInput: string;
  onChangeBlacklistInput: (val: string) => void;
  onAddLocalBlacklist: () => void;
  onRemoveLocalBlacklist: (sym: string) => void;
  showAdvancedFilters: boolean;
  onToggleAdvancedFilters: () => void;
  hasCustomFilters: boolean;
  onResetFilters: () => void;
}

const inputCls =
  'bg-primary border border-divider rounded-md px-2.5 py-1 text-main text-xs font-mono focus:border-accent focus:outline-none';

export const WallFiltersBar: React.FC<WallFiltersBarProps> = ({
  stats,
  marketTypeFilter,
  onChangeMarketType,
  minVolumeUsd,
  onUpdateMinVolume,
  maxVolumeUsd,
  onChangeMaxVolume,
  maxDistancePercent,
  onUpdateMaxDistance,
  selectedExchanges,
  onToggleExchange,
  localBlacklist,
  blacklistInput,
  onChangeBlacklistInput,
  onAddLocalBlacklist,
  onRemoveLocalBlacklist,
  showAdvancedFilters,
  onToggleAdvancedFilters,
  hasCustomFilters,
  onResetFilters,
}) => {
  const { t } = useI18n();

  return (
    <div className="px-4 py-2.5 border-b border-divider bg-card flex-none space-y-2.5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-surface px-3 py-2 rounded-lg border border-divider flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-muted font-medium">{t('walls.kpi.activeWalls')}</div>
            <div className="text-[11px] text-muted/80 tabular-nums">
              {t('walls.kpi.confForm', { confirmed: stats.confirmedCount, forming: stats.formingCount })}
            </div>
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-white">{stats.total}</div>
        </div>
        <div className="bg-surface px-3 py-2 rounded-lg border border-divider flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-muted font-medium">{t('walls.kpi.totalLiquidity')}</div>
            <div className="text-[11px] text-muted/80">{t('walls.kpi.orderBookDepth')}</div>
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-accent">{formatUsdCompact(stats.totalVolume, 2)}</div>
        </div>
        <div className="bg-surface px-3 py-2 rounded-lg border border-divider flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-muted font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-bid" />
              {t('walls.kpi.bidSupport')}
            </div>
            <div className="text-[11px] text-muted/80 font-mono tabular-nums">{formatUsdCompact(stats.bidVolume, 2)}</div>
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-bid">{stats.bidCount}</div>
        </div>
        <div className="bg-surface px-3 py-2 rounded-lg border border-divider flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-muted font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-ask" />
              {t('walls.kpi.askResistance')}
            </div>
            <div className="text-[11px] text-muted/80 font-mono tabular-nums">{formatUsdCompact(stats.askVolume, 2)}</div>
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-ask">{stats.askCount}</div>
        </div>
      </div>

      <div className="pt-2 border-t border-divider/60 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="flex items-center bg-primary rounded-lg border border-divider p-0.5">
          {(['ALL', 'SPOT', 'FUTURES'] as const).map((mt) => (
            <button
              key={mt}
              type="button"
              onClick={() => onChangeMarketType(mt)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors cursor-pointer ${
                marketTypeFilter === mt ? 'bg-panel text-white font-semibold' : 'text-muted hover:text-main'
              }`}
            >
              {mt === 'ALL' ? t('walls.filter.all') : mt === 'SPOT' ? t('walls.filter.spot') : t('walls.filter.futures')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-muted font-medium">{t('walls.filter.minUsd')}</span>
          <input
            type="number"
            min={0}
            step={10000}
            value={minVolumeUsd}
            onChange={(e) => {
              const v = e.target.value !== '' ? Number(e.target.value) : 0;
              if (Number.isFinite(v) && v >= 0) onUpdateMinVolume(v);
            }}
            className={`${inputCls} w-28`}
            placeholder={t('walls.filter.minPlaceholder')}
          />
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-muted font-medium">{t('walls.filter.maxUsd')}</span>
          <input
            type="number"
            min={0}
            step={10000}
            value={maxVolumeUsd ?? ''}
            onChange={(e) => {
              const v = e.target.value !== '' ? Number(e.target.value) : undefined;
              onChangeMaxVolume(v !== undefined && Number.isFinite(v) && v >= 0 ? v : undefined);
            }}
            className={`${inputCls} w-24`}
            placeholder={t('walls.filter.any')}
          />
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-muted font-medium">{t('walls.filter.maxDist')}</span>
          <Select
            value={String(maxDistancePercent)}
            onChange={(val) => onUpdateMaxDistance(Number(val))}
            options={WALL_DISTANCE_THRESHOLDS.map((d) => ({
              value: String(d),
              label: `${d.toFixed(1)}%`,
            }))}
            className="w-24"
          />
        </div>

        <button
          type="button"
          onClick={onToggleAdvancedFilters}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
            showAdvancedFilters || selectedExchanges.length > 0 || localBlacklist.length > 0
              ? 'bg-accent/15 border-accent/40 text-accent'
              : 'bg-surface border-divider text-muted hover:text-main'
          }`}
        >
          <SlidersHorizontal size={13} />
          <span>{t('walls.filter.exchangesExclude')}</span>
          {selectedExchanges.length + localBlacklist.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-accent text-white text-[11px] font-mono font-bold">
              {selectedExchanges.length + localBlacklist.length}
            </span>
          )}
        </button>

        {hasCustomFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="ml-auto flex items-center gap-1 text-muted hover:text-white transition cursor-pointer font-medium"
            title={t('walls.filter.resetTitle')}
          >
            <RotateCcw size={12} />
            <span>{t('walls.filter.reset')}</span>
          </button>
        )}
      </div>

      {showAdvancedFilters && (
        <div className="pt-2 border-t border-divider/60 flex flex-wrap items-center justify-between gap-3 text-xs animate-dropdown-in">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted font-medium mr-0.5">{t('walls.filter.exchanges')}</span>
            {ALL_EXCHANGES.filter((ex) => ex !== 'STOCK_EXCHANGE').map((ex) => {
              const active = selectedExchanges.includes(ex);
              return (
                <button
                  key={ex}
                  type="button"
                  onClick={() => onToggleExchange(ex)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer border ${
                    active
                      ? 'bg-accent text-white border-accent'
                      : 'bg-primary text-muted hover:text-white border-divider'
                  }`}
                >
                  {EXCHANGE_LABELS[ex]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Ban size={13} className="text-ask shrink-0" />
              <input
                type="text"
                value={blacklistInput}
                onChange={(e) => onChangeBlacklistInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onAddLocalBlacklist();
                  }
                }}
                placeholder={t('walls.filter.excludePlaceholder')}
                className={`${inputCls} w-44`}
              />
              <button
                type="button"
                onClick={onAddLocalBlacklist}
                className="px-2.5 py-1 rounded-md bg-ask/15 hover:bg-ask/25 text-ask border border-ask/40 font-semibold transition cursor-pointer"
              >
                {t('walls.filter.exclude')}
              </button>
            </div>

            {localBlacklist.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {localBlacklist.map((sym) => (
                  <span
                    key={sym}
                    className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded bg-ask/15 border border-ask/40 text-ask font-mono font-semibold text-[11px]"
                  >
                    <span>{sym}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveLocalBlacklist(sym)}
                      className="p-0.5 rounded hover:bg-ask/30 cursor-pointer"
                      aria-label={t('walls.filter.removeBlacklistAria', { symbol: sym })}
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
