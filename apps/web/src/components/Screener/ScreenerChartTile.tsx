'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Star, ExternalLink, Radar, Ban, Copy, Check } from 'lucide-react';
import type { Candle, DetectedWall, MarketTicker, ExchangeId, MarketType, Timeframe } from '@/types/index';
import type { WallSummary } from './ScreenerTable';
import { CandlestickChart, computeNatrPercent } from '@/components/Focus/CandlestickChart';
import { fetchCandles, getCachedCandles } from '@/lib/api-market';

const EMPTY_WALLS: DetectedWall[] = [];
import { formatPrice, formatSignedPercent, formatVolume, formatAmount } from '@/lib/format';
import { getExchangeTerminalUrl, getTradingViewUrl } from '@/lib/terminalLinks';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

interface ScreenerChartTileProps {
  ticker: MarketTicker;
  tileKey: string;
  tileIndex: number;
  timeframe: Timeframe;
  changeTf: Timeframe;
  volTf: Timeframe;
  chartHeight: number;
  isWatchlisted: boolean;
  wallData: WallSummary | undefined;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol: (symbol: string) => void;
  onOpenWhales: (symbol: string) => void;
  onHoverCoinEnter?: (ticker: MarketTicker, index: number) => void;
  onHoverCoinLeave?: (key: string) => void;
}

