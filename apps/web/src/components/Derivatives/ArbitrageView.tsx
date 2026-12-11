'use client';

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { BlacklistEntry, ExchangeId, MarketTicker, MarketType, Timeframe } from '@/types/index';
import { fetchArbRatiosBatch, type ArbRatioVerification } from '@/lib/api-market';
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
  isLoading?: boolean;
  blacklist?: BlacklistEntry[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const ArbitrageView: React.FC<ArbitrageViewProps> = React.memo(({
  tickers,
  isLoading = false,
  blacklist = [],
  onSelectSymbol,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const [mode, setMode] = useState<ArbMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [minSpreadStr, setMinSpreadStr] = useState('0.1');
  const [minVolumeStr, setMinVolumeStr] = useState('25000');
  const [buyExchange, setBuyExchange] = useState<ExchangeId | 'ALL'>('ALL');
  const [sellExchange, setSellExchange] = useState<ExchangeId | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<ArbSortField>('spreadPct');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<DerivativesViewMode>('charts');
  const [chartCount, setChartCount] = useState<ChartCount>(6);
  const [chartTf, setChartTf] = useState<Timeframe>('5m');
  const [chartPage, setChartPage] = useState(0);
  const [onlyVerifiedRatio, setOnlyVerifiedRatio] = useState(true);
  const [ratioMap, setRatioMap] = useState<Record<string, ArbRatioVerification>>({});
  const [isVerifyingRatios, setIsVerifyingRatios] = useState(false);
  const requestedRatiosRef = useRef<Set<string>>(new Set());
  const rawOppsRef = useRef<ReturnType<typeof computeArbOpportunities>>([]);
  const mountedRef = useRef(true);
  const verifyingLoopRef = useRef(false);

  const deferredTickers = useDeferredValue(tickers);

  const rawOpportunities = useMemo(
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

  rawOppsRef.current = rawOpportunities;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Verify 15-day historical 0% baseline (~1.0 ratio) in light batches across top candidates.
  useEffect(() => {
    const MAX_VERIFY = 40;
    const BATCH_SIZE = 10;

    const hasPending = rawOpportunities
      .slice(0, MAX_VERIFY)
      .some((o) => !requestedRatiosRef.current.has(o.id));
    if (!hasPending || verifyingLoopRef.current) return;

    verifyingLoopRef.current = true;
    setIsVerifyingRatios(true);

    const drain = async () => {
      try {
        while (mountedRef.current) {
          const pending = rawOppsRef.current
            .slice(0, MAX_VERIFY)
            .filter((o) => !requestedRatiosRef.current.has(o.id));
          if (pending.length === 0) break;

          const batch = pending.slice(0, BATCH_SIZE);
          for (const opp of batch) {
            requestedRatiosRef.current.add(opp.id);
          }

          try {
            const results = await fetchArbRatiosBatch(
              batch.map((opp) => ({
                id: opp.id,
                buySymbol: opp.buy.symbol,
                buyExchange: opp.buy.exchange,
                buyMarketType: opp.buy.marketType,
                sellSymbol: opp.sell.symbol,
                sellExchange: opp.sell.exchange,
                sellMarketType: opp.sell.marketType,
              })),
              15,
            );
            if (!mountedRef.current) break;
            if (Object.keys(results).length > 0) {
              setRatioMap((prev) => ({ ...prev, ...results }));
            }
          } catch {
            for (const opp of batch) {
              requestedRatiosRef.current.delete(opp.id);
            }
            break;
          }
        }
      } finally {
        verifyingLoopRef.current = false;
        if (mountedRef.current) {
          setIsVerifyingRatios(false);
        }
      }
    };

    void drain();
  }, [rawOpportunities]);

  const opportunities = useMemo(() => {
    if (!onlyVerifiedRatio) return rawOpportunities;
    return rawOpportunities.filter((o) => ratioMap[o.id]?.isPeggedToOne === true);
  }, [rawOpportunities, onlyVerifiedRatio, ratioMap]);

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
    setMinSpreadStr('0.1');
    setMinVolumeStr('25000');
    setBuyExchange('ALL');
    setSellExchange('ALL');
    setOnlyVerifiedRatio(true);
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
        onlyVerifiedRatio={onlyVerifiedRatio}
        isVerifyingRatios={isVerifyingRatios}
        onToggleVerifiedRatio={() => setOnlyVerifiedRatio((v) => !v)}
        onReset={handleReset}
      />

      <div className="flex-1 overflow-auto min-h-0 bg-card">
        {opportunities.length === 0 ? (
          <div className="h-full flex items-center justify-center p-8">
            {(isLoading && tickers.length === 0) || (onlyVerifiedRatio && isVerifyingRatios && rawOpportunities.length > 0) ? (
              <div className="flex flex-col items-center justify-center gap-3 text-muted">
                <div className="h-6 w-6 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin" />
                <span className="text-[11px] font-mono uppercase tracking-widest">
                  {onlyVerifiedRatio && isVerifyingRatios && rawOpportunities.length > 0
                    ? i18n('arb.verifyingBaseline')
                    : i18n('boundary.loadingData')}
                </span>
              </div>
            ) : (
              <EmptyState message={i18n('arb.empty')} />
            )}
          </div>
        ) : viewMode === 'charts' ? (
          <div className={`p-3 grid ${gridCfg.cols} gap-2.5`}>
            {visibleChartOpps.map((opp) => (
              <ArbChartTile
                key={opp.id}
                opp={opp}
                ratioInfo={ratioMap[opp.id]}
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
            ratioMap={ratioMap}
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
