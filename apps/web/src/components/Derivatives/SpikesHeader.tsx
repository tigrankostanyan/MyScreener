'use client';

import React from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import type { ExchangeId, MarketType } from '@/types/index';
import { EXCHANGE_LABELS } from '@/lib/constants';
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
import { SPIKE_TIMEFRAMES, type DirectionFilter, type SpikeRow, type SpikeTf } from './spikesUtils';

interface SpikesHeaderProps {
  topPump: SpikeRow | null;
  topDump: SpikeRow | null;
  spikesCount: number;
  timeframe: SpikeTf;
  onTimeframeChange: (tf: SpikeTf) => void;
  direction: DirectionFilter;
  onDirectionChange: (dir: DirectionFilter) => void;
  marketType: 'ALL' | MarketType;
  onMarketTypeChange: (mt: 'ALL' | MarketType) => void;
  selectedExchange: ExchangeId | 'ALL';
  onExchangeChange: (ex: ExchangeId | 'ALL') => void;
  minSpikeStr: string;
  onMinSpikeChange: (v: string) => void;
  minVolumeStr: string;
  onMinVolumeChange: (v: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: DerivativesViewMode;
  onViewModeChange: (mode: DerivativesViewMode) => void;
  chartCount: ChartCount;
  onChartCountChange: (count: ChartCount) => void;
  chartPage: number;
  onChartPageChange: (page: number) => void;
  onReset: () => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
}

export const SpikesHeader: React.FC<SpikesHeaderProps> = React.memo(({
  topPump,
  topDump,
  spikesCount,
  timeframe,
  onTimeframeChange,
  direction,
  onDirectionChange,
  marketType,
  onMarketTypeChange,
  selectedExchange,
  onExchangeChange,
  minSpikeStr,
  onMinSpikeChange,
  minVolumeStr,
  onMinVolumeChange,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  chartCount,
  onChartCountChange,
  chartPage,
  onChartPageChange,
  onReset,
  onSelectSymbol,
}) => {
  const { t: i18n } = useI18n();

  return (
    <div className="px-4 py-3 border-b border-divider bg-card space-y-3 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-400">
            <Zap size={16} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white leading-tight">{i18n('spikes.title')}</h1>
            <p className="text-[11px] text-muted">{i18n('spikes.subtitle', { tf: timeframe })}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
          {topPump && (
            <button
              type="button"
              onClick={() => onSelectSymbol(topPump.ticker.symbol, topPump.ticker.exchange, topPump.ticker.marketType)}
              className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider hover:border-bid/50 transition cursor-pointer flex items-center gap-2"
            >
              <span className="text-muted">{i18n('spikes.topPump', { tf: timeframe })}</span>
              <span className="text-white font-semibold">{topPump.ticker.baseAsset || topPump.ticker.symbol}</span>
              <span className="text-bid font-bold">{formatSignedPercent(topPump.movePct)}</span>
            </button>
          )}
          {topDump && (
            <button
              type="button"
              onClick={() => onSelectSymbol(topDump.ticker.symbol, topDump.ticker.exchange, topDump.ticker.marketType)}
              className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider hover:border-ask/50 transition cursor-pointer flex items-center gap-2"
            >
              <span className="text-muted">{i18n('spikes.topDump', { tf: timeframe })}</span>
              <span className="text-white font-semibold">{topDump.ticker.baseAsset || topDump.ticker.symbol}</span>
              <span className="text-ask font-bold">{formatSignedPercent(topDump.movePct)}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ViewModeToggle
          viewMode={viewMode}
          onChange={onViewModeChange}
          chartsLabel={i18n('spikes.view.charts')}
          tableLabel={i18n('spikes.view.table')}
        />

        {viewMode === 'charts' && (
          <ChartGridControls
            chartCount={chartCount}
            onChartCountChange={onChartCountChange}
            chartPage={chartPage}
            totalItems={spikesCount}
            onPageChange={onChartPageChange}
            countLabel={i18n('spikes.charts.count')}
          />
        )}

        <SegmentedControl
          options={SPIKE_TIMEFRAMES.map((tf) => ({ id: tf, label: tf }))}
          value={timeframe}
          onChange={onTimeframeChange}
          variant="accent"
          mono
        />

        <SegmentedControl
          options={[
            { id: 'ALL', label: i18n('spikes.dir.all') },
            { id: 'PUMP', label: i18n('spikes.dir.pump') },
            { id: 'DUMP', label: i18n('spikes.dir.dump') },
          ]}
          value={direction}
          onChange={onDirectionChange}
        />

        <SegmentedControl
          options={[
            { id: 'ALL', label: i18n('spikes.mt.all') },
            { id: 'FUTURES', label: i18n('spikes.mt.futures') },
            { id: 'SPOT', label: i18n('spikes.mt.spot') },
          ]}
          value={marketType}
          onChange={onMarketTypeChange}
        />

        <SearchFilterInput
          value={searchQuery}
          onChange={onSearchChange}
          placeholder={i18n('spikes.searchPlaceholder')}
          widthClass="w-36"
        />

        <select
          value={selectedExchange}
          onChange={(e) => onExchangeChange(e.target.value as ExchangeId | 'ALL')}
          className="h-8 bg-primary border border-divider rounded-lg px-2 text-xs text-main focus:border-accent focus:outline-none cursor-pointer"
        >
          <option value="ALL">{i18n('spikes.allExchanges')}</option>
          {CRYPTO_EXCHANGES.map((ex) => (
            <option key={ex} value={ex}>
              {EXCHANGE_LABELS[ex]}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 text-[11px] text-muted">
          <span>{i18n('spikes.minSpike')}</span>
          <input
            type="number"
            step="any"
            value={minSpikeStr}
            onChange={(e) => onMinSpikeChange(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder="1.5"
            className={NUMERIC_INPUT_CLS}
          />
        </div>

        <div className="flex items-center gap-1 text-[11px] text-muted">
          <span>{i18n('spikes.minVol')}</span>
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
          onClick={onReset}
          className="h-8 px-2.5 rounded-lg bg-surface hover:bg-panel border border-divider text-xs text-muted hover:text-white flex items-center gap-1 transition cursor-pointer"
        >
          <RotateCcw size={12} />
          <span>{i18n('spikes.reset')}</span>
        </button>
      </div>
    </div>
  );
});

SpikesHeader.displayName = 'SpikesHeader';
