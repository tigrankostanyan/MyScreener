import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import type { ExchangeAccount, MarketType, OrderSide, OrderType, TimeInForce } from '@/types/index';
import { formatUsd } from '@/lib/format';
import { FormField } from '@/components/ui/FormField';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n';

const INPUT_CLS =
  'w-full bg-primary border border-divider rounded-lg px-3 py-1.5 text-main font-mono focus:border-[#168FD6] focus:outline-none';

interface OrderTicketFieldsProps {
  accounts: ExchangeAccount[];
  activeAccountId: string;
  onChangeAccountId: (val: string) => void;
  marketType: MarketType;
  onChangeMarketType: (val: MarketType) => void;
  symbol: string;
  onChangeSymbol: (val: string) => void;
  lastPrice?: number;
  type: OrderType;
  onChangeType: (val: OrderType) => void;
  side: OrderSide;
  onChangeSide: (val: OrderSide) => void;
  quantity: string;
  onChangeQuantity: (val: string) => void;
  price: string;
  onChangePrice: (val: string) => void;
  timeInForce: TimeInForce;
  onChangeTimeInForce: (val: TimeInForce) => void;
}

export const OrderTicketFields: React.FC<OrderTicketFieldsProps> = ({
  accounts,
  activeAccountId,
  onChangeAccountId,
  marketType,
  onChangeMarketType,
  symbol,
  onChangeSymbol,
  lastPrice,
  type,
  onChangeType,
  side,
  onChangeSide,
  quantity,
  onChangeQuantity,
  price,
  onChangePrice,
  timeInForce,
  onChangeTimeInForce,
}) => {
  const { t } = useI18n();

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <FormField label={t('trading.ticket.account')} className="col-span-2">
          <Select
            value={activeAccountId}
            onChange={onChangeAccountId}
            options={accounts.map((a) => ({
              value: a.id,
              label: `${a.exchange} · ${t(`trading.mode.${a.mode}` as const)}${a.label ? ` · ${a.label}` : ''}`,
            }))}
          />
        </FormField>

        <FormField label={t('trading.ticket.market')}>
          <Select
            value={marketType}
            onChange={(val) => onChangeMarketType(val as MarketType)}
            options={[
              { value: 'SPOT', label: t('trading.market.SPOT') },
              { value: 'FUTURES', label: t('trading.market.FUTURES') },
            ]}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField
          label={t('trading.ticket.symbol')}
          hint={lastPrice ? t('trading.ticket.lastPrice', { price: formatUsd(lastPrice) }) : undefined}
        >
          <input
            type="text"
            value={symbol}
            onChange={(e) => onChangeSymbol(e.target.value.toUpperCase())}
            placeholder="BTCUSDT"
            className={INPUT_CLS}
          />
        </FormField>

        <FormField label={t('trading.ticket.type')}>
          <Select
            value={type}
            onChange={(val) => onChangeType(val as OrderType)}
            options={[
              { value: 'MARKET', label: t('trading.ticket.typeMarket') },
              { value: 'LIMIT', label: t('trading.ticket.typeLimit') },
            ]}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChangeSide('BUY')}
          className={`flex items-center justify-center space-x-1.5 py-2 rounded-lg border font-bold transition cursor-pointer ${
            side === 'BUY' ? 'bg-bid/20 border-bid text-bid' : 'bg-primary border-divider text-muted hover:text-main'
          }`}
        >
          <TrendingUp size={14} />
          <span>{t('trading.ticket.buy')}</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeSide('SELL')}
          className={`flex items-center justify-center space-x-1.5 py-2 rounded-lg border font-bold transition cursor-pointer ${
            side === 'SELL' ? 'bg-ask/20 border-ask text-ask' : 'bg-primary border-divider text-muted hover:text-main'
          }`}
        >
          <TrendingDown size={14} />
          <span>{t('trading.ticket.sell')}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField label={t('trading.ticket.quantity')}>
          <input
            type="number"
            min="0"
            step="any"
            value={quantity}
            onChange={(e) => onChangeQuantity(e.target.value)}
            placeholder="0.0"
            className={INPUT_CLS}
          />
        </FormField>

        {type === 'LIMIT' && (
          <FormField label={t('trading.ticket.limitPrice')}>
            <input
              type="number"
              min="0"
              step="any"
              value={price}
              onChange={(e) => onChangePrice(e.target.value)}
              placeholder="0.0"
              className={INPUT_CLS}
            />
          </FormField>
        )}
      </div>

      {type === 'LIMIT' && (
        <FormField label={t('trading.ticket.timeInForce')}>
          <Select
            value={timeInForce}
            onChange={(val) => onChangeTimeInForce(val as TimeInForce)}
            options={[
              { value: 'GTC', label: t('trading.ticket.tif.GTC') },
              { value: 'IOC', label: t('trading.ticket.tif.IOC') },
              { value: 'FOK', label: t('trading.ticket.tif.FOK') },
              { value: 'POST_ONLY', label: t('trading.ticket.tif.POST_ONLY') },
            ]}
          />
        </FormField>
      )}
    </>
  );
};
