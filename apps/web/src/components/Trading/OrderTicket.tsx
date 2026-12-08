'use client';

import React, { useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import type { ExchangeAccount as TradingAccount, MarketTicker, PlaceOrderInput } from '@/types/index';
import type { MarketType, OrderSide, OrderType, TimeInForce } from '@/types/index';
import { Card } from '@/components/ui/Card';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useI18n } from '@/i18n';
import { OrderTicketFields } from './OrderTicketFields';
import { OrderTicketSummary } from './OrderTicketSummary';
import { OrderConfirmModal } from './OrderConfirmModal';

export interface TradingRiskInfo {
  maxOrderNotionalUsd: number;
  maxDailyNotionalUsd: number;
  dailyNotionalUsd: number;
  tradingHalted: boolean;
}

interface OrderTicketProps {
  accounts: TradingAccount[];
  lastPrices: MarketTicker[];
  isSubmitting: boolean;
  risk?: TradingRiskInfo | null;
  onSubmit: (input: PlaceOrderInput) => Promise<boolean>;
}

export const OrderTicket: React.FC<OrderTicketProps> = ({
  accounts,
  lastPrices,
  isSubmitting,
  risk,
  onSubmit,
}) => {
  const { t } = useI18n();
  const [accountId, setAccountId] = useState('');
  const [symbol, setSymbol] = useState('');
  const [marketType, setMarketType] = useState<MarketType>('SPOT');
  const [side, setSide] = useState<OrderSide>('BUY');
  const [type, setType] = useState<OrderType>('MARKET');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [timeInForce, setTimeInForce] = useState<TimeInForce>('GTC');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const activeAccountId = accountId || accounts[0]?.id || '';
  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId),
    [accounts, activeAccountId],
  );

  const normalizedSymbol = symbol.trim().toUpperCase();
  const lastPrice = useMemo(
    () =>
      lastPrices.find(
        (ticker) =>
          ticker.symbol === normalizedSymbol &&
          ticker.exchange === activeAccount?.exchange &&
          ticker.marketType === marketType,
      )?.lastPrice,
    [lastPrices, normalizedSymbol, activeAccount?.exchange, marketType],
  );

  const parsedQty = parseFloat(quantity);
  const parsedPrice = parseFloat(price);
  const effectivePrice = type === 'LIMIT' ? parsedPrice : lastPrice;
  const notional =
    Number.isFinite(parsedQty) && effectivePrice && Number.isFinite(effectivePrice)
      ? parsedQty * effectivePrice
      : undefined;

  const exceedsOrderLimit =
    risk != null && notional !== undefined && notional > risk.maxOrderNotionalUsd;

  const canSubmit =
    !!activeAccountId &&
    normalizedSymbol.length >= 2 &&
    Number.isFinite(parsedQty) &&
    parsedQty > 0 &&
    (type === 'MARKET' || (Number.isFinite(parsedPrice) && parsedPrice > 0)) &&
    !exceedsOrderLimit &&
    !isSubmitting;

  const submitOrder = async () => {
    const ok = await onSubmit({
      accountId: activeAccountId,
      symbol: normalizedSymbol,
      marketType,
      side,
      type,
      quantity: parsedQty,
      price: type === 'LIMIT' ? parsedPrice : undefined,
      timeInForce,
    });
    if (ok) {
      setQuantity('');
      setPrice('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    if (activeAccount?.mode === 'LIVE') {
      setConfirmOpen(true);
      return;
    }
    await submitOrder();
  };

  const handleConfirm = async () => {
    setConfirmOpen(false);
    await submitOrder();
  };

  if (accounts.length === 0) {
    return (
      <Card variant="panel" className="overflow-hidden">
        <SectionHeader variant="panel" icon={<Send size={15} className="text-[#24C4E8]" />} title={t('trading.ticket.title')} />
        <div className="p-6 text-center text-xs text-muted">{t('trading.ticket.noAccounts')}</div>
      </Card>
    );
  }

  return (
    <Card variant="panel" className="overflow-hidden">
      <SectionHeader
        variant="panel"
        icon={<Send size={15} className="text-[#24C4E8]" />}
        title={t('trading.ticket.title')}
        actions={
          activeAccount && (
            <span className="text-[10px] font-mono text-muted">
              {activeAccount.exchange} · {t(`trading.mode.${activeAccount.mode}` as const)}
            </span>
          )
        }
      />

      <form onSubmit={handleSubmit} className="p-3 space-y-3">
        <OrderTicketFields
          accounts={accounts}
          activeAccountId={activeAccountId}
          onChangeAccountId={setAccountId}
          marketType={marketType}
          onChangeMarketType={setMarketType}
          symbol={symbol}
          onChangeSymbol={setSymbol}
          lastPrice={lastPrice}
          type={type}
          onChangeType={setType}
          side={side}
          onChangeSide={setSide}
          quantity={quantity}
          onChangeQuantity={setQuantity}
          price={price}
          onChangePrice={setPrice}
          timeInForce={timeInForce}
          onChangeTimeInForce={setTimeInForce}
        />

        <OrderTicketSummary
          activeAccount={activeAccount}
          normalizedSymbol={normalizedSymbol}
          side={side}
          quantity={quantity}
          parsedQty={parsedQty}
          effectivePrice={effectivePrice}
          notional={notional}
          risk={risk}
          exceedsOrderLimit={exceedsOrderLimit}
          canSubmit={canSubmit}
          isSubmitting={isSubmitting}
        />
      </form>

      <OrderConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
        isSubmitting={isSubmitting}
        exchange={activeAccount?.exchange}
        symbol={normalizedSymbol}
        side={side}
        type={type}
        quantity={parsedQty}
        price={parsedPrice}
        notional={notional}
      />
    </Card>
  );
};
