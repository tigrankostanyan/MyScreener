import React from 'react';
import { useI18n } from '@/i18n';
import { ACTIVITY_BARS } from './terminalPreviewData';

export function TerminalDashboardSidebar() {
  const { tr } = useI18n();

  return (
    <div className="lg:col-span-4 flex flex-col gap-4">
      <div className="rounded-2xl bg-[#0B101B]/85 border border-white/[0.06] p-4">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3">
          <span className="font-medium text-slate-200">
            {tr('Active Streams', 'Активные потоки')}
          </span>
          <span className="font-mono text-[#24C4E8]">10+ LIVE</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 text-center">
            <div className="w-7 h-7 mx-auto rounded-full bg-[#24C4E8]/15 border border-[#24C4E8]/40 flex items-center justify-center text-[10px] font-mono font-bold text-[#BCEFFF]">
              BN
            </div>
            <div className="mt-1.5 text-xs font-semibold text-white">
              Binance
            </div>
            <div className="text-[10px] text-slate-400">
              {tr('Spot & Perp', 'Спот и Perp')}
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 text-center">
            <div className="w-7 h-7 mx-auto rounded-full bg-[#168FD6]/18 border border-[#168FD6]/45 flex items-center justify-center text-[10px] font-mono font-bold text-[#24C4E8]">
              BY
            </div>
            <div className="mt-1.5 text-xs font-semibold text-white">
              Bybit
            </div>
            <div className="text-[10px] text-slate-400">
              {tr('L2 Depth', 'Стакан L2')}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl p-4 relative overflow-hidden border border-[#168FD6]/35 bg-gradient-to-br from-[#1171B2]/55 via-[#0B1E33] to-[#071522] shadow-[0_0_36px_rgba(22,143,214,0.20)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 w-48 h-48 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(36,196,232,0.24) 0%, rgba(36,196,232,0.06) 45%, transparent 72%)',
          }}
        />
        <div className="relative z-10">
          <div className="text-2xl font-bold font-mono text-white tracking-tight">
            $96,428.50
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-200">
            <span className="w-5 h-5 rounded-full bg-[#168FD6]/30 border border-[#24C4E8]/50 text-[#BCEFFF] font-bold text-[10px] flex items-center justify-center">
              ₿
            </span>
            <span className="font-semibold">Bitcoin</span>
            <span className="text-slate-400 font-mono text-[11px]">BTC</span>
          </div>

          <div className="mt-4 pt-3.5 border-t border-white/10 space-y-2 text-[11px] font-mono">
            <div className="flex items-center justify-between">
              <span className="text-slate-300/75 font-sans">
                {tr('Bid Wall', 'Стена Bid')}
              </span>
              <span className="text-[#24C4E8] font-semibold">$6.42M</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300/75 font-sans">
                {tr('Volume (24h)', 'Объём (24ч)')}
              </span>
              <span className="text-white font-semibold">$48.6B</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300/75 font-sans">
                {tr('Imbalance', 'Дисбаланс')}
              </span>
              <span className="text-[#BCEFFF] font-semibold">68% BID</span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-[#0B101B]/85 border border-white/[0.06] p-4 flex-1 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-white">
            {tr('Market Activity', 'Активность рынка')}
          </span>
          <span className="text-[10px] font-mono text-[#24C4E8]">
            {tr('WHALE FLOW', 'ПОТОК КИТОВ')}
          </span>
        </div>
        <div className="flex items-end justify-between gap-1.5 h-16">
          {ACTIVITY_BARS.map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-sm"
              style={{
                height: `${h}%`,
                background:
                  i % 3 === 0
                    ? 'linear-gradient(180deg, #BCEFFF 0%, rgba(36,196,232,0.28) 100%)'
                    : 'linear-gradient(180deg, #168FD6 0%, rgba(36,85,195,0.22) 100%)',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
