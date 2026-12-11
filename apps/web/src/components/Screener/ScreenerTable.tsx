'use client';

import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type {
  MarketTicker,
  ScreenerFilters,
  AlertTrigger,
  ExchangeId,
  MarketType,
} from '@/types/index';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';
import { ScreenerTableRow } from './ScreenerTableRow';
import { ScreenerTableHead } from './ScreenerTableHead';
import type { OtherVenueBadge } from './useScreenerLookups';
import { normalizeBaseAsset } from './venueFilter';
import {
  getRowSignalColor,
  type VisibleColumns,
  type WallSummary,
} from './screenerTableUtils';

export type { WallSummary };

interface ScreenerTableProps {
  tickers: MarketTicker[];
  isLoading?: boolean;
  filters: ScreenerFilters;
  watchlistedKeys: Set<string>;
  wallsBySymbol: Map<string, WallSummary>;
  latestTriggerBySymbol: Map<string, AlertTrigger>;
  venuesByBase?: Map<string, OtherVenueBadge[]>;
  onSort: (field: keyof MarketTicker) => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol: (symbol: string) => void;
  onOpenWhales?: (symbol: string) => void;
  onHoverCoinEnter?: (ticker: MarketTicker, index: number) => void;
  onHoverCoinLeave?: (key: string) => void;
  scrollContainerRef?: React.MutableRefObject<HTMLDivElement | null>;
}

