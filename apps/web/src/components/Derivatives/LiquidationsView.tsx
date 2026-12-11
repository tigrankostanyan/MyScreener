'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Pause, Play, Volume2, VolumeX, Copy, Check, Search } from 'lucide-react';
import type { ExchangeId, LiquidationEvent, LiquidationSummary, MarketType } from '@/types/index';
import { fetchLiquidations } from '@/lib/api-market';
import { apiUrl } from '@/lib/api-core';
import { formatPrice, formatVolume } from '@/lib/format';
import { getExchangeTerminalUrl, getTradingViewUrl } from '@/lib/terminalLinks';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

interface LiquidationsViewProps {
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
}

const MIN_USD_PRESETS = [
  { label: 'All', value: 0 },
  { label: '$5K+', value: 5_000 },
  { label: '$25K+', value: 25_000 },
  { label: '$100K+', value: 100_000 },
  { label: '$500K+', value: 500_000 },
] as const;

function playLiqPing(isLong: boolean, isMega: boolean): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isMega ? 'triangle' : 'sine';
    osc.frequency.value = isLong ? (isMega ? 320 : 440) : (isMega ? 780 : 620);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isMega ? 0.35 : 0.16));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (isMega ? 0.36 : 0.17));
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 450);
  } catch {
  }
}

