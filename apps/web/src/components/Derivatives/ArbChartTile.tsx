'use client';

import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { ExchangeId, MarketType, Timeframe } from '@/types/index';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { formatPrice, formatVolume } from '@/lib/format';
import { CandlestickChart } from '@/components/Focus/CandlestickChart';
import { useI18n } from '@/i18n';
import { BlacklistButton, useTileCandles } from './DerivativesShared';
import type { ArbOpportunity } from './arbitrageUtils';

interface ArbChartTileProps {
  opp: ArbOpportunity;
  chartTf: Timeframe;
  chartHeight: number;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const ArbChartTile: React.FC<ArbChartTileProps> = React.memo(({
  opp,
  chartTf,
  chartHeight,
  onSelectSymbol,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const [leg, setLeg] = useState<'buy' | 'sell'>('buy');
  const [copied, setCopied] = useState(false);

  const activeTicker = leg === 'buy' ? opp.buy : opp.sell;
  const candles = useTileCandles(activeTicker.symbol, activeTicker.exchange, activeTicker.marketType, chartTf);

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
              onClick={() => setLeg('buy')}
              className={`px-1.5 py-0.5 rounded cursor-pointer font-semibold ${
                leg === 'buy' ? 'bg-bid/20 text-bid' : 'text-muted hover:text-main'
              }`}
            >
              {i18n('arb.charts.buyLeg')}: {EXCHANGE_LABELS[opp.buy.exchange]}
            </button>
            <button
              type="button"
              onClick={() => setLeg('sell')}
              className={`px-1.5 py-0.5 rounded cursor-pointer font-semibold ${
                leg === 'sell' ? 'bg-ask/20 text-ask' : 'text-muted hover:text-main'
              }`}
            >
              {i18n('arb.charts.sellLeg')}: {EXCHANGE_LABELS[opp.sell.exchange]}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
          <span className="px-1.5 py-0.5 rounded bg-bid/15 text-bid font-bold text-[10px]">
            +{opp.spreadPct.toFixed(2)}%
          </span>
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

      <CandlestickChart
        candles={candles}
        symbolWalls={[]}
        chartTimeframe={chartTf}
        ticker={activeTicker}
        height={chartHeight}
        compact
      />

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
