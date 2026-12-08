import React from 'react';
import { useI18n } from '@/i18n';
import { TerminalDashboardSidebar } from './TerminalDashboardSidebar';
import { CANDLES, OVERVIEW_PAIRS, type Timeframe } from './terminalPreviewData';

interface TerminalDashboardTabProps {
  timeframe: Timeframe;
  onSelectTimeframe: (tf: Timeframe) => void;
}

export function TerminalDashboardTab({
  timeframe,
  onSelectTimeframe,
}: TerminalDashboardTabProps) {
  const { tr } = useI18n();
  const candles = CANDLES[timeframe];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-8 flex flex-col gap-4">
        <div className="rounded-2xl bg-[#0B101B]/85 border border-white/[0.06] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <div className="text-[11px] font-medium text-slate-400">
                {tr('Performance · L2 Depth Overlay', 'Динамика · Наложение глубины L2')}
              </div>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-tight tabular-nums">
                  $96,428.50
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#24C4E8]/15 border border-[#24C4E8]/30 text-[11px] font-mono font-semibold text-[#24C4E8]">
                  +4.82%
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-400">
                <span className="px-1.5 py-0.5 rounded bg-[#168FD6]/20 border border-[#168FD6]/35 text-[#BCEFFF] font-semibold">
                  BINANCE PERP
                </span>
                <span>
                  {tr('Open', 'Откр.')} <span className="text-slate-200">$92,140</span>
                </span>
                <span>
                  {tr('High', 'Макс.')} <span className="text-[#BCEFFF]">$96,890</span>
                </span>
                <span>
                  {tr('Bid Wall', 'Стена Bid')}{' '}
                  <span className="text-[#24C4E8]">$6.42M</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-[#050810] border border-white/[0.07] rounded-lg p-0.5">
              {(Object.keys(CANDLES) as Timeframe[]).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => onSelectTimeframe(tf)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-all cursor-pointer ${
                    timeframe === tf
                      ? 'bg-white/[0.1] text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-300'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="relative h-[195px] w-full mt-2">
            <svg
              viewBox="0 0 470 155"
              className="w-full h-full overflow-visible"
              preserveAspectRatio="none"
            >
              {[25, 60, 95, 130].map((gy) => (
                <line
                  key={gy}
                  x1="0"
                  y1={gy}
                  x2="470"
                  y2={gy}
                  stroke="rgba(255,255,255,0.045)"
                  strokeDasharray="3 5"
                />
              ))}

              <rect
                x="0"
                y="112"
                width="470"
                height="14"
                fill="rgba(36,196,232,0.09)"
              />
              <line
                x1="0"
                y1="119"
                x2="470"
                y2="119"
                stroke="rgba(36,196,232,0.45)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {candles.map((c, idx) => {
                const top = Math.min(c.o, c.c);
                const bodyH = Math.max(Math.abs(c.c - c.o), 3);
                const color = c.bull ? '#24C4E8' : '#2455C3';
                return (
                  <g key={idx}>
                    <line
                      x1={c.x}
                      y1={c.h}
                      x2={c.x}
                      y2={c.l}
                      stroke={c.bull ? '#BCEFFF' : '#168FD6'}
                      strokeOpacity={c.bull ? 0.78 : 0.55}
                      strokeWidth="1.3"
                    />
                    <rect
                      x={c.x - 3.6}
                      y={top}
                      width="7.2"
                      height={bodyH}
                      rx="1.5"
                      fill={color}
                      fillOpacity={c.bull ? 0.95 : 0.85}
                    />
                  </g>
                );
              })}
            </svg>

            <div className="absolute top-3 right-2 px-2.5 py-0.5 rounded-md bg-[#168FD6]/25 border border-[#24C4E8]/40 backdrop-blur-md text-[10px] font-mono font-semibold text-[#BCEFFF]">
              $96,428.50
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>08:00</span>
            <span>10:00</span>
            <span>12:00</span>
            <span>14:00</span>
            <span>16:00</span>
            <span className="text-[#24C4E8]">LIVE</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-2xl bg-[#0B101B]/85 border border-white/[0.06] p-3.5">
            <div className="text-[11px] font-semibold text-slate-200 mb-2.5">
              {tr('Market & Overview', 'Обзор рынка')}
            </div>
            <div className="space-y-2 font-mono text-[11px]">
              {OVERVIEW_PAIRS.map((p) => (
                <div
                  key={p.sym}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-1.5 text-slate-200 font-medium">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: p.dot }}
                    />
                    {p.sym}
                  </span>
                  <span className={p.up ? 'text-[#24C4E8]' : 'text-slate-400'}>
                    {p.chg}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B101B]/85 border border-white/[0.06] p-3.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white">
                  Ethereum USDT
                </span>
                <span className="text-[10px] font-mono text-[#24C4E8]">
                  +5.14%
                </span>
              </div>
              <div className="mt-1 text-base font-bold font-mono text-white">
                $3,642.80
              </div>
            </div>
            <svg viewBox="0 0 140 42" className="w-full h-11 mt-2">
              <defs>
                <linearGradient id="ethMini" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#24C4E8" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#173D9A" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M 0 34 L 22 28 L 42 32 L 66 18 L 88 22 L 114 10 L 140 6 L 140 42 L 0 42 Z"
                fill="url(#ethMini)"
              />
              <path
                d="M 0 34 L 22 28 L 42 32 L 66 18 L 88 22 L 114 10 L 140 6"
                fill="none"
                stroke="#24C4E8"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="rounded-2xl bg-[#0B101B]/85 border border-white/[0.06] p-3.5 flex flex-col justify-between">
            <div>
              <div className="text-[11px] text-slate-400">
                {tr('Tracked Liquidity', 'Отслеживаемая ликвидность')}
              </div>
              <div className="mt-1 text-base font-bold font-mono text-white">
                $48,620,450
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-[#24C4E8]">68% BID</span>
                <span className="text-slate-400">32% ASK</span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden flex">
                <div className="h-full w-[68%] bg-gradient-to-r from-[#2455C3] via-[#168FD6] to-[#24C4E8]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <TerminalDashboardSidebar />
    </div>
  );
}
