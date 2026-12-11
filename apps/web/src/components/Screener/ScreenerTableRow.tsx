'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Star, Ban, Copy, Check } from 'lucide-react';
import type { ExchangeId, MarketTicker, MarketType, Timeframe } from '@/types/index';
import { formatPrice, formatSignedPercent, formatVolume, formatAmount } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { MiniSparkline } from './MiniSparkline';
import { useI18n } from '@/i18n';
import { getSymbolAvatar, type VisibleColumns, type WallSummary } from './screenerTableUtils';
import type { OtherVenueBadge } from './useScreenerLookups';

const SHORT_EXCHANGE: Record<string, string> = {
  BINANCE: 'BIN',
  BYBIT: 'BYB',
  OKX: 'OKX',
  BITGET: 'BGT',
  MEXC: 'MXC',
  GATE: 'GAT',
  KUCOIN: 'KUC',
  BINGX: 'BGX',
  HYPERLIQUID: 'HYP',
  KRAKEN: 'KRK',
  ASTERDEX: 'AST',
  LIGHTER: 'LGT',
};

export interface ScreenerTableRowProps {
  ticker: MarketTicker;
  rowKey: string;
  rowIndex: number;
  changeTf: Timeframe;
  volumeTf: Timeframe;
  oiTf: Timeframe;
  compactMode?: boolean;
  allVenues?: OtherVenueBadge[];
  isWatchlisted: boolean;
  wallData: WallSummary | undefined;
  signalColor: 'green' | 'red' | 'yellow' | null;
  highlightRows: boolean;
  ignoreTickerMs: number;
  visibleColumns: VisibleColumns;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol: (symbol: string) => void;
  onHoverCoinEnter?: (ticker: MarketTicker, index: number) => void;
  onHoverCoinLeave?: (key: string) => void;
  style?: React.CSSProperties;
}

