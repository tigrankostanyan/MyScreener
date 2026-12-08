'use client';

import React from 'react';
import type { ExchangeId, MarketTicker, MarketType, Timeframe } from '@/types/index';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { formatPrice, formatSignedPercent, formatVolume } from '@/lib/format';
import { MiniSparkline } from '@/components/Screener/MiniSparkline';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';
import { BlacklistButton, SortableHeader, WatchlistStarButton } from './DerivativesShared';
import type { FundingSortField } from './fundingOiUtils';

interface FundingOiTableProps {
  rows: MarketTicker[];
  oiTimeframe: Timeframe;
  watchlistedKeys: Set<string>;
  sortBy: FundingSortField;
  sortOrder: 'asc' | 'desc';
  onSort: (field: FundingSortField) => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const FundingOiTable: React.FC<FundingOiTableProps> = React.memo(({
  rows,
  oiTimeframe,
  watchlistedKeys,
  sortBy,
  sortOrder,
  onSort,
  onSelectSymbol,
  onToggleWatchlist,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();

  return (
    <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
      <thead className="sticky top-0 z-10 bg-surface border-b border-divider text-[11px] uppercase tracking-wider text-muted font-sans">
        <tr>
          <th className="py-2.5 pl-4 pr-2 w-8" />
          <th className="py-2.5 px-2">{i18n('funding.col.instrument')}</th>
          <th className="py-2.5 px-2 text-center">{i18n('funding.col.chart')}</th>
          <SortableHeader
            label={i18n('funding.col.price')}
            field="lastPrice"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('funding.col.change24h')}
            field="percentageChange"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('funding.col.fundingRate')}
            field="fundingRate"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('funding.col.openInterest')}
            field="openInterest"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('funding.col.oiChange', { tf: oiTimeframe })}
            field="oiChange"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('funding.col.volume24h')}
            field="volumeUsd"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
            className="py-2.5 pl-2 pr-4 text-right"
          />
        </tr>
      </thead>
      <tbody className="divide-y divide-divider/60">
        {rows.map((t) => {
          const key = `${t.exchange}:${t.marketType}:${t.symbol}`;
          const isWl = watchlistedKeys.has(key);
          const frPct = t.fundingRate !== undefined ? t.fundingRate * 100 : undefined;
          const oiChg = t.oiChangesByTimeframe?.[oiTimeframe];
          return (
            <tr
              key={key}
              onClick={() => onSelectSymbol(t.symbol, t.exchange, t.marketType)}
              className="hover:bg-surface/70 transition-colors cursor-pointer"
            >
              <td className="py-2.5 pl-4 pr-2">
                <div className="inline-flex items-center gap-1.5">
                  <WatchlistStarButton
                    isWatchlisted={isWl}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWatchlist(t.symbol, t.exchange, t.marketType);
                    }}
                  />
                  {onBlacklistSymbol && (
                    <BlacklistButton symbol={t.baseAsset || t.symbol} onBlacklist={onBlacklistSymbol} size={12} />
                  )}
                </div>
              </td>
              <td className="py-2.5 px-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{t.symbol}</span>
                  <Badge tone="purple" size="sm">
                    {EXCHANGE_LABELS[t.exchange]}
                  </Badge>
                </div>
              </td>
              <td className="py-1.5 px-2">
                <div className="flex justify-center">
                  <MiniSparkline ticker={t} width={84} height={24} isPositive={t.percentageChange >= 0} />
                </div>
              </td>
              <td className="py-2.5 px-2 text-right text-white">${formatPrice(t.lastPrice)}</td>
              <td
                className={`py-2.5 px-2 text-right font-semibold ${
                  t.percentageChange >= 0 ? 'text-bid' : 'text-ask'
                }`}
              >
                {formatSignedPercent(t.percentageChange)}
              </td>
              <td className="py-2.5 px-2 text-right font-bold">
                {frPct !== undefined ? (
                  <span className={frPct > 0 ? 'text-bid' : frPct < 0 ? 'text-ask' : 'text-muted'}>
                    {frPct > 0 ? '+' : ''}
                    {frPct.toFixed(4)}%
                  </span>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className="py-2.5 px-2 text-right text-main">
                {t.openInterest !== undefined && t.openInterest > 0 ? `$${formatVolume(t.openInterest)}` : '—'}
              </td>
              <td className="py-2.5 px-2 text-right font-semibold">
                {oiChg !== undefined ? (
                  <span className={oiChg > 0 ? 'text-bid' : oiChg < 0 ? 'text-ask' : 'text-muted'}>
                    {formatSignedPercent(oiChg)}
                  </span>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className="py-2.5 pl-2 pr-4 text-right text-main">${formatVolume(t.volumeUsd)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
});

FundingOiTable.displayName = 'FundingOiTable';
