'use client';

import React from 'react';
import { RefreshCw, XCircle, Inbox } from 'lucide-react';
import type { TradingOrder } from '@/types/index';
import type { OrderStatus } from '@/types/index';
import { formatUsd, formatAmount, formatTime } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { Badge, BadgeTone } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';

interface OrdersTableProps {
  orders: TradingOrder[];
  isSubmitting: boolean;
  onCancel: (id: string) => Promise<boolean>;
  onRefresh: () => Promise<void>;
  onRefreshOrder?: (id: string) => Promise<boolean>;
}

const STATUS_TONES: Record<OrderStatus, BadgeTone> = {
  NEW: 'yellow',
  PARTIALLY_FILLED: 'sky',
  FILLED: 'green',
  CANCELLED: 'neutral',
  REJECTED: 'red',
};

const CANCELLABLE: OrderStatus[] = ['NEW', 'PARTIALLY_FILLED'];

export const OrdersTable: React.FC<OrdersTableProps> = ({
  orders,
  isSubmitting,
  onCancel,
  onRefresh,
  onRefreshOrder,
}) => {
  const { t } = useI18n();

  return (
    <Card variant="panel" className="overflow-hidden">
      <SectionHeader
        variant="panel"
        icon={<Inbox size={15} className="text-[#24C4E8]" />}
        title={t('trading.orders.title')}
        actions={
          <button
            onClick={() => onRefresh()}
            disabled={isSubmitting}
            className="flex items-center space-x-1.5 text-[11px] text-muted hover:text-main transition disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw size={12} />
            <span>{t('trading.orders.refresh')}</span>
          </button>
        }
      />

      {orders.length === 0 ? (
        <EmptyState
          icon={<Inbox size={28} />}
          title={t('trading.orders.emptyTitle')}
          message={t('trading.orders.emptyMessage')}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-muted border-b border-divider">
                <th className="px-3 py-2 font-bold">{t('trading.orders.colTime')}</th>
                <th className="px-3 py-2 font-bold">{t('trading.orders.colSymbol')}</th>
                <th className="px-3 py-2 font-bold">{t('trading.orders.colSide')}</th>
                <th className="px-3 py-2 font-bold">{t('trading.orders.colType')}</th>
                <th className="px-3 py-2 font-bold text-right">{t('trading.orders.colQty')}</th>
                <th className="px-3 py-2 font-bold text-right">{t('trading.orders.colPrice')}</th>
                <th className="px-3 py-2 font-bold text-right">{t('trading.orders.colFilled')}</th>
                <th className="px-3 py-2 font-bold">{t('trading.orders.colStatus')}</th>
                <th className="px-3 py-2 font-bold text-right">{t('trading.orders.colAction')}</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-divider/50 hover:bg-surface/60 transition">
                  <td className="px-3 py-2 text-[11px] text-muted whitespace-nowrap">{formatTime(order.createdAt)}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-main font-bold">{order.symbol}</span>
                      <span className="text-[10px] text-muted">{order.exchange}</span>
                      <Badge tone={order.mode === 'LIVE' ? 'red' : 'blue'}>{t(`trading.mode.${order.mode}` as const)}</Badge>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={order.side === 'BUY' ? 'green' : 'red'}>{t(`trading.side.${order.side}` as const)}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[11px] text-muted">{t(`trading.type.${order.type}` as const)}</td>
                  <td className="px-3 py-2 text-right text-main">{formatAmount(order.quantity, 8)}</td>
                  <td className="px-3 py-2 text-right text-main">
                    {order.price != null ? formatUsd(order.price) : t('trading.orders.mkt')}
                  </td>
                  <td className="px-3 py-2 text-right text-muted">
                    {formatAmount(order.filledQuantity, 8)}
                    {order.avgFillPrice != null && (
                      <span className="block text-[10px]">@ {formatUsd(order.avgFillPrice)}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={STATUS_TONES[order.status]} bordered>
                      {t(`trading.orders.status.${order.status}` as const)}
                    </Badge>
                    {order.error && <div className="text-[10px] text-ask mt-0.5 max-w-[160px] truncate">{order.error}</div>}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {CANCELLABLE.includes(order.status) ? (
                      <div className="inline-flex items-center space-x-2">
                        {onRefreshOrder && (
                          <button
                            onClick={() => onRefreshOrder(order.id)}
                            disabled={isSubmitting}
                            className="inline-flex items-center text-[11px] text-muted hover:text-main transition disabled:opacity-40 cursor-pointer"
                            title={t('trading.orders.refreshFromExchange')}
                          >
                            <RefreshCw size={12} />
                          </button>
                        )}
                        <button
                          onClick={() => onCancel(order.id)}
                          disabled={isSubmitting}
                          className="inline-flex items-center space-x-1 text-[11px] text-ask hover:text-white transition disabled:opacity-40 cursor-pointer"
                          title={t('trading.orders.cancelOrderTitle')}
                        >
                          <XCircle size={13} />
                          <span>{t('trading.orders.cancel')}</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};
