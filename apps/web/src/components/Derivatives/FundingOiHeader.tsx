'use client';

import React from 'react';
import { Percent, RotateCcw } from 'lucide-react';
import type { ExchangeId, MarketType, Timeframe } from '@/types/index';
import { EXCHANGE_LABELS, TIMEFRAMES } from '@/lib/constants';
import { formatSignedPercent } from '@/lib/format';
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
import type { FundingSummary, PresetMode } from './fundingOiUtils';

const CHART_TFS: Timeframe[] = ['1m', '5m', '15m', '1h', '4h'];

interface FundingOiHeaderProps {
  summary: FundingSummary;
  rowsCount: number;
  viewMode: DerivativesViewMode;
  onViewModeChange: (mode: DerivativesViewMode) => void;
  chartCount: ChartCount;
  onChartCountChange: (count: ChartCount) => void;
  chartTf: Timeframe;
  onChartTfChange: (tf: Timeframe) => void;
  chartPage: number;
  onChartPageChange: (page: number) => void;
  presetMode: PresetMode;
  onPresetChange: (mode: PresetMode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedExchange: ExchangeId | 'ALL';
  onExchangeChange: (ex: ExchangeId | 'ALL') => void;
  fundingMin: string;
  onFundingMinChange: (v: string) => void;
  fundingMax: string;
  onFundingMaxChange: (v: string) => void;
  oiTimeframe: Timeframe;
  onOiTimeframeChange: (tf: Timeframe) => void;
  oiChangeMin: string;
  onOiChangeMinChange: (v: string) => void;
  oiChangeMax: string;
  onOiChangeMaxChange: (v: string) => void;
  hasCustomFilter: boolean;
  onReset: () => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
}

export const FundingOiHeader: React.FC<FundingOiHeaderProps> = React.memo(({
  summary,
  rowsCount,
  viewMode,
  onViewModeChange,
  chartCount,
  onChartCountChange,
  chartTf,
  onChartTfChange,
  chartPage,
  onChartPageChange,
  presetMode,
  onPresetChange,
  searchQuery,
  onSearchChange,
  selectedExchange,
  onExchangeChange,
  fundingMin,
  onFundingMinChange,
  fundingMax,
  onFundingMaxChange,
  oiTimeframe,
  onOiTimeframeChange,
  oiChangeMin,
  onOiChangeMinChange,
  oiChangeMax,
  onOiChangeMaxChange,
  hasCustomFilter,
  onReset,
  onSelectSymbol,
}) => {
  const { t: i18n, locale } = useI18n();

  return (
    <div className="px-4 py-3 border-b border-divider bg-card space-y-3 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/35 flex items-center justify-center text-accent">
            <Percent size={16} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white leading-tight">{i18n('funding.title')}</h1>
            <p className="text-[11px] text-muted">
              {i18n('funding.subtitle', {
                count: summary.totalCount.toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US'),
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
          {summary.topPos && summary.topPos.fundingRate !== undefined && (
            <button
              type="button"
              onClick={() => onSelectSymbol(summary.topPos!.symbol, summary.topPos!.exchange, summary.topPos!.marketType)}
              className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider hover:border-bid/50 transition cursor-pointer flex items-center gap-2"
            >
              <span className="text-muted">{i18n('funding.maxPosFr')}</span>
              <span className="text-white font-semibold">{summary.topPos.baseAsset || summary.topPos.symbol}</span>
              <span className="text-bid font-bold">+{(summary.topPos.fundingRate * 100).toFixed(4)}%</span>
            </button>
          )}
          {summary.topNeg && summary.topNeg.fundingRate !== undefined && (
            <button
              type="button"
              onClick={() => onSelectSymbol(summary.topNeg!.symbol, summary.topNeg!.exchange, summary.topNeg!.marketType)}
              className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider hover:border-ask/50 transition cursor-pointer flex items-center gap-2"
            >
              <span className="text-muted">{i18n('funding.maxNegFr')}</span>
              <span className="text-white font-semibold">{summary.topNeg.baseAsset || summary.topNeg.symbol}</span>
              <span className="text-ask font-bold">{(summary.topNeg.fundingRate * 100).toFixed(4)}%</span>
            </button>
          )}
          {summary.topOiSurge && (
            <button
              type="button"
              onClick={() =>
                onSelectSymbol(
                  summary.topOiSurge!.ticker.symbol,
                  summary.topOiSurge!.ticker.exchange,
                  summary.topOiSurge!.ticker.marketType,
                )
              }
              className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider hover:border-accent/50 transition cursor-pointer flex items-center gap-2"
            >
              <span className="text-muted">{i18n('funding.topOi', { tf: oiTimeframe })}</span>
              <span className="text-white font-semibold">
                {summary.topOiSurge.ticker.baseAsset || summary.topOiSurge.ticker.symbol}
              </span>
              <span className="text-accent font-bold">{formatSignedPercent(summary.topOiSurge.oiChg)}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ViewModeToggle
          viewMode={viewMode}
          onChange={onViewModeChange}
          chartsLabel={i18n('funding.view.charts')}
          tableLabel={i18n('funding.view.table')}
        />

        {viewMode === 'charts' && (
          <ChartGridControls
            chartCount={chartCount}
            onChartCountChange={onChartCountChange}
            chartPage={chartPage}
            totalItems={rowsCount}
            onPageChange={onChartPageChange}
            countLabel={i18n('funding.charts.count')}
            chartTf={chartTf}
            chartTfs={CHART_TFS}
            onChartTfChange={onChartTfChange}
          />
        )}

        <SegmentedControl
          options={[
            { id: 'ALL', label: i18n('funding.preset.all') },
            { id: 'HIGH_POS_FR', label: i18n('funding.preset.highPosFr') },
            { id: 'HIGH_NEG_FR', label: i18n('funding.preset.highNegFr') },
            { id: 'OI_SURGE', label: i18n('funding.preset.oiSurge') },
          ]}
          value={presetMode}
          onChange={onPresetChange}
        />

        <SearchFilterInput
          value={searchQuery}
          onChange={onSearchChange}
          placeholder={i18n('funding.searchPlaceholder')}
        />

        <select
          value={selectedExchange}
          onChange={(e) => onExchangeChange(e.target.value as ExchangeId | 'ALL')}
          aria-label={i18n('funding.filterByExchange')}
          className="h-8 bg-primary border border-divider rounded-lg px-2.5 text-xs text-main font-medium focus:border-accent focus:outline-none cursor-pointer"
        >
          <option value="ALL">{i18n('funding.allExchanges')}</option>
          {CRYPTO_EXCHANGES.map((ex) => (
            <option key={ex} value={ex}>
              {EXCHANGE_LABELS[ex]}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 text-[11px] text-muted">
          <span>{i18n('funding.frLabel')}</span>
          <input
            type="number"
            step="any"
            value={fundingMin}
            onChange={(e) => onFundingMinChange(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder={i18n('funding.min')}
            className={NUMERIC_INPUT_CLS}
          />
          <input
            type="number"
            step="any"
            value={fundingMax}
            onChange={(e) => onFundingMaxChange(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder={i18n('funding.max')}
            className={NUMERIC_INPUT_CLS}
          />
        </div>

        <div className="flex items-center gap-1 text-[11px] text-muted">
          <span>{i18n('funding.oiChgLabel')}</span>
          <select
            value={oiTimeframe}
            onChange={(e) => onOiTimeframeChange(e.target.value as Timeframe)}
            aria-label={i18n('funding.oiTimeframeAria')}
            className="h-8 bg-primary border border-divider rounded-lg px-2 text-xs font-mono text-accent font-semibold focus:border-accent focus:outline-none cursor-pointer"
          >
            {TIMEFRAMES.map((tf) => (
              <option key={tf} value={tf}>
                {tf}
              </option>
            ))}
          </select>
          <input
            type="number"
            step="any"
            value={oiChangeMin}
            onChange={(e) => onOiChangeMinChange(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder={i18n('funding.minPct')}
            className={NUMERIC_INPUT_CLS}
          />
          <input
            type="number"
            step="any"
            value={oiChangeMax}
            onChange={(e) => onOiChangeMaxChange(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder={i18n('funding.maxPct')}
            className={NUMERIC_INPUT_CLS}
          />
        </div>

        {hasCustomFilter && (
          <button
            type="button"
            onClick={onReset}
            className="h-8 px-2.5 rounded-lg bg-surface hover:bg-panel border border-divider text-xs text-muted hover:text-white flex items-center gap-1 transition cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>{i18n('funding.reset')}</span>
          </button>
        )}
      </div>
    </div>
  );
});

FundingOiHeader.displayName = 'FundingOiHeader';
