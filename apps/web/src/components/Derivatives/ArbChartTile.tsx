'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { ExchangeId, MarketType, Timeframe } from '@/types/index';
import type { ArbRatioVerification } from '@/lib/api-market';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { formatPrice, formatVolume } from '@/lib/format';
import { CandlestickChart } from '@/components/Focus/CandlestickChart';
import { useI18n } from '@/i18n';
import { BlacklistButton, useTileCandles } from './DerivativesShared';
import { ArbSpreadChart } from './ArbSpreadChart';
import {
  buildDivergingSpreadSeries,
  isBreakoutFromZeroSeries,
  parseNormalizedAssetAndMultiplier,
  type ArbOpportunity,
} from './arbitrageUtils';

interface ArbChartTileProps {
  opp: ArbOpportunity;
  ratioInfo?: ArbRatioVerification;
  chartTf: Timeframe;
  chartHeight: number;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const ArbChartTile: React.FC<ArbChartTileProps> = React.memo(({
  opp,
  ratioInfo,
  chartTf,
  chartHeight,
  onSelectSymbol,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const [chartMode, setChartMode] = useState<'spread' | 'buy' | 'sell'>('spread');
  const [copied, setCopied] = useState(false);

  const buyCandles = useTileCandles(opp.buy.symbol, opp.buy.exchange, opp.buy.marketType, chartTf);
  const sellCandles = useTileCandles(opp.sell.symbol, opp.sell.exchange, opp.sell.marketType, chartTf);

  const spreadPoints = useMemo(() => {
    const buyMult = parseNormalizedAssetAndMultiplier(opp.buy).multiplier;
    const sellMult = parseNormalizedAssetAndMultiplier(opp.sell).multiplier;
    return buildDivergingSpreadSeries({
      buyCandles,
      sellCandles,
      timeframe: chartTf,
      buyMultiplier: buyMult,
      sellMultiplier: sellMult,
      liveBuyUnitPrice: opp.buyUnitPrice,
      liveSellUnitPrice: opp.sellUnitPrice,
    });
  }, [buyCandles, sellCandles, chartTf, opp.buy, opp.sell, opp.buyUnitPrice, opp.sellUnitPrice]);

  const isZeroSpike = useMemo(() => {
    if (isBreakoutFromZeroSeries(spreadPoints)) return true;
    return Boolean(
      ratioInfo?.isPeggedToOne &&
        ratioInfo.minAbsSpreadPct !== null &&
        ratioInfo.minAbsSpreadPct !== undefined &&
        ratioInfo.minAbsSpreadPct <= 1.0 &&
        opp.spreadPct >= 1.5,
    );
  }, [spreadPoints, ratioInfo, opp.spreadPct]);

  const activeTicker = chartMode === 'sell' ? opp.sell : opp.buy;
  const activeCandles = chartMode === 'sell' ? sellCandles : buyCandles;

  const upperLabel = `${EXCHANGE_LABELS[opp.sell.exchange]} ${
    opp.sell.marketType === 'FUTURES' ? i18n('search.perp') : i18n('search.spot')
  }`;
  const lowerLabel = `${EXCHANGE_LABELS[opp.buy.exchange]} ${
    opp.buy.marketType === 'FUTURES' ? i18n('search.perp') : i18n('search.spot')
  }`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(opp.base).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="bg-[#070A0F] border border-divider/90 hover:border-accent/40 rounded-md overflow-hidden flex flex-col transition-colors duration-150">
      <div className="px-2 py-1.5 bg-[#0B0F17] border-b border-divider/80 flex items-center justify-between gap-1.5 text-[11px] min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
          <span className="font-bold text-white truncate">{opp.base}</span>
          <button
            type="button"
            onClick={handleCopy}
            className={`p-0.5 rounded cursor-pointer transition ${
              copied ? 'text-bid' : 'text-muted hover:text-white hover:bg-white/[0.06]'
            }`}
            title={copied ? i18n('arb.copied', { symbol: opp.base }) : i18n('arb.copy', { symbol: opp.base })}
          >
            {copied ? <Check size={11} /> : <Copy size={11} />}
          </button>
          <div className="flex items-center bg-primary rounded border border-divider p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setChartMode('spread')}
              className={`px-1.5 py-0.5 rounded cursor-pointer font-semibold ${
                chartMode === 'spread' ? 'bg-purple-500/20 text-purple-300' : 'text-muted hover:text-main'
              }`}
              title={`▲ ${upperLabel} / ▼ ${lowerLabel}`}
            >
              ↕
            </button>
            <button
              type="button"
              onClick={() => setChartMode('buy')}
              className={`px-1.5 py-0.5 rounded cursor-pointer font-semibold ${
                chartMode === 'buy' ? 'bg-bid/20 text-bid' : 'text-muted hover:text-main'
              }`}
            >
              {i18n('arb.charts.buyLeg')}: {EXCHANGE_LABELS[opp.buy.exchange]}{' '}
              <span className="opacity-75">
                {opp.buy.marketType === 'FUTURES' ? i18n('search.perp') : i18n('search.spot')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode('sell')}
              className={`px-1.5 py-0.5 rounded cursor-pointer font-semibold ${
                chartMode === 'sell' ? 'bg-ask/20 text-ask' : 'text-muted hover:text-main'
              }`}
            >
              {i18n('arb.charts.sellLeg')}: {EXCHANGE_LABELS[opp.sell.exchange]}{' '}
              <span className="opacity-75">
                {opp.sell.marketType === 'FUTURES' ? i18n('search.perp') : i18n('search.spot')}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
          {isZeroSpike && (
            <span
              className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 font-bold text-[10px]"
              title={i18n('arb.spikeFromZeroTitle')}
            >
              ⚡ {i18n('arb.spikeFromZero')}
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded bg-bid/15 text-bid font-bold text-[10px]">
            +{opp.spreadPct.toFixed(2)}%
          </span>
          <a
            href={opp.tradingViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="px-1.5 py-0.5 rounded bg-accent/15 hover:bg-accent/25 border border-accent/35 text-accent font-bold text-[10px] transition cursor-pointer"
            title={`TradingView Ratio: ${opp.sell.exchange}/${opp.buy.exchange} (${opp.liveRatio.toFixed(3)})`}
          >
            TV
          </a>
          {onBlacklistSymbol && (
            <BlacklistButton symbol={opp.base} onBlacklist={onBlacklistSymbol} padded />
          )}
          <button
            type="button"
            onClick={() => onSelectSymbol(activeTicker.symbol, activeTicker.exchange, activeTicker.marketType)}
            className="text-muted hover:text-white cursor-pointer p-0.5 rounded hover:bg-white/[0.06]"
            title={i18n('arb.openVenue', {
              symbol: activeTicker.symbol,
              exchange: EXCHANGE_LABELS[activeTicker.exchange],
            })}
          >
            <ExternalLink size={11} />
          </button>
        </div>
      </div>

      {chartMode === 'spread' ? (
        <ArbSpreadChart
          points={spreadPoints}
          upperLabel={upperLabel}
          lowerLabel={lowerLabel}
          height={chartHeight}
          isLoading={buyCandles.length === 0 || sellCandles.length === 0}
        />
      ) : (
        <CandlestickChart
          candles={activeCandles}
          symbolWalls={[]}
          chartTimeframe={chartTf}
          ticker={activeTicker}
          height={chartHeight}
          compact
        />
      )}

      <div className="px-2 py-1 bg-[#0A0E15] flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-muted">
        <span className="truncate">
          <button
            type="button"
            onClick={() => onSelectSymbol(opp.buy.symbol, opp.buy.exchange, opp.buy.marketType)}
            className="text-bid font-semibold hover:underline cursor-pointer"
          >
            ${formatPrice(opp.buyUnitPrice)}
          </button>
          <span className="mx-1 text-white/30">→</span>
          <button
            type="button"
            onClick={() => onSelectSymbol(opp.sell.symbol, opp.sell.exchange, opp.sell.marketType)}
            className="text-ask font-semibold hover:underline cursor-pointer"
          >
            ${formatPrice(opp.sellUnitPrice)}
          </button>
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {ratioInfo && ratioInfo.medianRatio !== null && (
            <span
              className={`px-1 py-0.5 rounded text-[9px] font-semibold ${
                ratioInfo.isPeggedToOne
                  ? 'bg-bid/15 text-bid'
                  : 'bg-amber-500/15 text-amber-400'
              }`}
              title={
                ratioInfo.isPeggedToOne
                  ? `Verified 0% baseline · ${ratioInfo.overlapDays}d median Sell/Buy ratio: ${ratioInfo.medianRatio.toFixed(4)} · Live: ${opp.liveRatio.toFixed(4)}`
                  : `No 0% baseline · ${ratioInfo.overlapDays}d median Sell/Buy ratio: ${ratioInfo.medianRatio.toFixed(4)} · Live: ${opp.liveRatio.toFixed(4)}`
              }
            >
              {ratioInfo.isPeggedToOne ? '0%→' : '≠0% '}
              {ratioInfo.medianRatio.toFixed(2)}→{opp.liveRatio.toFixed(2)}
            </span>
          )}
          <span className={opp.netPct > 0 ? 'text-accent font-semibold' : 'text-muted'}>
            Net {opp.netPct >= 0 ? '+' : ''}
            {opp.netPct.toFixed(2)}%
          </span>
          <span className="text-main">${formatVolume(opp.minVolumeUsd)}</span>
        </div>
      </div>
    </div>
  );
});

ArbChartTile.displayName = 'ArbChartTile';
