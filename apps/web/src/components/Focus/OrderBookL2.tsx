import React from 'react';
import type { MarketTicker, OrderBookSnapshot } from '@/types/index';
import { formatPrice, formatUsdCompact, formatAmount, formatPercent } from '@/lib/format';
import { useI18n } from '@/i18n';

function inferTickDecimals(asks: Array<{ price: number }>, bids: Array<{ price: number }>, fallbackPrice: number): number {
  let minStep = Infinity;
  const check = (levels: Array<{ price: number }>) => {
    for (let i = 1; i < Math.min(levels.length, 10); i++) {
      const diff = Math.abs(levels[i].price - levels[i - 1].price);
      if (diff > 1e-12 && diff < minStep) minStep = diff;
    }
  };
  check(asks);
  check(bids);
  if (Number.isFinite(minStep) && minStep > 0) {
    const dec = Math.ceil(-Math.log10(minStep) - 1e-9);
    return Math.max(2, Math.min(8, dec));
  }
  if (fallbackPrice >= 1000) return 2;
  if (fallbackPrice >= 10) return 3;
  if (fallbackPrice >= 1) return 4;
  if (fallbackPrice >= 0.01) return 5;
  return 7;
}

function formatDomPrice(price: number, decimals: number): string {
  if (!Number.isFinite(price) || price <= 0) return '--';
  return `$${price.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatDomUsd(usd: number): string {
  if (!Number.isFinite(usd) || usd <= 0) return '$0';
  if (usd < 1000) return `$${Math.round(usd)}`;
  return formatUsdCompact(usd, 1);
}

interface OrderBookL2Props {
  orderBook: OrderBookSnapshot | null;
  ticker: MarketTicker | null;
  wallPriceSet: Set<number>;
}

export const OrderBookL2: React.FC<OrderBookL2Props> = React.memo(({ orderBook, ticker, wallPriceSet }) => {
  const { t } = useI18n();
  const { bids, asks, maxVol, bidPct, askPct, priceDecimals } = React.useMemo(() => {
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
    const refPx = ticker?.lastPrice || b[0]?.price || a[0]?.price || 0;
    const priceDecimals = inferTickDecimals(a, b, refPx);
    return { bids: b, asks: a, maxVol: max, bidPct: bPct, askPct: 100 - bPct, priceDecimals };
  }, [orderBook, ticker?.lastPrice]);

  return (
    <>
      <div className="px-3 py-2 border-b border-divider bg-surface space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-main text-xs uppercase tracking-wider">{t('orderBook.title')}</span>
          <span className="text-[11px] text-muted font-mono tabular-nums">
            {t('orderBook.spread')} ${formatPrice(orderBook?.spread ?? 0)} ({formatPercent(orderBook?.spreadPercent ?? 0, 3)})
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
        <div className="flex-1 flex flex-col justify-end space-y-0.5">
          {[...asks.slice(0, 10)].reverse().map((ask, idx) => {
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
                <span className="text-ask font-semibold z-10">{formatDomPrice(ask.price, priceDecimals)}</span>
                <span className="text-main z-10">{formatAmount(ask.amount)}</span>
                <span className="text-muted z-10 text-[11px]">
                  {formatDomUsd(ask.usdVolume || (ask.price * ask.amount))}
                </span>
              </div>
            );
          })}
        </div>

        <div className="py-1.5 px-3 bg-primary rounded-md border border-divider flex items-center justify-between font-semibold text-xs my-1">
          <span className="text-muted font-sans text-[11px]">{t('orderBook.lastPrice')}</span>
          <span className="text-white text-[13px]">{formatDomPrice(ticker?.lastPrice ?? 0, priceDecimals)}</span>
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
                <span className="text-bid font-semibold z-10">{formatDomPrice(bid.price, priceDecimals)}</span>
                <span className="text-main z-10">{formatAmount(bid.amount)}</span>
                <span className="text-muted z-10 text-[11px]">
                  {formatDomUsd(bid.usdVolume || (bid.price * bid.amount))}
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
