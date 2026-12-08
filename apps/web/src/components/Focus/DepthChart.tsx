import React from 'react';
import { Activity } from 'lucide-react';
import type { MarketTicker, OrderBookSnapshot } from '@/types/index';
import { formatUsdPrice, formatUsdCompact } from '@/lib/format';
import { useI18n } from '@/i18n';

interface DepthChartProps {
  orderBook: OrderBookSnapshot | null;
  ticker: MarketTicker | null;
  symbol: string;
}

export const DepthChart: React.FC<DepthChartProps> = React.memo(({ orderBook, ticker, symbol }) => {
  const { t } = useI18n();
  const depthChart = React.useMemo(() => {
    if (!orderBook || orderBook.bids.length === 0 || orderBook.asks.length === 0) {
      return {
        hasData: false,
        bidLine: '',
        bidArea: '',
        askLine: '',
        askArea: '',
        totalBidUsd: 0,
        totalAskUsd: 0,
        minPrice: 0,
        maxPrice: 0,
      };
    }

    const sortedBids = [...orderBook.bids].sort((a, b) => b.price - a.price);
    const bidPtsDesc: { price: number; cum: number }[] = [];
    let bidCum = 0;
    for (const b of sortedBids) {
      bidCum += b.usdVolume || b.price * b.amount;
      bidPtsDesc.push({ price: b.price, cum: bidCum });
    }
    const bidPts = bidPtsDesc.reverse();

    const sortedAsks = [...orderBook.asks].sort((a, b) => a.price - b.price);
    const askPts: { price: number; cum: number }[] = [];
    let askCum = 0;
    for (const a of sortedAsks) {
      askCum += a.usdVolume || a.price * a.amount;
      askPts.push({ price: a.price, cum: askCum });
    }

    const maxCum = Math.max(bidCum, askCum, 1);
    const minPrice = bidPts[0].price;
    const maxPrice = askPts[askPts.length - 1].price;
    const span = maxPrice - minPrice || 1;

    const toX = (price: number) => (((price - minPrice) / span) * 100).toFixed(2);
    const toY = (cum: number) => (100 - (cum / maxCum) * 96).toFixed(2);

    const bidCoords = bidPts.map((p) => `${toX(p.price)} ${toY(p.cum)}`);
    const bidLine = `M ${bidCoords.join(' L ')}`;
    const firstBidX = toX(bidPts[0].price);
    const lastBidX = toX(bidPts[bidPts.length - 1].price);
    const bidArea = `M ${firstBidX} 100 L ${bidCoords.join(' L ')} L ${lastBidX} 100 Z`;

    const askCoords = askPts.map((p) => `${toX(p.price)} ${toY(p.cum)}`);
    const askLine = `M ${askCoords.join(' L ')}`;
    const firstAskX = toX(askPts[0].price);
    const lastAskX = toX(askPts[askPts.length - 1].price);
    const askArea = `M ${firstAskX} 100 L ${askCoords.join(' L ')} L ${lastAskX} 100 Z`;

    return {
      hasData: true,
      bidLine,
      bidArea,
      askLine,
      askArea,
      totalBidUsd: bidCum,
      totalAskUsd: askCum,
      minPrice,
      maxPrice,
    };
  }, [orderBook]);

  const midPricePct = React.useMemo(() => {
    if (!ticker || !depthChart.hasData) return 50;
    const span = depthChart.maxPrice - depthChart.minPrice || 1;
    return Math.max(0, Math.min(100, ((ticker.lastPrice - depthChart.minPrice) / span) * 100));
  }, [ticker, depthChart.hasData, depthChart.minPrice, depthChart.maxPrice]);

  return (
    <div className="p-3 border-t border-divider bg-card">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
          <Activity size={13} className="text-accent" />
          <span>{t('depth.title')}</span>
        </div>
        {depthChart.hasData && (
          <div className="flex items-center gap-3 text-[10px] font-mono tabular-nums">
            <span className="text-bid">{t('depth.bids')} {formatUsdCompact(depthChart.totalBidUsd, 1)}</span>
            <span className="text-ask">{t('depth.asks')} {formatUsdCompact(depthChart.totalAskUsd, 1)}</span>
          </div>
        )}
      </div>
      <div className="relative h-36 bg-primary rounded border border-divider overflow-hidden">
        {depthChart.hasData ? (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
            <defs>
              <linearGradient id={`bidFill-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ECB81" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#0ECB81" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id={`askFill-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F6465D" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#F6465D" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={depthChart.bidArea} fill={`url(#bidFill-${symbol})`} />
            <path d={depthChart.bidLine} fill="none" stroke="#0ECB81" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            <path d={depthChart.askArea} fill={`url(#askFill-${symbol})`} />
            <path d={depthChart.askLine} fill="none" stroke="#F6465D" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            <line
              x1={midPricePct}
              y1="0"
              x2={midPricePct}
              y2="100"
              stroke="#38BDF8"
              strokeWidth="0.8"
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted text-xs">
            {t('depth.waiting')}
          </div>
        )}
        {ticker && depthChart.hasData && (
          <div className="absolute bottom-1 left-2 text-[10px] font-mono tabular-nums text-muted">
            {t('depth.mid')} <span className="text-main">{formatUsdPrice(ticker.lastPrice)}</span>
          </div>
        )}
      </div>
    </div>
  );
});

DepthChart.displayName = 'DepthChart';