export const LiquidationsView: React.FC<LiquidationsViewProps> = React.memo(({ onSelectSymbol }) => {
  const [events, setEvents] = useState<LiquidationEvent[]>([]);
  const [summary, setSummary] = useState<LiquidationSummary>({
    total5mUsd: 0,
    long5mUsd: 0,
    short5mUsd: 0,
    total1hUsd: 0,
    long1hUsd: 0,
    short1hUsd: 0,
    count5m: 0,
    count1h: 0,
    topSymbols: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [sideFilter, setSideFilter] = useState<'ALL' | 'LONG' | 'SHORT'>('ALL');
  const [exchangeFilter, setExchangeFilter] = useState<'ALL' | 'BINANCE' | 'BYBIT'>('ALL');
  const [minUsd, setMinUsd] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const loadSnapshot = useCallback(async () => {
    try {
      const res = await fetchLiquidations({ limit: 200 });
      setEvents(res.events);
      setSummary(res.summary);
    } catch {
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
    const refreshTimer = window.setInterval(() => {
      if (!isPausedRef.current && !document.hidden) {
        void loadSnapshot();
      }
    }, 10_000);

    let es: EventSource | null = null;
    try {
      es = new EventSource(apiUrl('/api/realtime/stream?delta=1&skipSnapshot=1'), { withCredentials: true });
      es.addEventListener('liquidation', (ev) => {
        if (isPausedRef.current) return;
        try {
          const item = JSON.parse((ev as MessageEvent).data) as LiquidationEvent;
          if (!item || !item.id) return;
          setEvents((prev) => {
            if (prev.length > 0 && prev[0].id === item.id) return prev;
            return [item, ...prev].slice(0, 250);
          });
          setSummary((prev) => ({
            ...prev,
            total5mUsd: Math.round(prev.total5mUsd + item.usdVolume),
            long5mUsd: Math.round(prev.long5mUsd + (item.side === 'LONG' ? item.usdVolume : 0)),
            short5mUsd: Math.round(prev.short5mUsd + (item.side === 'SHORT' ? item.usdVolume : 0)),
            total1hUsd: Math.round(prev.total1hUsd + item.usdVolume),
            long1hUsd: Math.round(prev.long1hUsd + (item.side === 'LONG' ? item.usdVolume : 0)),
            short1hUsd: Math.round(prev.short1hUsd + (item.side === 'SHORT' ? item.usdVolume : 0)),
            count5m: prev.count5m + 1,
            count1h: prev.count1h + 1,
          }));
          if (soundEnabledRef.current && item.usdVolume >= 50_000) {
            playLiqPing(item.side === 'LONG', item.usdVolume >= 250_000);
          }
        } catch {
        }
      });
    } catch {
    }

    return () => {
      window.clearInterval(refreshTimer);
      es?.close();
    };
  }, [loadSnapshot]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();
    return events.filter((e) => {
      if (e.usdVolume < minUsd) return false;
      if (sideFilter !== 'ALL' && e.side !== sideFilter) return false;
      if (exchangeFilter !== 'ALL' && e.exchange !== exchangeFilter) return false;
      if (q && !e.symbol.includes(q) && !e.baseAsset.includes(q)) return false;
      return true;
    });
  }, [events, minUsd, sideFilter, exchangeFilter, searchQuery]);

  const long5mPct = summary.total5mUsd > 0 ? Math.round((summary.long5mUsd / summary.total5mUsd) * 100) : 50;
  const long1hPct = summary.total1hUsd > 0 ? Math.round((summary.long1hUsd / summary.total1hUsd) * 100) : 50;

  const handleCopy = (e: React.MouseEvent, id: string, base: string) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(base).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1200);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary text-xs">
      {/* Header & KPI Bar */}
      <div className="flex-none p-3.5 border-b border-divider bg-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-ask/15 border border-ask/35 flex items-center justify-center text-ask">
              <Flame size={16} />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                <span>Live Liquidations Feed</span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-bid/15 border border-bid/35 text-[10px] font-mono text-bid">
                  <span className={`w-1.5 h-1.5 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-bid animate-pulse'}`} />
                  {isPaused ? 'PAUSED' : 'REALTIME WS'}
                </span>
              </h1>
              <p className="text-[11px] text-muted">
                Real-time forced liquidations across Binance &amp; Bybit Futures (Long rekt = red, Short rekt = green)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition ${
                soundEnabled
                  ? 'bg-accent/15 text-accent border-accent/40'
                  : 'bg-primary text-muted hover:text-white border-divider'
              }`}
              title="Play audio alert on $50K+ liquidations"
            >
              {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              <span>Sound ($50K+)</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPaused((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition ${
                isPaused
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-primary text-muted hover:text-white border-divider'
              }`}
            >
              {isPaused ? <Play size={13} /> : <Pause size={13} />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono tabular-nums">
          <div className="p-2.5 rounded-lg bg-primary border border-divider/90 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-muted uppercase">
              <span>5m Liquidations</span>
              <span>{summary.count5m} events</span>
            </div>
            <div className="text-base font-bold text-white">${formatVolume(summary.total5mUsd)}</div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-ask">L: ${formatVolume(summary.long5mUsd)} ({long5mPct}%)</span>
              <span className="text-bid">S: ${formatVolume(summary.short5mUsd)} ({100 - long5mPct}%)</span>
            </div>
            <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-surface">
              <div className="bg-ask h-full transition-all" style={{ width: `${long5mPct}%` }} />
              <div className="bg-bid h-full transition-all" style={{ width: `${100 - long5mPct}%` }} />
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-primary border border-divider/90 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-muted uppercase">
              <span>1h Liquidations</span>
              <span>{summary.count1h} events</span>
            </div>
            <div className="text-base font-bold text-white">${formatVolume(summary.total1hUsd)}</div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-ask">L: ${formatVolume(summary.long1hUsd)} ({long1hPct}%)</span>
              <span className="text-bid">S: ${formatVolume(summary.short1hUsd)} ({100 - long1hPct}%)</span>
            </div>
            <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-surface">
              <div className="bg-ask h-full transition-all" style={{ width: `${long1hPct}%` }} />
              <div className="bg-bid h-full transition-all" style={{ width: `${100 - long1hPct}%` }} />
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-primary border border-divider/90 sm:col-span-2 space-y-1.5">
            <div className="text-[10px] text-muted uppercase">Top Rekt Coins (1h) — Click to filter</div>
            <div className="flex flex-wrap gap-1.5">
              {summary.topSymbols.length === 0 ? (
                <span className="text-[11px] text-slate-500">Collecting live liquidation stream...</span>
              ) : (
                summary.topSymbols.map((s) => {
                  const active = searchQuery.trim().toUpperCase() === s.baseAsset;
                  const longDom = s.longUsd >= s.shortUsd;
                  return (
                    <button
                      key={s.baseAsset}
                      type="button"
                      onClick={() => setSearchQuery(active ? '' : s.baseAsset)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer transition ${
                        active
                          ? 'bg-accent/20 text-accent border-accent/50'
                          : longDom
                            ? 'bg-ask/10 text-slate-100 border-ask/30 hover:border-ask/60'
                            : 'bg-bid/10 text-slate-100 border-bid/30 hover:border-bid/60'
                      }`}
                    >
                      <span>{s.baseAsset}</span>
                      <span className={longDom ? 'text-ask' : 'text-bid'}>${formatVolume(s.totalUsd)}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter coin (BTC, SOL...)"
                className="bg-primary border border-divider rounded-md pl-7 pr-2.5 py-1 text-xs text-white placeholder:text-slate-500 outline-none focus:border-accent w-44"
              />
            </div>

            <div className="flex items-center bg-primary rounded-md border border-divider p-0.5">
              {(['ALL', 'LONG', 'SHORT'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSideFilter(s)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition ${
                    sideFilter === s
                      ? s === 'LONG'
                        ? 'bg-ask/20 text-ask'
                        : s === 'SHORT'
                          ? 'bg-bid/20 text-bid'
                          : 'bg-accent/20 text-accent'
                      : 'text-muted hover:text-white'
                  }`}
                >
                  {s === 'ALL' ? 'All Sides' : s === 'LONG' ? 'Long Rekt' : 'Short Rekt'}
                </button>
              ))}
            </div>

            <div className="flex items-center bg-primary rounded-md border border-divider p-0.5">
              {(['ALL', 'BINANCE', 'BYBIT'] as const).map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setExchangeFilter(ex)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition ${
                    exchangeFilter === ex ? 'bg-accent/20 text-accent' : 'text-muted hover:text-white'
                  }`}
                >
                  {ex === 'ALL' ? 'All Venues' : ex}
                </button>
              ))}
            </div>

            <div className="flex items-center bg-primary rounded-md border border-divider p-0.5">
              {MIN_USD_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setMinUsd(p.value)}
                  className={`px-2 py-1 rounded text-[11px] font-mono font-semibold cursor-pointer transition ${
                    minUsd === p.value ? 'bg-accent/20 text-accent' : 'text-muted hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] font-mono text-muted">
            Showing <strong className="text-white">{filteredEvents.length}</strong> events
          </div>
        </div>
      </div>

      {/* Live Liquidations Table */}
      <div className="flex-1 overflow-auto bg-card">
        {filteredEvents.length === 0 ? (
          <div className="h-full flex items-center justify-center p-8">
            <EmptyState
              message={
                isLoading
                  ? 'Connecting to live liquidation streams...'
                  : 'Waiting for forced liquidations matching your filters...'
              }
            />
          </div>
        ) : (
          <table className="w-full text-left border-collapse font-mono text-xs tabular-nums">
            <thead className="sticky top-0 z-10 bg-[#0E131D]/95 backdrop-blur-sm border-b border-white/[0.06] text-[11px] text-slate-400">
              <tr>
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3">Symbol</th>
                <th className="py-2.5 px-3">Exchange</th>
                <th className="py-2.5 px-3">Side</th>
                <th className="py-2.5 px-3 text-right">Price</th>
                <th className="py-2.5 px-3 text-right">Size (USD)</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filteredEvents.map((ev) => {
                const isLong = ev.side === 'LONG';
                const isMega = ev.usdVolume >= 100_000;
                const isLarge = ev.usdVolume >= 25_000;
                const rowBg = isMega
                  ? isLong
                    ? 'bg-ask/15 hover:bg-ask/20'
                    : 'bg-bid/15 hover:bg-bid/20'
                  : isLarge
                    ? isLong
                      ? 'bg-ask/[0.07] hover:bg-ask/[0.12]'
                      : 'bg-bid/[0.07] hover:bg-bid/[0.12]'
                    : 'hover:bg-white/[0.03]';
                return (
                  <tr
                    key={ev.id}
                    onClick={() => onSelectSymbol(ev.symbol, ev.exchange, 'FUTURES')}
                    className={`cursor-pointer transition-colors ${rowBg}`}
                  >
                    <td className="py-2 px-3 text-slate-400 whitespace-nowrap">
                      {new Date(ev.timestamp).toLocaleTimeString('en-US', { hour12: false })}
                    </td>
                    <td className="py-2 px-3 font-sans">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white">{ev.symbol}</span>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(e, ev.id, ev.baseAsset)}
                          className={`p-0.5 rounded cursor-pointer transition ${
                            copiedId === ev.id ? 'text-bid' : 'text-slate-500 hover:text-white'
                          }`}
                          title={`Copy ${ev.baseAsset}`}
                        >
                          {copiedId === ev.id ? <Check size={11} /> : <Copy size={11} />}
                        </button>
                        {isMega && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[9px] font-mono font-bold text-amber-300">
                            MEGA
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-3">
                      <Badge tone="neutral" size="sm">
                        {ev.exchange}
                      </Badge>
                    </td>
                    <td className="py-2 px-3">
                      <Badge tone={isLong ? 'red' : 'green'} size="sm">
                        {isLong ? 'LONG REKT' : 'SHORT REKT'}
                      </Badge>
                    </td>
                    <td className="py-2 px-3 text-right text-slate-200">${formatPrice(ev.price)}</td>
                    <td className={`py-2 px-3 text-right font-bold ${isLong ? 'text-ask' : 'text-bid'}`}>
                      ${formatVolume(ev.usdVolume)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <a
                          href={getTradingViewUrl(ev.exchange, ev.symbol, 'FUTURES')}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="px-1.5 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.12] text-[10px] font-bold text-slate-300 hover:text-white border border-white/[0.08]"
                        >
                          TV
                        </a>
                        <a
                          href={getExchangeTerminalUrl(ev.exchange, ev.symbol, 'FUTURES')}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="px-1.5 py-0.5 rounded bg-bid/10 hover:bg-bid/25 text-[10px] font-bold text-bid border border-bid/30"
                        >
                          EX
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
});

LiquidationsView.displayName = 'LiquidationsView';
