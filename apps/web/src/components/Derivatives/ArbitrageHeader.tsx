'use client';

import React from 'react';
import { ArrowLeftRight, RotateCcw } from 'lucide-react';
import type { ExchangeId, Timeframe } from '@/types/index';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { useI18n } from '@/i18n';
import {
  ChartGridControls,
  CRYPTO_EXCHANGES,
  NUMERIC_INPUT_CLS,
  SearchFilterInput,
  SegmentedControl,
  ViewModeToggle,
  type ChartCount,
  type DerivativesViewMode,
} from './DerivativesShared';
import type { ArbMode, ArbOpportunity } from './arbitrageUtils';

const ARB_CHART_TFS: Timeframe[] = ['1m', '5m', '15m', '1h'];

interface ArbitrageHeaderProps {
  topOpp: ArbOpportunity | null;
  topBasis: ArbOpportunity | null;
  opportunitiesCount: number;
  viewMode: DerivativesViewMode;
  onViewModeChange: (mode: DerivativesViewMode) => void;
  chartCount: ChartCount;
  onChartCountChange: (count: ChartCount) => void;
  chartTf: Timeframe;
  onChartTfChange: (tf: Timeframe) => void;
  chartPage: number;
  onChartPageChange: (page: number) => void;
  mode: ArbMode;
  onModeChange: (mode: ArbMode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  buyExchange: ExchangeId | 'ALL';
  onBuyExchangeChange: (ex: ExchangeId | 'ALL') => void;
  sellExchange: ExchangeId | 'ALL';
  onSellExchangeChange: (ex: ExchangeId | 'ALL') => void;
  minSpreadStr: string;
  onMinSpreadChange: (v: string) => void;
  minVolumeStr: string;
  onMinVolumeChange: (v: string) => void;
  onlyVerifiedRatio: boolean;
  isVerifyingRatios?: boolean;
  onToggleVerifiedRatio: () => void;
  onReset: () => void;
}

export const ArbitrageHeader: React.FC<ArbitrageHeaderProps> = React.memo(({
  topOpp,
  topBasis,
  opportunitiesCount,
  viewMode,
  onViewModeChange,
  chartCount,
  onChartCountChange,
  chartTf,
  onChartTfChange,
  chartPage,
  onChartPageChange,
  mode,
  onModeChange,
  searchQuery,
  onSearchChange,
  buyExchange,
  onBuyExchangeChange,
  sellExchange,
  onSellExchangeChange,
  minSpreadStr,
  onMinSpreadChange,
  minVolumeStr,
  onMinVolumeChange,
  onlyVerifiedRatio,
  isVerifyingRatios = false,
  onToggleVerifiedRatio,
  onReset,
}) => {
  const { t: i18n } = useI18n();

  return (
    <div className="px-4 py-3 border-b border-divider bg-card space-y-3 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-bid/15 border border-bid/35 flex items-center justify-center text-bid">
            <ArrowLeftRight size={16} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white leading-tight">{i18n('arb.title')}</h1>
            <p className="text-[11px] text-muted">{i18n('arb.subtitle')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
          {topOpp && (
            <div className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider flex items-center gap-2">
              <span className="text-muted">{i18n('arb.topSpread')}</span>
              <span className="text-white font-semibold">{topOpp.base}</span>
              <span className="text-bid font-bold">+{topOpp.spreadPct.toFixed(2)}%</span>
              <span className="text-muted text-[10px]">
                ({EXCHANGE_LABELS[topOpp.buy.exchange]} → {EXCHANGE_LABELS[topOpp.sell.exchange]})
              </span>
            </div>
          )}
          {topBasis && (
            <div className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider flex items-center gap-2">
              <span className="text-muted">{i18n('arb.topSpotFut')}</span>
              <span className="text-white font-semibold">{topBasis.base}</span>
              <span className="text-accent font-bold">+{topBasis.spreadPct.toFixed(2)}%</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ViewModeToggle
          viewMode={viewMode}
          onChange={onViewModeChange}
          chartsLabel={i18n('arb.view.charts')}
          tableLabel={i18n('arb.view.table')}
        />

        {viewMode === 'charts' && (
          <ChartGridControls
            chartCount={chartCount}
            onChartCountChange={onChartCountChange}
            chartPage={chartPage}
            totalItems={opportunitiesCount}
            onPageChange={onChartPageChange}
            countLabel={i18n('arb.charts.count')}
            chartTf={chartTf}
            chartTfs={ARB_CHART_TFS}
            onChartTfChange={onChartTfChange}
          />
        )}

        <SegmentedControl
          options={[
            { id: 'ALL', label: i18n('arb.mode.all') },
            { id: 'SPOT_FUTURES', label: i18n('arb.mode.spotFutures') },
            { id: 'FUTURES_FUTURES', label: i18n('arb.mode.futuresFutures') },
          ]}
          value={mode}
          onChange={onModeChange}
        />

        <SearchFilterInput
          value={searchQuery}
          onChange={onSearchChange}
          placeholder={i18n('arb.searchPlaceholder')}
          widthClass="w-36"
        />

        <div className="flex items-center gap-1 text-[11px] text-muted">
          <span>{i18n('arb.buy')}</span>
          <select
            value={buyExchange}
            onChange={(e) => onBuyExchangeChange(e.target.value as ExchangeId | 'ALL')}
            className="h-8 bg-primary border border-divider rounded-lg px-2 text-xs text-main focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="ALL">{i18n('arb.any')}</option>
            {CRYPTO_EXCHANGES.map((ex) => (
              <option key={ex} value={ex}>
                {EXCHANGE_LABELS[ex]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 text-[11px] text-muted">
          <span>{i18n('arb.sell')}</span>
          <select
            value={sellExchange}
            onChange={(e) => onSellExchangeChange(e.target.value as ExchangeId | 'ALL')}
            className="h-8 bg-primary border border-divider rounded-lg px-2 text-xs text-main focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="ALL">{i18n('arb.any')}</option>
            {CRYPTO_EXCHANGES.map((ex) => (
              <option key={ex} value={ex}>
                {EXCHANGE_LABELS[ex]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 text-[11px] text-muted">
          <span>{i18n('arb.minSpread')}</span>
          <input
            type="number"
            step="any"
            value={minSpreadStr}
            onChange={(e) => onMinSpreadChange(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder="0.15"
            className={NUMERIC_INPUT_CLS}
          />
        </div>

        <div className="flex items-center gap-1 text-[11px] text-muted">
          <span>{i18n('arb.minVol')}</span>
          <input
            type="number"
            step="any"
            value={minVolumeStr}
            onChange={(e) => onMinVolumeChange(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder="50000"
            className={NUMERIC_INPUT_CLS}
          />
        </div>

        <button
          type="button"
          onClick={onToggleVerifiedRatio}
          className={`h-8 px-2.5 rounded-lg border text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer ${
            onlyVerifiedRatio
              ? 'bg-purple-500/20 border-purple-500/50 text-purple-200'
              : 'bg-surface hover:bg-panel border-divider text-muted hover:text-white'
          }`}
          title={i18n('arb.zeroBaselineTitle')}
        >
          {isVerifyingRatios && (
            <span className="h-2 w-2 rounded-full bg-purple-400 animate-pulse" />
          )}
          <span>{i18n('arb.zeroBaseline')}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="h-8 px-2.5 rounded-lg bg-surface hover:bg-panel border border-divider text-xs text-muted hover:text-white flex items-center gap-1 transition cursor-pointer"
        >
          <RotateCcw size={12} />
          <span>{i18n('arb.reset')}</span>
        </button>
      </div>
    </div>
  );
});

ArbitrageHeader.displayName = 'ArbitrageHeader';
