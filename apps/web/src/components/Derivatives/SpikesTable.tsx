'use client';

import React from 'react';
import type { ExchangeId, MarketType } from '@/types/index';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { formatAmount, formatPrice, formatSignedPercent, formatVolume } from '@/lib/format';
import { MiniSparkline } from '@/components/Screener/MiniSparkline';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';
import { BlacklistButton, SortableHeader, WatchlistStarButton } from './DerivativesShared';
import type { SpikeRow, SpikeSortField, SpikeTf } from './spikesUtils';

interface SpikesTableProps {
  spikes: SpikeRow[];
  timeframe: SpikeTf;
  watchlistedKeys: Set<string>;
  sortBy: SpikeSortField;
  sortOrder: 'asc' | 'desc';
  onSort: (field: SpikeSortField) => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const SpikesTable: React.FC<SpikesTableProps> = React.memo(({
  spikes,
  timeframe,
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
          <th className="py-2.5 px-2">{i18n('spikes.col.instrument')}</th>
          <th className="py-2.5 px-2 text-center">{i18n('spikes.col.chart')}</th>
          <th className="py-2.5 px-2 text-right">{i18n('spikes.col.price')}</th>
          <SortableHeader
            label={i18n('spikes.col.spike', { tf: timeframe })}
            field="absMove"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <th className="py-2.5 px-2 text-right">{i18n('spikes.col.change24h')}</th>
          <SortableHeader
            label={i18n('spikes.col.spread')}
            field="spreadPercent"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('spikes.col.vola24h')}
            field="volatility24h"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('spikes.col.volume24h')}
            field="volumeUsd"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
            className="py-2.5 pl-2 pr-4 text-right"
          />
        </tr>
      </thead>
      <tbody className="divide-y divide-divider/60">
        {spikes.map(({ ticker: t, movePct }) => {
          const key = `${t.exchange}:${t.marketType}:${t.symbol}`;
          const isWl = watchlistedKeys.has(key);
          const isPump = movePct >= 0;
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
                  <Badge tone={t.marketType === 'FUTURES' ? 'purple' : 'sky'} size="sm">
                    {EXCHANGE_LABELS[t.exchange]} {t.marketType === 'FUTURES' ? 'PERP' : 'SPOT'}
                  </Badge>
                </div>
              </td>
              <td className="py-1.5 px-2">
                <div className="flex justify-center">
                  <MiniSparkline ticker={t} width={84} height={24} isPositive={isPump} />
                </div>
              </td>
              <td className="py-2.5 px-2 text-right text-white">${formatPrice(t.lastPrice)}</td>
              <td className="py-2.5 px-2 text-right">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded font-bold ${
                    isPump ? 'bg-bid/15 text-bid' : 'bg-ask/15 text-ask'
                  }`}
                >
                  {formatSignedPercent(movePct)}
                </span>
              </td>
              <td className={`py-2.5 px-2 text-right ${t.percentageChange >= 0 ? 'text-bid/90' : 'text-ask/90'}`}>
                {formatSignedPercent(t.percentageChange)}
              </td>
              <td className="py-2.5 px-2 text-right text-main">
                {t.spreadPercent !== undefined ? `${formatAmount(t.spreadPercent, 2)}%` : '—'}
              </td>
              <td className="py-2.5 px-2 text-right text-main">
                {t.volatility24h !== undefined ? `${t.volatility24h.toFixed(1)}%` : '—'}
              </td>
              <td className="py-2.5 pl-2 pr-4 text-right text-main">${formatVolume(t.volumeUsd)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
});

SpikesTable.displayName = 'SpikesTable';
