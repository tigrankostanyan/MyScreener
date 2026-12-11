'use client';

import React from 'react';
import { ExternalLink } from 'lucide-react';
import type { ExchangeId, MarketTicker, MarketType, Timeframe } from '@/types/index';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { formatPrice, formatSignedPercent, formatVolume } from '@/lib/format';
import { CandlestickChart } from '@/components/Focus/CandlestickChart';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';
import { BlacklistButton, CopySymbolButton, useTileCandles, WatchlistStarButton } from './DerivativesShared';

interface FundingChartTileProps {
  ticker: MarketTicker;
  chartTf: Timeframe;
  oiTimeframe: Timeframe;
  chartHeight: number;
  isWatchlisted: boolean;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const FundingChartTile: React.FC<FundingChartTileProps> = React.memo(({
  ticker,
  chartTf,
  oiTimeframe,
  chartHeight,
  isWatchlisted,
  onSelectSymbol,
  onToggleWatchlist,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const candles = useTileCandles(ticker.symbol, ticker.exchange, ticker.marketType, chartTf);

  const frPct = ticker.fundingRate !== undefined ? ticker.fundingRate * 100 : undefined;
  const oiChg = ticker.oiChangesByTimeframe?.[oiTimeframe];

  return (
    <div className="bg-[#070A0F] border border-divider/90 hover:border-accent/40 rounded-md overflow-hidden flex flex-col transition-colors duration-150">
      <div className="px-2 py-1.5 bg-[#0B0F17] border-b border-divider/80 flex items-center justify-between gap-1.5 text-[11px] min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
          <WatchlistStarButton
            isWatchlisted={isWatchlisted}
            onClick={() => onToggleWatchlist(ticker.symbol, ticker.exchange, ticker.marketType)}
            size={11}
            className="shrink-0"
          />
          <button
            type="button"
            onClick={() => onSelectSymbol(ticker.symbol, ticker.exchange, ticker.marketType)}
            className="font-bold text-white hover:text-accent cursor-pointer truncate text-left"
          >
            {ticker.baseAsset || ticker.symbol}
          </button>
          <CopySymbolButton symbol={ticker.baseAsset || ticker.symbol} />
          <Badge tone="neutral" bordered size="sm" className="shrink-0 !px-1.5 !py-0.5 !text-[10px] uppercase text-main">
            {EXCHANGE_LABELS[ticker.exchange] || ticker.exchange}
          </Badge>
          <Badge tone="purple" bordered size="sm" className="shrink-0 !px-1.5 !py-0.5 !text-[10px]">
            {i18n('search.perp')}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
          {frPct !== undefined && (
            <span
              className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                frPct > 0 ? 'bg-bid/15 text-bid' : frPct < 0 ? 'bg-ask/15 text-ask' : 'bg-surface text-muted'
              }`}
            >
              {frPct > 0 ? '+' : ''}
              {frPct.toFixed(4)}%
            </span>
          )}
          {onBlacklistSymbol && (
            <BlacklistButton symbol={ticker.baseAsset || ticker.symbol} onBlacklist={onBlacklistSymbol} padded />
          )}
          <button
            type="button"
            onClick={() => onSelectSymbol(ticker.symbol, ticker.exchange, ticker.marketType)}
            className="text-muted hover:text-white cursor-pointer p-0.5 rounded hover:bg-white/[0.06]"
            title={i18n('funding.charts.openFocus')}
          >
            <ExternalLink size={11} />
          </button>
        </div>
      </div>

      <CandlestickChart
        candles={candles}
        symbolWalls={[]}
        chartTimeframe={chartTf}
        ticker={ticker}
        height={chartHeight}
        compact
      />

      <div className="px-2 py-1 bg-[#0A0E15] flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-muted">
        <span>
          <span className="text-white font-semibold">${formatPrice(ticker.lastPrice)}</span>
          <span className="mx-1.5 text-white/15">·</span>
          <span className={ticker.percentageChange >= 0 ? 'text-bid' : 'text-ask'}>
            {formatSignedPercent(ticker.percentageChange)}
          </span>
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {ticker.openInterest !== undefined && ticker.openInterest > 0 && (
            <span>
              OI <span className="text-main">${formatVolume(ticker.openInterest)}</span>
            </span>
          )}
          {oiChg !== undefined && (
            <span className={oiChg >= 0 ? 'text-bid font-semibold' : 'text-ask font-semibold'}>
              {formatSignedPercent(oiChg)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});

FundingChartTile.displayName = 'FundingChartTile';