export const ScreenerTableRow = React.memo(({
  ticker,
  rowKey,
  rowIndex,
  changeTf,
  volumeTf,
  oiTf,
  compactMode = false,
  allVenues,
  isWatchlisted,
  wallData,
  signalColor,
  highlightRows,
  ignoreTickerMs,
  visibleColumns,
  onSelectSymbol,
  onToggleWatchlist,
  onBlacklistSymbol,
  onHoverCoinEnter,
  onHoverCoinLeave,
  style,
}: ScreenerTableRowProps) => {
  const { t } = useI18n();
  const trRef = useRef<HTMLTableRowElement>(null);
  const prevPrice = useRef(ticker.lastPrice);
  const lastFlashAt = useRef(0);
  const [copied, setCopied] = useState(false);

  const shortSymbol =
    ticker.baseAsset ||
    ticker.symbol.replace(/(-USDT-SWAP|-USD-SWAP|-SWAP|_USDT|-USDT|USDT)$/i, '') ||
    ticker.symbol;

  const handleCopySymbol = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(shortSymbol).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  useEffect(() => {
    const prev = prevPrice.current;
    prevPrice.current = ticker.lastPrice;
    if (!highlightRows) return;
    const now = Date.now();
    if (ignoreTickerMs > 0 && now - lastFlashAt.current < ignoreTickerMs) return;
    const el = trRef.current;
    if (!el || typeof el.animate !== 'function') return;
    if (ticker.lastPrice > prev) {
      lastFlashAt.current = now;
      el.animate(
        [{ backgroundColor: 'rgba(14, 203, 129, 0.13)' }, { backgroundColor: 'transparent' }],
        { duration: 600, easing: 'ease-out' },
      );
    } else if (ticker.lastPrice < prev) {
      lastFlashAt.current = now;
      el.animate(
        [{ backgroundColor: 'rgba(246, 70, 93, 0.13)' }, { backgroundColor: 'transparent' }],
        { duration: 600, easing: 'ease-out' },
      );
    }
  }, [ticker.lastPrice, highlightRows, ignoreTickerMs]);

  const signalBg =
    signalColor === 'green'
      ? 'bg-bid/[0.045]'
      : signalColor === 'red'
        ? 'bg-ask/[0.05]'
        : signalColor === 'yellow'
          ? 'bg-amber-500/[0.05]'
          : '';

  const tfChange = ticker.changesByTimeframe?.[changeTf] ?? 0;
  const tfVolume = ticker.volumesByTimeframe?.[volumeTf] ?? (volumeTf === '1d' ? ticker.volumeUsd : 0);
  const oiChg = ticker.oiChangesByTimeframe?.[oiTf];
  const isPositive = tfChange >= 0;
  const avatar = getSymbolAvatar(ticker.symbol);
  const totalWalls = wallData ? wallData.bidWalls + wallData.askWalls : 0;
  const primaryWall = wallData?.walls[0];
  const otherVenues = allVenues
    ? allVenues.filter((v) => !(v.exchange === ticker.exchange && v.marketType === ticker.marketType))
    : [];
  const py = compactMode ? 'py-1' : 'py-3';

  return (
    <tr
      ref={trRef}
      style={style}
      onClick={() => onSelectSymbol(ticker.symbol, ticker.exchange, ticker.marketType)}
      onMouseEnter={() => onHoverCoinEnter?.(ticker, rowIndex)}
      onMouseLeave={() => onHoverCoinLeave?.(rowKey)}
      className={`cursor-pointer group ${signalBg} hover:bg-white/[0.035] transition-colors duration-150 ${compactMode ? 'text-[12px]' : ''}`}
    >
      <td
        className={`${py} px-3 text-center`}
        onClick={(e) => {
          e.stopPropagation();
          onToggleWatchlist(ticker.symbol, ticker.exchange, ticker.marketType);
        }}
      >
        <button
          className="text-slate-500 hover:text-[#F0B90B] transition-colors cursor-pointer"
          title={isWatchlisted ? t('screener.row.removeWatchlist') : t('screener.row.addWatchlist')}
        >
          <Star size={compactMode ? 12 : 14} className={isWatchlisted ? 'fill-[#F0B90B] text-[#F0B90B]' : 'text-slate-500'} />
        </button>
      </td>

      <td className={`${py} px-4 font-sans`}>
        <div className="flex items-center gap-2.5">
          {!compactMode && (
            <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-[11px] font-semibold shrink-0 tracking-tight">
              <span className={avatar.text}>{avatar.label}</span>
            </div>
          )}
          <div className="min-w-0">
            <div className={`${compactMode ? 'text-[12px]' : 'text-[13px]'} font-semibold text-slate-100 group-hover:text-accent transition-colors flex items-center gap-1.5`}>
              <span className="font-semibold tracking-tight text-slate-100 truncate">{ticker.symbol}</span>
              <button
                type="button"
                onClick={handleCopySymbol}
                className={`p-0.5 rounded cursor-pointer shrink-0 transition ${
                  copied ? 'text-bid' : 'text-slate-500 hover:text-white hover:bg-white/[0.06]'
                }`}
                title={copied ? t('screener.charts.copied', { symbol: shortSymbol }) : t('screener.charts.copy', { symbol: shortSymbol })}
                aria-label={t('screener.charts.copy', { symbol: shortSymbol })}
              >
                {copied ? <Check size={11} /> : <Copy size={11} />}
              </button>
              <Badge tone={ticker.marketType === 'FUTURES' ? 'purple' : 'sky'} className="uppercase">
                {ticker.marketType === 'FUTURES' ? t('search.perp') : t('search.spot')}
              </Badge>
              {compactMode && (
                <span className="text-[10px] text-slate-500 font-medium">{SHORT_EXCHANGE[ticker.exchange] || ticker.exchange}</span>
              )}
            </div>
            {!compactMode && (
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">{ticker.exchange}</div>
            )}
          </div>
        </div>
      </td>

      <td className={`${py} px-2.5 hidden lg:table-cell`}>
        {otherVenues.length > 0 ? (
          <div className={`flex items-center gap-1 ${compactMode ? 'flex-nowrap overflow-hidden max-w-[210px]' : 'flex-wrap max-w-[190px]'}`}>
            {otherVenues.slice(0, 4).map((v) => (
              <span
                key={`${v.exchange}:${v.marketType}`}
                title={`${v.exchange} ${v.marketType}`}
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold leading-none border ${
                  v.marketType === 'FUTURES'
                    ? 'bg-purple-500/10 text-purple-300 border-purple-500/25'
                    : 'bg-sky-500/10 text-sky-300 border-sky-500/25'
                }`}
              >
                {SHORT_EXCHANGE[v.exchange] || v.exchange.slice(0, 3)}
                <span className="opacity-70">{v.marketType === 'FUTURES' ? 'F' : 'S'}</span>
              </span>
            ))}
            {otherVenues.length > 4 && (
              <span
                title={otherVenues.slice(4).map((v) => `${v.exchange} ${v.marketType}`).join(', ')}
                className="text-[10px] text-slate-500 font-mono"
              >
                +{otherVenues.length - 4}
              </span>
            )}
          </div>
        ) : (
          <span className="text-slate-600 text-[11px]">—</span>
        )}
      </td>

      {(visibleColumns.price ?? true) && (
        <td className={`${py} px-3.5 text-right`}>
          <div className={`font-semibold ${compactMode ? 'text-[12px]' : 'text-[13px]'} text-slate-100 tabular-nums`}>{`$${formatPrice(ticker.lastPrice)}`}</div>
          {!compactMode && ticker.marketType === 'FUTURES' && ticker.markPrice && (
            <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
              {t('screener.row.markPrice', { price: `$${formatPrice(ticker.markPrice)}` })}
            </div>
          )}
        </td>
      )}

      {(visibleColumns.change ?? true) && (
        <td className={`${py} px-3.5 text-right`}>
          <Badge tone={isPositive ? 'green' : 'red'} size={compactMode ? 'sm' : 'md'} className="tabular-nums rounded-md px-2 py-0.5">
            {formatSignedPercent(tfChange)}
          </Badge>
        </td>
      )}

      {(visibleColumns.chart ?? true) && (
        <td className={`${compactMode ? 'py-1' : 'py-2.5'} px-3 hidden md:table-cell`}>
          <div className="flex justify-center">
            <MiniSparkline ticker={ticker} width={compactMode ? 72 : 92} height={compactMode ? 20 : 28} isPositive={isPositive} />
          </div>
        </td>
      )}

      {(visibleColumns.volume ?? true) && (
        <td className={`${py} px-4 text-right hidden sm:table-cell text-slate-200 font-medium ${compactMode ? 'text-[12px]' : 'text-[13px]'} tabular-nums`}>
          {`$${formatVolume(tfVolume)}`}
        </td>
      )}

      {(visibleColumns.spread ?? true) && (
        <td className={`${py} px-3.5 text-right hidden lg:table-cell tabular-nums ${compactMode ? 'text-[12px]' : 'text-[13px]'}`}>
          {ticker.spreadPercent !== undefined ? (
            <span className={ticker.spreadPercent > 0.3 ? 'text-amber-400 font-semibold' : 'text-slate-300'}>
              {`${formatAmount(ticker.spreadPercent, 3)}%`}
            </span>
          ) : (
            <span className="text-slate-600 text-xs">--</span>
          )}
        </td>
      )}

      {(visibleColumns.funding ?? true) && (
        <td className={`${py} px-3.5 text-right hidden lg:table-cell tabular-nums ${compactMode ? 'text-[12px]' : 'text-[13px]'}`}>
          {ticker.fundingRate !== undefined ? (
            (() => {
              const pct = ticker.fundingRate * 100;
              const isExtreme = Math.abs(pct) >= 0.05;
              const cls =
                pct > 0
                  ? isExtreme ? 'text-bid font-semibold' : 'text-bid/90'
                  : pct < 0
                    ? isExtreme ? 'text-ask font-semibold' : 'text-ask/90'
                    : 'text-slate-500';
              return <span className={cls}>{`${pct >= 0 ? '+' : ''}${pct.toFixed(4)}%`}</span>;
            })()
          ) : (
            <span className="text-slate-600 text-xs">--</span>
          )}
        </td>
      )}

      {(visibleColumns.oi ?? true) && (
        <td className={`${py} px-3.5 text-right hidden xl:table-cell tabular-nums`}>
          {ticker.openInterest !== undefined && ticker.openInterest > 0 ? (
            <div>
              <div className={`text-slate-200 font-medium ${compactMode ? 'text-[12px]' : 'text-[13px]'}`}>{`$${formatVolume(ticker.openInterest)}`}</div>
              {!compactMode && oiChg !== undefined && (
                <div className={`text-[11px] font-medium mt-0.5 ${oiChg >= 0 ? 'text-bid' : 'text-ask'}`}>
                  {formatSignedPercent(oiChg)}
                </div>
              )}
            </div>
          ) : (
            <span className="text-slate-600 text-xs">--</span>
          )}
        </td>
      )}

      {(visibleColumns.walls ?? true) && (
        <td className={`${py} px-4 text-center`}>
          {totalWalls > 0 ? (
            <Badge
              tone={primaryWall?.state === 'FORMING' ? 'yellow' : primaryWall?.side === 'BID' ? 'green' : 'red'}
              size="md"
              className="gap-1.5 uppercase tracking-wide rounded-md"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {primaryWall?.state === 'FORMING'
                ? t('screener.row.wallForming')
                : primaryWall?.side === 'BID'
                  ? t('screener.row.wallBid')
                  : t('screener.row.wallAsk')}
            </Badge>
          ) : (
            <span className="text-xs text-slate-600">--</span>
          )}
        </td>
      )}

      {(visibleColumns.blacklist ?? true) && (
        <td className={`${py} px-3 text-center`}>
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBlacklistSymbol(ticker.symbol);
              }}
              title={t('screener.row.hideSymbol', { symbol: ticker.symbol })}
              aria-label={t('screener.row.hideSymbolAria', { symbol: ticker.symbol })}
              className={`opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center ${compactMode ? 'w-6 h-6' : 'w-7 h-7'} rounded-md bg-white/[0.04] border border-white/[0.08] text-slate-400 hover:bg-ask/15 hover:border-ask/40 hover:text-ask transition-all cursor-pointer`}
            >
              <Ban size={compactMode ? 11 : 13} />
            </button>
          </div>
        </td>
      )}
    </tr>
  );
});

ScreenerTableRow.displayName = 'ScreenerTableRow';
