'use client';

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { BlacklistEntry, ExchangeId, MarketTicker, MarketType, Watchlist } from '@/types/index';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';
import {
  buildWatchlistedKeys,
  getChartGridConfig,
  type ChartCount,
  type DerivativesViewMode,
} from './DerivativesShared';
import { SpikeChartTile } from './SpikeChartTile';
import { SpikesHeader } from './SpikesHeader';
import { SpikesTable } from './SpikesTable';
import { SpikesTape } from './SpikesTape';
import {
  computeSpikesSummary,
  filterAndSortSpikes,
  type DirectionFilter,
  type SpikeLogEvent,
  type SpikeSortField,
  type SpikeTf,
} from './spikesUtils';

interface SpikesViewProps {
  tickers: MarketTicker[];
  isLoading?: boolean;
  watchlists: Watchlist[];
  blacklist?: BlacklistEntry[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const SpikesView: React.FC<SpikesViewProps> = React.memo(({
  tickers,
  isLoading = false,
  watchlists,
  blacklist = [],
  onSelectSymbol,
  onToggleWatchlist,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const [timeframe, setTimeframe] = useState<SpikeTf>('5m');
  const [direction, setDirection] = useState<DirectionFilter>('ALL');
  const [marketType, setMarketType] = useState<'ALL' | MarketType>('FUTURES');
  const [selectedExchange, setSelectedExchange] = useState<ExchangeId | 'ALL'>('BINANCE');
  const [minSpikeStr, setMinSpikeStr] = useState('0.5');
  const [minVolumeStr, setMinVolumeStr] = useState('2000000');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SpikeSortField>('absMove');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<DerivativesViewMode>('charts');
  const [chartCount, setChartCount] = useState<ChartCount>(6);
  const [chartPage, setChartPage] = useState(0);
  const [recentLog, setRecentLog] = useState<SpikeLogEvent[]>([]);
  const lastLoggedRef = useRef<Map<string, number>>(new Map());

  const deferredTickers = useDeferredValue(tickers);
  const watchlistedKeys = useMemo(() => buildWatchlistedKeys(watchlists), [watchlists]);

  const spikes = useMemo(
    () =>
      filterAndSortSpikes({
        tickers: deferredTickers,
        blacklist,
        timeframe,
        direction,
        marketType,
        selectedExchange,
        minSpikeStr,
        minVolumeStr,
        searchQuery,
        sortBy,
        sortOrder,
      }),
    [deferredTickers, blacklist, timeframe, direction, marketType, selectedExchange, minSpikeStr, minVolumeStr, searchQuery, sortBy, sortOrder],
  );

  useEffect(() => {
    if (spikes.length === 0) return;
    const now = Date.now();
    const additions: SpikeLogEvent[] = [];
    for (let i = 0; i < Math.min(spikes.length, 15); i++) {
      const s = spikes[i];
      const key = `${s.ticker.exchange}:${s.ticker.marketType}:${s.ticker.symbol}:${timeframe}`;
      const lastTs = lastLoggedRef.current.get(key) ?? 0;
      if (now - lastTs >= 30_000) {
        lastLoggedRef.current.set(key, now);
        additions.push({
          id: `${key}:${now}`,
          symbol: s.ticker.symbol,
          exchange: s.ticker.exchange,
          marketType: s.ticker.marketType,
          movePct: s.movePct,
          price: s.ticker.lastPrice,
          timeframe,
          detectedAt: now,
        });
      }
    }
    if (additions.length > 0) {
      setRecentLog((prev) => [...additions, ...prev].slice(0, 40));
    }
  }, [spikes, timeframe]);

  const { topPump, topDump } = useMemo(() => computeSpikesSummary(spikes), [spikes]);

  const gridCfg = getChartGridConfig(chartCount);
  const totalChartPages = Math.max(1, Math.ceil(spikes.length / chartCount));
  const safeChartPage = Math.min(chartPage, totalChartPages - 1);
  const visibleChartSpikes = useMemo(
    () => spikes.slice(safeChartPage * chartCount, (safeChartPage + 1) * chartCount),
    [spikes, safeChartPage, chartCount],
  );

  const handleSort = (field: SpikeSortField) => {
    if (sortBy === field) setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleReset = () => {
    setTimeframe('5m');
    setDirection('ALL');
    setMarketType('ALL');
    setSelectedExchange('ALL');
    setMinSpikeStr('0.5');
    setMinVolumeStr('50000');
    setSearchQuery('');
    setSortBy('absMove');
    setSortOrder('desc');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary">
      <SpikesHeader
        topPump={topPump}
        topDump={topDump}
        spikesCount={spikes.length}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        direction={direction}
        onDirectionChange={setDirection}
        marketType={marketType}
        onMarketTypeChange={setMarketType}
        selectedExchange={selectedExchange}
        onExchangeChange={setSelectedExchange}
        minSpikeStr={minSpikeStr}
        onMinSpikeChange={setMinSpikeStr}
        minVolumeStr={minVolumeStr}
        onMinVolumeChange={setMinVolumeStr}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        chartCount={chartCount}
        onChartCountChange={setChartCount}
        chartPage={chartPage}
        onChartPageChange={setChartPage}
        onReset={handleReset}
        onSelectSymbol={onSelectSymbol}
      />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <div className="flex-1 overflow-auto min-h-0 bg-card">
          {spikes.length === 0 ? (
            <div className="h-full flex items-center justify-center p-8">
              {isLoading && tickers.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 text-muted">
                  <div className="h-6 w-6 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin" />
                  <span className="text-[11px] font-mono uppercase tracking-widest">
                    {i18n('boundary.loadingData')}
                  </span>
                </div>
              ) : (
                <EmptyState message={i18n('spikes.empty', { min: minSpikeStr || '0', tf: timeframe })} />
              )}
            </div>
          ) : viewMode === 'charts' ? (
            <div className={`p-3 grid ${gridCfg.cols} gap-2.5`}>
              {visibleChartSpikes.map(({ ticker: t, movePct }) => {
                const key = `${t.exchange}:${t.marketType}:${t.symbol}`;
                return (
                  <SpikeChartTile
                    key={key}
                    ticker={t}
                    movePct={movePct}
                    timeframe={timeframe}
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
            <SpikesTable
              spikes={spikes}
              timeframe={timeframe}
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

        <SpikesTape
          recentLog={recentLog}
          blacklist={blacklist}
          minSpikeStr={minSpikeStr}
          timeframe={timeframe}
          onClear={() => setRecentLog([])}
          onSelectSymbol={onSelectSymbol}
        />
      </div>

      <div className="min-h-9 py-1.5 px-4 bg-surface border-t border-divider text-xs text-muted flex items-center justify-between shrink-0">
        <span>
          {i18n('spikes.footer.active')} <strong className="text-main font-mono">{spikes.length}</strong>{' '}
          {i18n('spikes.footer.window', { tf: timeframe })}
        </span>
        <span className="text-[11px] text-muted/80">{i18n('spikes.footer.hint')}</span>
      </div>
    </div>
  );
});

SpikesView.displayName = 'SpikesView';
