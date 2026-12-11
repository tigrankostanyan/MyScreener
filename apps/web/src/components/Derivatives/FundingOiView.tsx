'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import type { BlacklistEntry, ExchangeId, MarketTicker, MarketType, Timeframe, Watchlist } from '@/types/index';
import { isSymbolBlacklisted } from '@/lib/blacklist';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';
import {
  buildWatchlistedKeys,
  getChartGridConfig,
  type ChartCount,
  type DerivativesViewMode,
} from './DerivativesShared';
import { FundingChartTile } from './FundingChartTile';
import { FundingOiHeader } from './FundingOiHeader';
import { FundingOiTable } from './FundingOiTable';
import {
  computeFundingSummary,
  filterAndSortFundingTickers,
  type FundingSortField,
  type PresetMode,
} from './fundingOiUtils';

interface FundingOiViewProps {
  tickers: MarketTicker[];
  isLoading?: boolean;
  watchlists: Watchlist[];
  blacklist?: BlacklistEntry[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const FundingOiView: React.FC<FundingOiViewProps> = React.memo(({
  tickers,
  isLoading = false,
  watchlists,
  blacklist = [],
  onSelectSymbol,
  onToggleWatchlist,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExchange, setSelectedExchange] = useState<ExchangeId | 'ALL'>('BINANCE');
  const [oiTimeframe, setOiTimeframe] = useState<Timeframe>('1h');
  const [presetMode, setPresetMode] = useState<PresetMode>('ALL');
  const [fundingMin, setFundingMin] = useState('');
  const [fundingMax, setFundingMax] = useState('');
  const [oiChangeMin, setOiChangeMin] = useState('');
  const [oiChangeMax, setOiChangeMax] = useState('');
  const [sortBy, setSortBy] = useState<FundingSortField>('fundingRate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<DerivativesViewMode>('charts');
  const [chartCount, setChartCount] = useState<ChartCount>(6);
  const [chartTf, setChartTf] = useState<Timeframe>('15m');
  const [chartPage, setChartPage] = useState(0);

  const deferredTickers = useDeferredValue(tickers);
  const watchlistedKeys = useMemo(() => buildWatchlistedKeys(watchlists), [watchlists]);

  const futuresTickers = useMemo(
    () =>
      deferredTickers.filter(
        (t) =>
          t.marketType === 'FUTURES' &&
          (t.volumeUsd ?? 0) >= 1_000_000 &&
          (t.fundingRate !== undefined || t.openInterest !== undefined) &&
          !isSymbolBlacklisted(t, blacklist),
      ),
    [deferredTickers, blacklist],
  );

  const summary = useMemo(
    () => computeFundingSummary(futuresTickers, oiTimeframe),
    [futuresTickers, oiTimeframe],
  );

  const rows = useMemo(
    () =>
      filterAndSortFundingTickers({
        futuresTickers,
        searchQuery,
        selectedExchange,
        oiTimeframe,
        presetMode,
        fundingMin,
        fundingMax,
        oiChangeMin,
        oiChangeMax,
        sortBy,
        sortOrder,
      }),
    [
      futuresTickers,
      searchQuery,
      selectedExchange,
      oiTimeframe,
      presetMode,
      fundingMin,
      fundingMax,
      oiChangeMin,
      oiChangeMax,
      sortBy,
      sortOrder,
    ],
  );

  const handleSort = (field: FundingSortField) => {
    if (sortBy === field) {
      setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handlePreset = (mode: PresetMode) => {
    setPresetMode(mode);
    if (mode === 'HIGH_POS_FR') {
      setSortBy('fundingRate');
      setSortOrder('desc');
    } else if (mode === 'HIGH_NEG_FR') {
      setSortBy('fundingRate');
      setSortOrder('asc');
    } else if (mode === 'OI_SURGE') {
      setSortBy('oiChange');
      setSortOrder('desc');
    }
  };

  const handleReset = () => {
    setSearchQuery('');
    setSelectedExchange('ALL');
    setPresetMode('ALL');
    setFundingMin('');
    setFundingMax('');
    setOiChangeMin('');
    setOiChangeMax('');
    setOiTimeframe('1h');
    setSortBy('fundingRate');
    setSortOrder('desc');
  };

  const hasCustomFilter =
    searchQuery !== '' ||
    selectedExchange !== 'ALL' ||
    presetMode !== 'ALL' ||
    fundingMin !== '' ||
    fundingMax !== '' ||
    oiChangeMin !== '' ||
    oiChangeMax !== '';

  const gridCfg = getChartGridConfig(chartCount);
  const totalPages = Math.max(1, Math.ceil(rows.length / chartCount));
  const safePage = Math.min(chartPage, totalPages - 1);
  const visibleChartRows = rows.slice(safePage * chartCount, (safePage + 1) * chartCount);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary">
      <FundingOiHeader
        summary={summary}
        rowsCount={rows.length}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        chartCount={chartCount}
        onChartCountChange={setChartCount}
        chartTf={chartTf}
        onChartTfChange={setChartTf}
        chartPage={chartPage}
        onChartPageChange={setChartPage}
        presetMode={presetMode}
        onPresetChange={handlePreset}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedExchange={selectedExchange}
        onExchangeChange={setSelectedExchange}
        fundingMin={fundingMin}
        onFundingMinChange={setFundingMin}
        fundingMax={fundingMax}
        onFundingMaxChange={setFundingMax}
        oiTimeframe={oiTimeframe}
        onOiTimeframeChange={setOiTimeframe}
        oiChangeMin={oiChangeMin}
        onOiChangeMinChange={setOiChangeMin}
        oiChangeMax={oiChangeMax}
        onOiChangeMaxChange={setOiChangeMax}
        hasCustomFilter={hasCustomFilter}
        onReset={handleReset}
        onSelectSymbol={onSelectSymbol}
      />

      <div className="flex-1 overflow-auto min-h-0 bg-card">
        {rows.length === 0 ? (
          <div className="h-full flex items-center justify-center p-8">
            {isLoading && tickers.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 text-muted">
                <div className="h-6 w-6 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin" />
                <span className="text-[11px] font-mono uppercase tracking-widest">
                  {i18n('boundary.loadingData')}
                </span>
              </div>
            ) : (
              <EmptyState message={i18n('funding.empty')} />
            )}
          </div>
        ) : viewMode === 'charts' ? (
          <div className={`p-3 grid ${gridCfg.cols} gap-2.5`}>
            {visibleChartRows.map((t) => {
              const key = `${t.exchange}:${t.marketType}:${t.symbol}`;
              return (
                <FundingChartTile
                  key={key}
                  ticker={t}
                  chartTf={chartTf}
                  oiTimeframe={oiTimeframe}
                  chartHeight={gridCfg.chartHeight}
                  isWatchlisted={watchlistedKeys.has(key)}
                  onSelectSymbol={onSelectSymbol}
                  onToggleWatchlist={onToggleWatchlist}
                  onBlacklistSymbol={onBlacklistSymbol}
                />
              );
            })}
          </div>
        ) : (
          <FundingOiTable
            rows={rows}
            oiTimeframe={oiTimeframe}
            watchlistedKeys={watchlistedKeys}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            onSelectSymbol={onSelectSymbol}
            onToggleWatchlist={onToggleWatchlist}
            onBlacklistSymbol={onBlacklistSymbol}
          />
        )}
      </div>

      <div className="min-h-9 py-1.5 px-4 bg-surface border-t border-divider text-xs text-muted flex items-center justify-between shrink-0">
        <span>
          {i18n('funding.footer.showing')} <strong className="text-main font-mono">{rows.length}</strong>{' '}
          {i18n('funding.footer.of')} <strong className="text-main font-mono">{summary.totalCount}</strong>{' '}
          {i18n('funding.footer.contracts')}
        </span>
        <span className="text-[11px] text-muted/80">{i18n('funding.footer.hint')}</span>
      </div>
    </div>
  );
});

FundingOiView.displayName = 'FundingOiView';
