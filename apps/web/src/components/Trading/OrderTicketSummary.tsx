import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { ExchangeAccount, OrderSide } from '@/types/index';
import { formatUsd, formatAmount } from '@/lib/format';
import { useI18n } from '@/i18n';
import type { TradingRiskInfo } from './OrderTicket';

interface OrderTicketSummaryProps {
  activeAccount?: ExchangeAccount;
  normalizedSymbol: string;
  side: OrderSide;
  quantity: string;
  parsedQty: number;
  effectivePrice?: number;
  notional?: number;
  risk?: TradingRiskInfo | null;
  exceedsOrderLimit: boolean;
  canSubmit: boolean;
  isSubmitting: boolean;
}

export const OrderTicketSummary: React.FC<OrderTicketSummaryProps> = ({
  activeAccount,
  normalizedSymbol,
  side,
  quantity,
  parsedQty,
  effectivePrice,
  notional,
  risk,
  exceedsOrderLimit,
  canSubmit,
  isSubmitting,
}) => {
  const { t } = useI18n();

  return (
    <>
      <div className="flex items-center justify-between pt-1 border-t border-divider text-[11px]">
        <span className="text-muted">{t('trading.ticket.estNotional')}</span>
        <span className={`font-mono ${exceedsOrderLimit ? 'text-ask' : 'text-main'}`}>
          {notional !== undefined ? formatUsd(notional) : '--'}
        </span>
      </div>

      {risk && (
        <div className="flex items-center justify-between text-[10px] text-muted font-mono">
          <span>{t('trading.ticket.maxOrder', { limit: formatUsd(risk.maxOrderNotionalUsd) })}</span>
          <span>
            {t('trading.ticket.todayUsage', {
              used: formatUsd(risk.dailyNotionalUsd),
              limit: formatUsd(risk.maxDailyNotionalUsd),
            })}
          </span>
        </div>
      )}

      {exceedsOrderLimit && risk && (
        <div className="text-[11px] text-ask">
          {t('trading.ticket.exceedsLimit', { limit: formatUsd(risk.maxOrderNotionalUsd) })}
        </div>
      )}

      {activeAccount?.mode === 'LIVE' && (
        <div className="flex items-start space-x-2 p-2 rounded-lg bg-ask/15 border border-[#F6465D]/30 text-[11px] text-ask">
          <ShieldAlert size={13} className="shrink-0 mt-0.5" />
          <span>{t('trading.ticket.liveWarning', { exchange: activeAccount.exchange })}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className={`w-full py-2.5 rounded-lg font-bold transition active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          side === 'BUY' ? 'bg-bid hover:brightness-110 text-white' : 'bg-ask hover:brightness-110 text-white'
        }`}
      >
        {isSubmitting
          ? t('trading.ticket.submitting')
          : side === 'BUY'
            ? t('trading.ticket.buyAction', { symbol: normalizedSymbol || '—' })
            : t('trading.ticket.sellAction', { symbol: normalizedSymbol || '—' })}
      </button>

      {quantity && !Number.isFinite(parsedQty) && (
        <div className="text-[11px] text-ask">{t('trading.ticket.invalidQty')}</div>
      )}
      {notional !== undefined && (
        <div className="text-[10px] text-muted font-mono">
          {t('trading.ticket.qtySummary', {
            qty: formatAmount(parsedQty, 8),
            price: effectivePrice ? formatUsd(effectivePrice) : '--',
          })}
        </div>
      )}
    </>
  );
};
