'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import type { BlacklistEntry, ExchangeId, MarketTicker, MarketType, Timeframe } from '@/types/index';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';
import {
  getChartGridConfig,
  type ChartCount,
  type DerivativesViewMode,
} from './DerivativesShared';
import { ArbChartTile } from './ArbChartTile';
import { ArbitrageHeader } from './ArbitrageHeader';
import { ArbitrageTable } from './ArbitrageTable';
import {
  computeArbOpportunities,
  computeArbSummary,
  parseNormalizedAssetAndMultiplier,
  type ArbMode,
  type ArbSortField,
} from './arbitrageUtils';

export { parseNormalizedAssetAndMultiplier };

interface ArbitrageViewProps {
  tickers: MarketTicker[];
  blacklist?: BlacklistEntry[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const ArbitrageView: React.FC<ArbitrageViewProps> = React.memo(({
  tickers,
  blacklist = [],
  onSelectSymbol,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const [mode, setMode] = useState<ArbMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [minSpreadStr, setMinSpreadStr] = useState('0.15');
  const [minVolumeStr, setMinVolumeStr] = useState('50000');
  const [buyExchange, setBuyExchange] = useState<ExchangeId | 'ALL'>('ALL');
  const [sellExchange, setSellExchange] = useState<ExchangeId | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<ArbSortField>('spreadPct');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<DerivativesViewMode>('charts');
  const [chartCount, setChartCount] = useState<ChartCount>(6);
  const [chartTf, setChartTf] = useState<Timeframe>('5m');
  const [chartPage, setChartPage] = useState(0);

  const deferredTickers = useDeferredValue(tickers);

  const opportunities = useMemo(
    () =>
      computeArbOpportunities({
        tickers: deferredTickers,
        blacklist,
        mode,
        searchQuery,
        minSpreadStr,
        minVolumeStr,
        buyExchange,
        sellExchange,
        sortBy,
        sortOrder,
      }),
    [deferredTickers, blacklist, mode, searchQuery, minSpreadStr, minVolumeStr, buyExchange, sellExchange, sortBy, sortOrder],
  );

  const { topOpp, topBasis } = useMemo(() => computeArbSummary(opportunities), [opportunities]);

  const handleSort = (field: ArbSortField) => {
    if (sortBy === field) setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleReset = () => {
    setMode('ALL');
    setSearchQuery('');
    setMinSpreadStr('0.15');
    setMinVolumeStr('50000');
    setBuyExchange('ALL');
    setSellExchange('ALL');
    setSortBy('spreadPct');
    setSortOrder('desc');
  };

  const gridCfg = getChartGridConfig(chartCount);
  const totalPages = Math.max(1, Math.ceil(opportunities.length / chartCount));
  const safePage = Math.min(chartPage, totalPages - 1);
  const visibleChartOpps = opportunities.slice(safePage * chartCount, (safePage + 1) * chartCount);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary">
      <ArbitrageHeader
        topOpp={topOpp}
        topBasis={topBasis}
        opportunitiesCount={opportunities.length}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        chartCount={chartCount}
        onChartCountChange={setChartCount}
        chartTf={chartTf}
        onChartTfChange={setChartTf}
        chartPage={chartPage}
        onChartPageChange={setChartPage}
        mode={mode}
        onModeChange={setMode}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        buyExchange={buyExchange}
        onBuyExchangeChange={setBuyExchange}
        sellExchange={sellExchange}
        onSellExchangeChange={setSellExchange}
        minSpreadStr={minSpreadStr}
        onMinSpreadChange={setMinSpreadStr}
        minVolumeStr={minVolumeStr}
        onMinVolumeChange={setMinVolumeStr}
        onReset={handleReset}
      />

      <div className="flex-1 overflow-auto min-h-0 bg-card">
        {opportunities.length === 0 ? (
          <div className="h-full flex items-center justify-center p-8">
            <EmptyState message={i18n('arb.empty')} />
          </div>
        ) : viewMode === 'charts' ? (
          <div className={`p-3 grid ${gridCfg.cols} gap-2.5`}>
            {visibleChartOpps.map((opp) => (
              <ArbChartTile
                key={opp.id}
                opp={opp}
                chartTf={chartTf}
                chartHeight={gridCfg.chartHeight}
                onSelectSymbol={onSelectSymbol}
                onBlacklistSymbol={onBlacklistSymbol}
              />
            ))}
          </div>
        ) : (
          <ArbitrageTable
            opportunities={opportunities}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            onSelectSymbol={onSelectSymbol}
            onBlacklistSymbol={onBlacklistSymbol}
          />
        )}
      </div>

      <div className="min-h-9 py-1.5 px-4 bg-surface border-t border-divider text-xs text-muted flex items-center justify-between shrink-0">
        <span>
          {i18n('arb.footer.found')} <strong className="text-main font-mono">{opportunities.length}</strong>{' '}
          {i18n('arb.footer.opportunities')}
        </span>
        <span className="text-[11px] text-muted/80">{i18n('arb.footer.hint')}</span>
      </div>
    </div>
  );
});

ArbitrageView.displayName = 'ArbitrageView';
