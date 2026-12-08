import React from 'react';
import type { OrderSide, OrderType } from '@/types/index';
import { formatUsd, formatAmount } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n';

interface OrderConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  exchange?: string;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  price: number;
  notional?: number;
}

export const OrderConfirmModal: React.FC<OrderConfirmModalProps> = ({
  open,
  onClose,
  onConfirm,
  isSubmitting,
  exchange,
  symbol,
  side,
  type,
  quantity,
  price,
  notional,
}) => {
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('trading.ticket.confirmTitle')}
      description={t('trading.ticket.confirmDesc')}
      footer={
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-divider text-muted hover:text-main transition cursor-pointer"
          >
            {t('trading.ticket.cancel')}
          </button>
          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            className="px-3 py-1.5 rounded-lg bg-ask hover:brightness-110 text-white font-bold transition disabled:opacity-40 cursor-pointer"
          >
            {isSubmitting ? t('trading.ticket.placing') : t('trading.ticket.confirmAction')}
          </button>
        </div>
      }
    >
      <div className="space-y-1.5 text-[11px] font-mono">
        <Row label={t('trading.ticket.rowExchange')} value={exchange || '—'} />
        <Row label={t('trading.ticket.rowSymbol')} value={symbol} />
        <Row label={t('trading.ticket.rowSide')} value={t(`trading.side.${side}` as const)} />
        <Row label={t('trading.ticket.rowType')} value={t(`trading.type.${type}` as const)} />
        <Row label={t('trading.ticket.rowQuantity')} value={formatAmount(quantity, 8)} />
        <Row label={t('trading.ticket.rowPrice')} value={type === 'LIMIT' ? formatUsd(price) : t('trading.ticket.priceMarket')} />
        <Row label={t('trading.ticket.estNotional')} value={notional !== undefined ? formatUsd(notional) : '--'} />
      </div>
    </Modal>
  );
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span className="text-main">{value}</span>
    </div>
  );
}