export const ScreenerTable: React.FC<ScreenerTableProps> = React.memo(({
  tickers,
  isLoading = false,
  filters,
  watchlistedKeys,
  wallsBySymbol,
  latestTriggerBySymbol,
  venuesByBase,
  onSort,
  onSelectSymbol,
  onToggleWatchlist,
  onBlacklistSymbol,
  onOpenWhales,
  onHoverCoinEnter,
  onHoverCoinLeave,
  scrollContainerRef,
}) => {
  const { t } = useI18n();
  const parentRef = useRef<HTMLDivElement>(null);

  const setContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      parentRef.current = node;
      if (scrollContainerRef) scrollContainerRef.current = node;
    },
    [scrollContainerRef],
  );

  const [isHovered, setIsHovered] = useState(false);
  const frozenOrderRef = useRef<string[] | null>(null);

  const displayedTickers = useMemo(() => {
    if (!filters.freezeOnHover || !isHovered || tickers.length === 0) {
      frozenOrderRef.current = null;
      return tickers;
    }
    if (!frozenOrderRef.current || frozenOrderRef.current.length === 0) {
      frozenOrderRef.current = tickers.map((tk) => `${tk.exchange}:${tk.marketType}:${tk.symbol}`);
      return tickers;
    }
    const byKey = new Map<string, MarketTicker>();
    for (let i = 0; i < tickers.length; i++) {
      const tk = tickers[i];
      byKey.set(`${tk.exchange}:${tk.marketType}:${tk.symbol}`, tk);
    }
    const ordered: MarketTicker[] = [];
    for (let i = 0; i < frozenOrderRef.current.length; i++) {
      const tk = byKey.get(frozenOrderRef.current[i]);
      if (tk) ordered.push(tk);
    }
    if (ordered.length === 0) {
      frozenOrderRef.current = tickers.map((tk) => `${tk.exchange}:${tk.marketType}:${tk.symbol}`);
      return tickers;
    }
    return ordered;
  }, [tickers, filters.freezeOnHover, isHovered]);

  const compactMode = Boolean(filters.compactMode);

  const rowVirtualizer = useVirtualizer({
    count: displayedTickers.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => (compactMode ? 34 : 60),
    overscan: 10,
  });

  useEffect(() => {
    rowVirtualizer.measure();
  }, [compactMode, rowVirtualizer]);

  const prevStarredCount = useRef(watchlistedKeys.size);
  useEffect(() => {
    if (watchlistedKeys.size > prevStarredCount.current) {
      rowVirtualizer.scrollToOffset(0);
    }
    prevStarredCount.current = watchlistedKeys.size;
  }, [watchlistedKeys, rowVirtualizer]);

  const virtualItems = rowVirtualizer.getVirtualItems();
  const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
  const paddingBottom =
    virtualItems.length > 0
      ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end
      : 0;

  const changeTf = filters.changeTimeframe || filters.timeframe || '5m';
  const volumeTf = filters.volumeTimeframe || changeTf;
  const oiTf = filters.oiChangeTimeframe || '1h';
  const visibleColumns: VisibleColumns = filters.visibleColumns ?? {};
  const highlightRows = filters.highlightRows ?? true;
  const ignoreTickerMs = (filters.ignoreTickerEnabled ?? true) ? (filters.ignoreTickerSec ?? 10) * 1000 : 0;

  return (
    <div
      className="flex-1 overflow-auto flex flex-col relative"
      ref={setContainerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {filters.freezeOnHover && isHovered && displayedTickers.length > 0 && (
        <div className="pointer-events-none fixed bottom-2.5 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0D1422]/90 border border-accent/40 text-[10px] font-mono font-semibold uppercase tracking-wider text-accent shadow-lg backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          <span>ORDER FROZEN</span>
        </div>
      )}
      <table className="w-full text-left border-collapse text-xs select-none relative">
        <ScreenerTableHead
          visibleColumns={visibleColumns}
          activeSortField={filters.sortBy || 'volumeUsd'}
          isSortAsc={filters.sortOrder === 'asc'}
          changeTf={changeTf}
          volumeTf={volumeTf}
          oiTf={oiTf}
          compactMode={compactMode}
          onSort={onSort}
        />
        {displayedTickers.length > 0 && (
          <tbody className="divide-y divide-white/[0.045] font-mono text-[13px]">
            {paddingTop > 0 && (
              <tr>
                <td colSpan={14} style={{ height: `${paddingTop}px`, padding: 0, border: 0 }} />
              </tr>
            )}
            {virtualItems.map((virtualRow) => {
              const ticker = displayedTickers[virtualRow.index];
              const rowKey = `${ticker.exchange}:${ticker.marketType}:${ticker.symbol}`;
              const wallData = wallsBySymbol.get(rowKey);
              const allVenues = venuesByBase?.get(normalizeBaseAsset(ticker));

              return (
                <ScreenerTableRow
                  key={rowKey}
                  rowKey={rowKey}
                  rowIndex={virtualRow.index}
                  ticker={ticker}
                  changeTf={changeTf}
                  volumeTf={volumeTf}
                  oiTf={oiTf}
                  compactMode={compactMode}
                  allVenues={allVenues}
                  isWatchlisted={watchlistedKeys.has(rowKey)}
                  wallData={wallData}
                  signalColor={getRowSignalColor(wallData, latestTriggerBySymbol.get(rowKey))}
                  highlightRows={highlightRows}
                  ignoreTickerMs={ignoreTickerMs}
                  visibleColumns={visibleColumns}
                  onSelectSymbol={onSelectSymbol}
                  onToggleWatchlist={onToggleWatchlist}
                  onBlacklistSymbol={onBlacklistSymbol}
                  onOpenWhales={onOpenWhales}
                  onHoverCoinEnter={onHoverCoinEnter}
                  onHoverCoinLeave={onHoverCoinLeave}
                />
              );
            })}
            {paddingBottom > 0 && (
              <tr>
                <td colSpan={14} style={{ height: `${paddingBottom}px`, padding: 0, border: 0 }} />
              </tr>
            )}
          </tbody>
        )}
      </table>
      {displayedTickers.length === 0 && (
        <div className="flex-1 flex items-center justify-center p-8">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 text-muted">
              <div className="h-6 w-6 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin" />
              <span className="text-[11px] font-mono uppercase tracking-widest">
                {t('boundary.loadingData')}
              </span>
            </div>
          ) : (
            <EmptyState message={t('screener.empty')} className="py-0" />
          )}
        </div>
      )}
    </div>
  );
});

ScreenerTable.displayName = 'ScreenerTable';
