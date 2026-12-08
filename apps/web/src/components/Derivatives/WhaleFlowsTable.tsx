'use client';

import React from 'react';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import type { WhaleExchangeFlow } from '@/lib/api-market';
import { formatAmount, formatVolume } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';
import { BlacklistButton } from './DerivativesShared';

interface WhaleFlowsTableProps {
  flows: WhaleExchangeFlow[];
  loading: boolean;
  emptyNote?: string;
  onOpenAsset: (flow: WhaleExchangeFlow) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

function shortAddr(addr: string): string {
  return addr && addr.length > 10 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr || '—';
}

export const WhaleFlowsTable: React.FC<WhaleFlowsTableProps> = React.memo(({
  flows,
  loading,
  emptyNote,
  onOpenAsset,
  onBlacklistSymbol,
}) => {
  const { t: i18n, locale } = useI18n();

  if (loading && flows.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-xs text-muted">
        <RefreshCw size={15} className="animate-spin mr-2 text-accent" />
        {i18n('flows.scanning')}
      </div>
    );
  }

  if (flows.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <EmptyState message={emptyNote || i18n('flows.empty')} />
      </div>
    );
  }

  return (
    <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
      <thead className="sticky top-0 z-10 bg-surface border-b border-divider text-[11px] uppercase tracking-wider text-muted font-sans">
        <tr>
          <th className="py-2.5 pl-4 pr-2">{i18n('flows.col.time')}</th>
          <th className="py-2.5 px-2">{i18n('flows.col.asset')}</th>
          <th className="py-2.5 px-2">{i18n('flows.col.flow')}</th>
          <th className="py-2.5 px-2 text-right">{i18n('flows.col.amount')}</th>
          <th className="py-2.5 px-2 text-right">{i18n('flows.col.valueUsd')}</th>
          <th className="py-2.5 px-2">{i18n('flows.col.route')}</th>
          <th className="py-2.5 pl-2 pr-4 text-right">{i18n('flows.col.tx')}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-divider/60">
        {flows.map((flow) => {
          const timeStr = new Date(flow.timestamp).toLocaleTimeString(locale === 'ru' ? 'ru-RU' : undefined, {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          const isSellPressure = flow.direction === 'INFLOW' && !flow.isStablecoin;
          const isDryPowder = flow.direction === 'INFLOW' && flow.isStablecoin;
          const isAccumulation = flow.direction === 'OUTFLOW';

          return (
            <tr key={flow.id} className="hover:bg-surface/70 transition-colors">
              <td className="py-2.5 pl-4 pr-2 text-muted whitespace-nowrap">{timeStr}</td>
              <td className="py-2.5 px-2">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenAsset(flow)}
                    disabled={flow.isStablecoin}
                    className={`font-bold ${
                      flow.isStablecoin
                        ? 'text-white cursor-default'
                        : 'text-white hover:text-accent cursor-pointer'
                    }`}
                  >
                    {flow.asset}
                  </button>
                  {onBlacklistSymbol && (
                    <BlacklistButton symbol={flow.asset} onBlacklist={onBlacklistSymbol} padded />
                  )}
                </div>
              </td>
              <td className="py-2.5 px-2">
                {isSellPressure ? (
                  <Badge tone="red" bordered size="sm">
                    <span className="inline-flex items-center gap-1">
                      <ArrowDownToLine size={10} />
                      {i18n('flows.badge.sellPressure')}
                    </span>
                  </Badge>
                ) : isDryPowder ? (
                  <Badge tone="cyan" bordered size="sm">
                    <span className="inline-flex items-center gap-1">
                      <ArrowDownToLine size={10} />
                      {i18n('flows.badge.dryPowder')}
                    </span>
                  </Badge>
                ) : isAccumulation ? (
                  <Badge tone="green" bordered size="sm">
                    <span className="inline-flex items-center gap-1">
                      <ArrowUpFromLine size={10} />
                      {i18n('flows.badge.accumulation')}
                    </span>
                  </Badge>
                ) : (
                  <Badge tone="neutral" bordered size="sm">
                    <span className="inline-flex items-center gap-1">
                      <ArrowLeftRight size={10} />
                      {i18n('flows.badge.cexTransfer')}
                    </span>
                  </Badge>
                )}
              </td>
              <td className="py-2.5 px-2 text-right text-main">
                {formatAmount(flow.amount, flow.amount >= 1000 ? 0 : 2)} {flow.asset}
              </td>
              <td
                className={`py-2.5 px-2 text-right font-bold ${
                  flow.amountUsd >= 1_000_000
                    ? 'text-amber-300'
                    : isSellPressure
                      ? 'text-ask'
                      : 'text-bid'
                }`}
              >
                ${formatVolume(flow.amountUsd)}
              </td>
              <td className="py-2.5 px-2">
                <div className="inline-flex items-center gap-1.5 text-[11px]">
                  <Badge tone={flow.venueType === 'DEX' ? 'purple' : 'sky'} size="sm">
                    {flow.venueType}
                  </Badge>
                  <span className={flow.fromLabel ? 'text-accent font-semibold' : 'text-muted'}>
                    {flow.fromLabel || shortAddr(flow.fromAddress)}
                  </span>
                  <span className="text-muted">→</span>
                  <span className={flow.toLabel ? 'text-white font-semibold' : 'text-muted'}>
                    {flow.toLabel || shortAddr(flow.toAddress)}
                  </span>
                </div>
              </td>
              <td className="py-2.5 pl-2 pr-4 text-right">
                <a
                  href={flow.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted hover:text-accent transition"
                  title={flow.txHash}
                >
                  <span>{shortAddr(flow.txHash)}</span>
                  <ExternalLink size={11} />
                </a>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
});

WhaleFlowsTable.displayName = 'WhaleFlowsTable';
