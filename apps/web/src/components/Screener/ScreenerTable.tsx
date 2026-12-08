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
import {
  getRowSignalColor,
  type VisibleColumns,
  type WallSummary,
} from './screenerTableUtils';

export type { WallSummary };

interface ScreenerTableProps {
  tickers: MarketTicker[];
  filters: ScreenerFilters;
  watchlistedKeys: Set<string>;
  wallsBySymbol: Map<string, WallSummary>;
  latestTriggerBySymbol: Map<string, AlertTrigger>;
  onSort: (field: keyof MarketTicker) => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol: (symbol: string) => void;
  onHoverCoinEnter?: (ticker: MarketTicker, index: number) => void;
  onHoverCoinLeave?: (key: string) => void;
  scrollContainerRef?: React.MutableRefObject<HTMLDivElement | null>;
}

export const ScreenerTable: React.FC<ScreenerTableProps> = React.memo(({
  tickers,
  filters,
  watchlistedKeys,
  wallsBySymbol,
  latestTriggerBySymbol,
  onSort,
  onSelectSymbol,
  onToggleWatchlist,
  onBlacklistSymbol,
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
    if (!filters.freezeOnHover || !isHovered) {
      frozenOrderRef.current = null;
      return tickers;
    }
    if (!frozenOrderRef.current) {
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
    return ordered;
  }, [tickers, filters.freezeOnHover, isHovered]);

  const rowVirtualizer = useVirtualizer({
    count: displayedTickers.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 60,
    overscan: 8,
  });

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
      className="flex-1 overflow-auto"
      ref={setContainerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <table className="w-full text-left border-collapse text-xs select-none relative">
        <ScreenerTableHead
          visibleColumns={visibleColumns}
          activeSortField={filters.sortBy || 'volumeUsd'}
          isSortAsc={filters.sortOrder === 'asc'}
          changeTf={changeTf}
          volumeTf={volumeTf}
          oiTf={oiTf}
          onSort={onSort}
        />
        <tbody className="divide-y divide-white/[0.045] font-mono text-[13px]">
          {displayedTickers.length === 0 ? (
            <tr>
              <td colSpan={11}>
                <EmptyState message={t('screener.empty')} />
              </td>
            </tr>
          ) : (
            <>
              {paddingTop > 0 && (
                <tr>
                  <td colSpan={11} style={{ height: `${paddingTop}px`, padding: 0, border: 0 }} />
                </tr>
              )}
              {virtualItems.map((virtualRow) => {
                const ticker = displayedTickers[virtualRow.index];
                const rowKey = `${ticker.exchange}:${ticker.marketType}:${ticker.symbol}`;
                const wallData = wallsBySymbol.get(rowKey);

                return (
                  <ScreenerTableRow
                    key={rowKey}
                    rowKey={rowKey}
                    rowIndex={virtualRow.index}
                    ticker={ticker}
                    changeTf={changeTf}
                    volumeTf={volumeTf}
                    oiTf={oiTf}
                    isWatchlisted={watchlistedKeys.has(rowKey)}
                    wallData={wallData}
                    signalColor={getRowSignalColor(wallData, latestTriggerBySymbol.get(rowKey))}
                    highlightRows={highlightRows}
                    ignoreTickerMs={ignoreTickerMs}
                    visibleColumns={visibleColumns}
                    onSelectSymbol={onSelectSymbol}
                    onToggleWatchlist={onToggleWatchlist}
                    onBlacklistSymbol={onBlacklistSymbol}
                    onHoverCoinEnter={onHoverCoinEnter}
                    onHoverCoinLeave={onHoverCoinLeave}
                  />
                );
              })}
              {paddingBottom > 0 && (
                <tr>
                  <td colSpan={11} style={{ height: `${paddingBottom}px`, padding: 0, border: 0 }} />
                </tr>
              )}
            </>
          )}
        </tbody>
      </table>
    </div>
  );
});

ScreenerTable.displayName = 'ScreenerTable';
