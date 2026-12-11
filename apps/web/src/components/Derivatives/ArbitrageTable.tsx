'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ExchangeId, MarketType } from '@/types/index';
import type { ArbRatioVerification } from '@/lib/api-market';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { formatPrice, formatVolume } from '@/lib/format';
import { MiniSparkline } from '@/components/Screener/MiniSparkline';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';
import { BlacklistButton, SortableHeader } from './DerivativesShared';
import type { ArbOpportunity, ArbSortField } from './arbitrageUtils';

interface ArbitrageTableProps {
  opportunities: ArbOpportunity[];
  ratioMap?: Record<string, ArbRatioVerification>;
  sortBy: ArbSortField;
  sortOrder: 'asc' | 'desc';
  onSort: (field: ArbSortField) => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const ArbitrageTable: React.FC<ArbitrageTableProps> = React.memo(({
  opportunities,
  ratioMap = {},
  sortBy,
  sortOrder,
  onSort,
  onSelectSymbol,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (e: React.MouseEvent, id: string, base: string) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(base).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1200);
  };

  return (
    <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
      <thead className="sticky top-0 z-10 bg-surface border-b border-divider text-[11px] uppercase tracking-wider text-muted font-sans">
        <tr>
          <th className="py-2.5 pl-4 pr-2">{i18n('arb.col.coin')}</th>
          <th className="py-2.5 px-2 text-center">{i18n('arb.col.chart')}</th>
          <th className="py-2.5 px-2">{i18n('arb.col.buy')}</th>
          <th className="py-2.5 px-2">{i18n('arb.col.sell')}</th>
          <SortableHeader
            label={i18n('arb.col.spread')}
            field="spreadPct"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('arb.col.estNet')}
            field="netPct"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('arb.col.frDiff')}
            field="fundingDiff"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <SortableHeader
            label={i18n('arb.col.minVol24h')}
            field="minVolumeUsd"
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
            className="py-2.5 pl-2 pr-4 text-right"
          />
        </tr>
      </thead>
      <tbody className="divide-y divide-divider/60">
        {opportunities.map((opp) => (
          <tr key={opp.id} className="hover:bg-surface/70 transition-colors">
            <td className="py-2.5 pl-4 pr-2">
              <div className="inline-flex items-center gap-1.5">
                <span className="font-bold text-white">{opp.base}</span>
                <button
                  type="button"
                  onClick={(e) => handleCopy(e, opp.id, opp.base)}
                  className={`p-0.5 rounded cursor-pointer transition ${
                    copiedId === opp.id ? 'text-bid' : 'text-muted hover:text-white hover:bg-white/[0.06]'
                  }`}
                  title={
                    copiedId === opp.id
                      ? i18n('arb.copied', { symbol: opp.base })
                      : i18n('arb.copy', { symbol: opp.base })
                  }
                  aria-label={i18n('arb.copy', { symbol: opp.base })}
                >
                  {copiedId === opp.id ? <Check size={11} /> : <Copy size={11} />}
                </button>
                {onBlacklistSymbol && (
                  <BlacklistButton symbol={opp.base} onBlacklist={onBlacklistSymbol} padded />
                )}
                <a
                  href={opp.tradingViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="px-1.5 py-0.5 rounded bg-accent/15 hover:bg-accent/25 border border-accent/35 text-accent font-bold text-[10px] transition cursor-pointer"
                  title={`TradingView Ratio (${opp.sell.exchange}/${opp.buy.exchange}): ${opp.liveRatio.toFixed(4)}`}
                >
                  TV
                </a>
                {ratioMap[opp.id] && ratioMap[opp.id].medianRatio !== null && (
                  <span
                    className={`px-1 py-0.5 rounded text-[10px] font-semibold ${
                      ratioMap[opp.id].isPeggedToOne
                        ? 'bg-bid/15 text-bid'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                    title={`15d median Sell/Buy ratio: ${ratioMap[opp.id].medianRatio!.toFixed(4)} · Live: ${opp.liveRatio.toFixed(4)}`}
                  >
                    {ratioMap[opp.id].isPeggedToOne ? '0%→' : '≠0% '}
                    {ratioMap[opp.id].medianRatio!.toFixed(2)}→{opp.liveRatio.toFixed(2)}
                  </span>
                )}
                {ratioMap[opp.id]?.isPeggedToOne &&
                  ratioMap[opp.id].minAbsSpreadPct !== null &&
                  ratioMap[opp.id].minAbsSpreadPct !== undefined &&
                  ratioMap[opp.id].minAbsSpreadPct! <= 1.0 &&
                  opp.spreadPct >= 1.5 && (
                    <span
                      className="px-1 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 font-bold text-[10px]"
                      title={i18n('arb.spikeFromZeroTitle')}
                    >
                      ⚡ {i18n('arb.spikeFromZero')}
                    </span>
                  )}
              </div>
            </td>
            <td className="py-1.5 px-2">
              <div className="flex justify-center">
                <MiniSparkline ticker={opp.buy} width={84} height={24} isPositive={opp.buy.percentageChange >= 0} />
              </div>
            </td>
            <td className="py-2.5 px-2">
              <button
                type="button"
                onClick={() => onSelectSymbol(opp.buy.symbol, opp.buy.exchange, opp.buy.marketType)}
                className="inline-flex items-center gap-1.5 hover:text-accent cursor-pointer transition"
                title={i18n('arb.openVenue', {
                  symbol: opp.buy.symbol,
                  exchange: EXCHANGE_LABELS[opp.buy.exchange],
                })}
              >
                <Badge tone={opp.buy.marketType === 'FUTURES' ? 'purple' : 'sky'} size="sm">
                  {EXCHANGE_LABELS[opp.buy.exchange]}{' '}
                  {opp.buy.marketType === 'FUTURES' ? i18n('arb.badge.futures') : i18n('arb.badge.spot')}
                </Badge>
                <span className="text-bid font-semibold">${formatPrice(opp.buyUnitPrice)}</span>
              </button>
            </td>
            <td className="py-2.5 px-2">
              <button
                type="button"
                onClick={() => onSelectSymbol(opp.sell.symbol, opp.sell.exchange, opp.sell.marketType)}
                className="inline-flex items-center gap-1.5 hover:text-accent cursor-pointer transition"
                title={i18n('arb.openVenue', {
                  symbol: opp.sell.symbol,
                  exchange: EXCHANGE_LABELS[opp.sell.exchange],
                })}
              >
                <Badge tone={opp.sell.marketType === 'FUTURES' ? 'purple' : 'sky'} size="sm">
                  {EXCHANGE_LABELS[opp.sell.exchange]}{' '}
                  {opp.sell.marketType === 'FUTURES' ? i18n('arb.badge.futures') : i18n('arb.badge.spot')}
                </Badge>
                <span className="text-ask font-semibold">${formatPrice(opp.sellUnitPrice)}</span>
              </button>
            </td>
            <td className="py-2.5 px-2 text-right font-bold text-bid">+{opp.spreadPct.toFixed(2)}%</td>
            <td
              className={`py-2.5 px-2 text-right font-semibold ${
                opp.netPct > 0 ? 'text-accent' : 'text-muted'
              }`}
            >
              {opp.netPct >= 0 ? '+' : ''}
              {opp.netPct.toFixed(2)}%
            </td>
            <td className="py-2.5 px-2 text-right">
              {opp.fundingDiff !== undefined ? (
                <span className={opp.fundingDiff >= 0 ? 'text-bid' : 'text-ask'}>
                  {opp.fundingDiff >= 0 ? '+' : ''}
                  {opp.fundingDiff.toFixed(4)}%
                </span>
              ) : (
                <span className="text-muted">—</span>
              )}
            </td>
            <td className="py-2.5 pl-2 pr-4 text-right text-main">${formatVolume(opp.minVolumeUsd)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
});

ArbitrageTable.displayName = 'ArbitrageTable';