export const ScreenerChartTile: React.FC<ScreenerChartTileProps> = React.memo(({
  ticker,
  tileKey,
  tileIndex,
  timeframe,
  changeTf,
  volTf,
  chartHeight,
  isWatchlisted,
  wallData,
  onSelectSymbol,
  onToggleWatchlist,
  onBlacklistSymbol,
  onOpenWhales,
  onHoverCoinEnter,
  onHoverCoinLeave,
}) => {
  const { t } = useI18n();
  const tileRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(tileIndex < 16);
  const [candles, setCandles] = useState<Candle[]>(
    () => getCachedCandles(ticker.symbol, ticker.exchange, ticker.marketType, timeframe, 80) ?? [],
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isNearViewport) return;
    const el = tileRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsNearViewport(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isNearViewport]);

  useEffect(() => {
    if (!isNearViewport) return;
    let cancelled = false;
    let retryTimer: number | null = null;

    const cached = getCachedCandles(ticker.symbol, ticker.exchange, ticker.marketType, timeframe, 80);
    if (cached && cached.length >= 2) {
      setCandles(cached);
    } else {
      setCandles([]);
    }

    const load = (attempt: number) => {
      fetchCandles(ticker.symbol, ticker.exchange, ticker.marketType, timeframe, 80)
        .then((data) => {
          if (cancelled) return;
          if (data.length > 0) {
            setCandles(data);
          } else if (attempt < 5) {
            const delay = Math.min(15_000, 2000 * Math.pow(2, attempt));
            retryTimer = window.setTimeout(() => load(attempt + 1), delay);
          }
        })
        .catch(() => {
          if (!cancelled && attempt < 5) {
            const delay = Math.min(15_000, 2000 * Math.pow(2, attempt));
            retryTimer = window.setTimeout(() => load(attempt + 1), delay);
          }
        });
    };

    if (!cached || cached.length < 2) {
      load(0);
    }

    // Periodically refresh candles so closed bars & volumes stay in sync with the exchange.
    const refreshMs = timeframe === '1m' ? 25_000 : timeframe === '5m' ? 50_000 : 95_000;
    const refreshTimer = window.setInterval(() => {
      if (!cancelled && (typeof document === 'undefined' || !document.hidden)) {
        load(2);
      }
    }, refreshMs);

    return () => {
      cancelled = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      window.clearInterval(refreshTimer);
    };
  }, [isNearViewport, ticker.symbol, ticker.exchange, ticker.marketType, timeframe]);

  const natrPct = useMemo(() => computeNatrPercent(candles, 14) ?? ticker.natr ?? null, [candles, ticker.natr]);
  const tfChange = ticker.changesByTimeframe?.[changeTf] ?? 0;
  const tfVol = ticker.volumesByTimeframe?.[volTf] ?? 0;
  const isPositive = tfChange >= 0;
  const shortSymbol = ticker.symbol.replace(/(-USDT-SWAP|-USD-SWAP|-SWAP|_USDT|-USDT|USDT)$/i, '') || ticker.symbol;

  const handleCopySymbol = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(shortSymbol).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div
      ref={tileRef}
      onMouseEnter={() => onHoverCoinEnter?.(ticker, tileIndex)}
      onMouseLeave={() => onHoverCoinLeave?.(tileKey)}
      className="bg-[#070A0F] border border-divider/90 hover:border-accent/40 rounded-md overflow-hidden flex flex-col transition-colors duration-150"
    >
      <div className="px-2 py-1 bg-[#0B0F17] border-b border-divider/80 flex items-center justify-between gap-1.5 text-[11px] min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
          <button
            type="button"
            onClick={() => onToggleWatchlist(ticker.symbol, ticker.exchange, ticker.marketType)}
            className="text-muted hover:text-[#F0B90B] cursor-pointer shrink-0"
            title={isWatchlisted ? t('screener.row.removeWatchlist') : t('screener.row.addWatchlist')}
          >
            <Star size={11} className={isWatchlisted ? 'fill-[#F0B90B] text-[#F0B90B]' : ''} />
          </button>
          <button
            type="button"
            onClick={() => onSelectSymbol(ticker.symbol, ticker.exchange, ticker.marketType)}
            className="font-bold text-white hover:text-accent cursor-pointer shrink-0 text-left whitespace-nowrap"
            title={`${ticker.symbol} · ${EXCHANGE_LABELS[ticker.exchange] || ticker.exchange} ${ticker.marketType}`}
          >
            {shortSymbol}
          </button>
          <button
            type="button"
            onClick={handleCopySymbol}
            className={`p-0.5 rounded cursor-pointer shrink-0 transition ${
              copied ? 'text-bid' : 'text-muted hover:text-white hover:bg-white/[0.06]'
            }`}
            title={copied ? t('screener.charts.copied', { symbol: shortSymbol }) : t('screener.charts.copy', { symbol: shortSymbol })}
            aria-label={t('screener.charts.copy', { symbol: shortSymbol })}
          >
            {copied ? <Check size={11} /> : <Copy size={11} />}
          </button>
          <Badge tone="neutral" bordered size="sm" className="hidden 2xl:inline-flex shrink-0 !px-1 !py-0.5 !text-[9px] uppercase text-main">
            {(EXCHANGE_LABELS[ticker.exchange] || ticker.exchange).slice(0, 3)}
          </Badge>
          <Badge
            tone={ticker.marketType === 'FUTURES' ? 'purple' : 'sky'}
            bordered
            size="sm"
            className="hidden 2xl:inline-flex shrink-0 !px-1 !py-0.5 !text-[9px]"
          >
            {ticker.marketType === 'FUTURES' ? 'F' : 'S'}
          </Badge>
        </div>

        <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums">
          <Badge tone={isPositive ? 'green' : 'red'} size="sm">
            {formatSignedPercent(tfChange)}
          </Badge>
          {natrPct !== null && (
            <span
              className="inline-flex items-center px-1 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[9px] text-[#BCEFFF] whitespace-nowrap"
              title={`${t('screener.charts.natrTitle')}: ${natrPct.toFixed(2)}%`}
            >
              N {natrPct.toFixed(1)}%
            </span>
          )}
          <a
            href={getTradingViewUrl(ticker.exchange, ticker.symbol, ticker.marketType)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="px-1 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.12] text-[9px] font-mono font-bold text-slate-300 hover:text-white border border-white/[0.08] transition"
            title="TradingView"
          >
            TV
          </a>
          <a
            href={getExchangeTerminalUrl(ticker.exchange, ticker.symbol, ticker.marketType)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="px-1 py-0.5 rounded bg-bid/10 hover:bg-bid/25 text-[9px] font-mono font-bold text-bid border border-bid/30 transition"
            title={`Trade on ${EXCHANGE_LABELS[ticker.exchange] || ticker.exchange}`}
          >
            EX
          </a>
          <button
            type="button"
            onClick={() => onOpenWhales(ticker.symbol)}
            className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded border cursor-pointer transition text-[9px] font-mono font-bold ${
              ticker.whaleActivity
                ? ticker.whaleActivity.dominantSide === 'BUY'
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/25'
                  : 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/40 hover:bg-fuchsia-500/25'
                : 'bg-surface/80 hover:bg-accent/20 text-accent border-divider/80 hover:border-accent/50'
            }`}
            title={
              ticker.whaleActivity
                ? `Hyperliquid Whale: max $${formatVolume(ticker.whaleActivity.maxTradeUsd)} ${ticker.whaleActivity.dominantSide}`
                : t('screener.charts.traceWhales')
            }
          >
            <Radar size={10} />
            {ticker.whaleActivity && <span>${formatVolume(ticker.whaleActivity.maxTradeUsd)}</span>}
          </button>
          <button
            type="button"
            onClick={() => onBlacklistSymbol(ticker.symbol)}
            className="p-0.5 rounded hover:bg-ask/20 text-muted hover:text-ask border border-transparent hover:border-ask/50 cursor-pointer transition"
            title={t('screener.charts.blacklistTitle', { symbol: ticker.symbol })}
            aria-label={t('screener.charts.blacklistAria', { symbol: ticker.symbol })}
          >
            <Ban size={11} />
          </button>
          <button
            type="button"
            onClick={() => onSelectSymbol(ticker.symbol, ticker.exchange, ticker.marketType)}
            className="p-0.5 rounded hover:bg-surface text-muted hover:text-white cursor-pointer transition"
            title={t('screener.charts.openFocus')}
          >
            <ExternalLink size={11} />
          </button>
        </div>
      </div>

      <CandlestickChart
        candles={candles}
        symbolWalls={wallData?.walls ?? EMPTY_WALLS}
        chartTimeframe={timeframe}
        ticker={ticker}
        height={chartHeight}
        compact
      />

      <div className="px-2 py-1 bg-[#0A0E15] flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-muted">
        <span className="truncate">
          <span className="text-white font-semibold">${formatPrice(ticker.lastPrice)}</span>
          <span className="mx-1.5 text-white/15">·</span>
          {t('screener.charts.volPrefix')} <span className="text-main font-semibold">${formatVolume(tfVol)}</span>
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {ticker.fundingRate !== undefined && (
            <span>
              {t('screener.charts.frPrefix')}{' '}
              <span className={ticker.fundingRate >= 0 ? 'text-bid font-semibold' : 'text-ask font-semibold'}>
                {`${ticker.fundingRate >= 0 ? '+' : ''}${(ticker.fundingRate * 100).toFixed(3)}%`}
              </span>
            </span>
          )}
          {ticker.spreadPercent !== undefined && (
            <span className="hidden sm:inline">
              {t('screener.charts.sprPrefix')} <span className="text-main">{formatAmount(ticker.spreadPercent, 2)}%</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
});

ScreenerChartTile.displayName = 'ScreenerChartTile';
