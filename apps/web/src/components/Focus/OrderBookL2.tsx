import React from 'react';
import type { MarketTicker, OrderBookSnapshot } from '@/types/index';
import { formatUsd, formatUsdCompact, formatAmount, formatPercent } from '@/lib/format';
import { useI18n } from '@/i18n';

interface OrderBookL2Props {
  orderBook: OrderBookSnapshot | null;
  ticker: MarketTicker | null;
  wallPriceSet: Set<number>;
}

export const OrderBookL2: React.FC<OrderBookL2Props> = React.memo(({ orderBook, ticker, wallPriceSet }) => {
  const { t } = useI18n();
  const { bids, asks, maxVol, bidPct, askPct } = React.useMemo(() => {
    const b = orderBook?.bids || [];
    const a = orderBook?.asks || [];
    let max = 1;
    let totalBidUsd = 0;
    let totalAskUsd = 0;
    for (let i = 0; i < b.length; i++) {
      const v = b[i].usdVolume || b[i].price * b[i].amount || 1;
      totalBidUsd += v;
      if (v > max) max = v;
    }
    for (let i = 0; i < a.length; i++) {
      const v = a[i].usdVolume || a[i].price * a[i].amount || 1;
      totalAskUsd += v;
      if (v > max) max = v;
    }
    const total = totalBidUsd + totalAskUsd;
    const bPct = total > 0 ? Math.round((totalBidUsd / total) * 100) : 50;
    return { bids: b, asks: a, maxVol: max, bidPct: bPct, askPct: 100 - bPct };
  }, [orderBook]);

  return (
    <>
      <div className="px-3 py-2 border-b border-divider bg-surface space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-main text-xs uppercase tracking-wider">{t('orderBook.title')}</span>
          <span className="text-[11px] text-muted font-mono tabular-nums">
            {t('orderBook.spread')} {formatAmount(orderBook?.spread ?? 0, 2)} ({formatPercent(orderBook?.spreadPercent ?? 0, 3)})
          </span>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-bid font-semibold">{t('orderBook.bidShort')} {bidPct}%</span>
            <span className="text-muted text-[11px] uppercase tracking-wider">{t('orderBook.imbalance')}</span>
            <span className="text-ask font-semibold">{askPct}% {t('orderBook.askShort')}</span>
          </div>
          <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-primary">
            <div className="bg-bid h-full transition-all duration-200" style={{ width: `${bidPct}%` }} />
            <div className="bg-ask h-full transition-all duration-200" style={{ width: `${askPct}%` }} />
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col p-2 overflow-y-auto space-y-1 font-mono text-xs tabular-nums">
        <div className="flex-1 flex flex-col-reverse justify-end space-y-0.5">
          {asks.slice(0, 10).map((ask, idx) => {
            const isWall = wallPriceSet.has(ask.price);
            const widthPct = ((ask.usdVolume || 1) / maxVol) * 100;
            return (
              <div
                key={`ask-${idx}`}
                className={`relative flex items-center justify-between px-2 py-0.5 rounded ${
                  isWall ? 'bg-ask/12 border border-ask/40 font-semibold' : 'hover:bg-panel'
                }`}
              >
                <div
                  className="absolute right-0 top-0 bottom-0 bg-ask/15 pointer-events-none rounded"
                  style={{ width: `${widthPct}%` }}
                />
                <span className="text-ask font-semibold z-10">{formatUsd(ask.price)}</span>
                <span className="text-main z-10">{formatAmount(ask.amount)}</span>
                <span className="text-muted z-10 text-[11px]">
                  {formatUsdCompact(ask.usdVolume || (ask.price * ask.amount))}
                </span>
              </div>
            );
          })}
        </div>

        <div className="py-1.5 px-3 bg-primary rounded-md border border-divider flex items-center justify-between font-semibold text-xs my-1">
          <span className="text-muted font-sans text-[11px]">{t('orderBook.lastPrice')}</span>
          <span className="text-white text-[13px]">{formatUsd(ticker?.lastPrice ?? 0)}</span>
        </div>

        <div className="flex-1 flex flex-col space-y-0.5">
          {bids.slice(0, 10).map((bid, idx) => {
            const isWall = wallPriceSet.has(bid.price);
            const widthPct = ((bid.usdVolume || 1) / maxVol) * 100;
            return (
              <div
                key={`bid-${idx}`}
                className={`relative flex items-center justify-between px-2 py-0.5 rounded ${
                  isWall ? 'bg-bid/12 border border-bid/40 font-semibold' : 'hover:bg-panel'
                }`}
              >
                <div
                  className="absolute right-0 top-0 bottom-0 bg-bid/15 pointer-events-none rounded"
                  style={{ width: `${widthPct}%` }}
                />
                <span className="text-bid font-semibold z-10">{formatUsd(bid.price)}</span>
                <span className="text-main z-10">{formatAmount(bid.amount)}</span>
                <span className="text-muted z-10 text-[11px]">
                  {formatUsdCompact(bid.usdVolume || (bid.price * bid.amount))}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
});

OrderBookL2.displayName = 'OrderBookL2';
