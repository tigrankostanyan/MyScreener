import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';
import { FOCUS_L2_LEVELS } from './terminalPreviewData';

export function TerminalFocusTab() {
  const { tr } = useI18n();

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      <div className="md:col-span-7 rounded-xl bg-white/[0.02] border border-white/[0.08] p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold text-white">BTCUSDT</span>
            <Badge tone="sky">PERP</Badge>
            <Badge tone="neutral">BINANCE</Badge>
          </div>
          <div className="font-mono text-right">
            <span className="text-base font-semibold text-white">$96,420.50</span>
            <span className="ml-2 text-xs font-medium text-[#24C4E8]">+3.42%</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 my-3">
          <div className="rounded-lg bg-[#03050A] border border-white/[0.08] p-2.5">
            <div className="text-[11px] text-slate-400">
              {tr('24h Volume', 'Объём 24ч')}
            </div>
            <div className="text-sm font-mono font-semibold text-white mt-0.5">$2.84B</div>
          </div>
          <div className="rounded-lg bg-[#03050A] border border-white/[0.08] p-2.5">
            <div className="text-[11px] text-slate-400">
              {tr('Funding Rate', 'Ставка фандинга')}
            </div>
            <div className="text-sm font-mono font-semibold text-[#24C4E8] mt-0.5">+0.0124%</div>
          </div>
          <div className="rounded-lg bg-[#03050A] border border-white/[0.08] p-2.5">
            <div className="text-[11px] text-slate-400">
              {tr('Open Interest', 'Открытый интерес')}
            </div>
            <div className="text-sm font-mono font-semibold text-slate-100 mt-0.5">$4.12B</div>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="p-3 rounded-lg bg-[#24C4E8]/12 border border-[#24C4E8]/30 flex items-center justify-between">
            <span className="font-medium text-[#24C4E8]">
              {tr('Confirmed Support Wall', 'Подтверждённая стена поддержки')}
            </span>
            <span className="font-mono font-semibold text-white">$95,800.00 · $6.42M</span>
          </div>
          <div className="p-3 rounded-lg bg-[#2455C3]/15 border border-[#2455C3]/35 flex items-center justify-between">
            <span className="font-medium text-[#BCEFFF]">
              {tr('Resistance Cluster', 'Кластер сопротивления')}
            </span>
            <span className="font-mono font-semibold text-white">$97,250.00 · $3.85M</span>
          </div>
        </div>
      </div>

      <div className="md:col-span-5 rounded-xl bg-white/[0.02] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-200 uppercase tracking-wider">
            {tr('Order Book L2', 'Стакан ордеров L2')}
          </span>
          <span className="font-mono text-slate-400">
            {tr('Spread: 0.001%', 'Спред: 0.001%')}
          </span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-mono">
            <span className="text-[#24C4E8] font-medium">B 64%</span>
            <span className="text-slate-400">
              {tr('L2 Imbalance', 'Дисбаланс L2')}
            </span>
            <span className="text-[#BCEFFF]/80 font-medium">36% A</span>
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden flex bg-white/10">
            <div className="bg-gradient-to-r from-[#168FD6] to-[#24C4E8] h-full" style={{ width: '64%' }} />
            <div className="bg-[#173D9A] h-full" style={{ width: '36%' }} />
          </div>
        </div>
        <div className="space-y-1 font-mono text-xs pt-1">
          {FOCUS_L2_LEVELS.map((lvl, idx) => (
            <div key={idx} className="relative flex justify-between px-2 py-1 rounded overflow-hidden">
              <div
                className={`absolute right-0 top-0 bottom-0 ${lvl.side === 'bid' ? 'bg-[#24C4E8]/18' : 'bg-[#2455C3]/22'}`}
                style={{ width: lvl.w }}
              />
              <span className={`z-10 font-medium ${lvl.side === 'bid' ? 'text-[#24C4E8]' : 'text-[#BCEFFF]'}`}>
                {lvl.p}
              </span>
              <span className="z-10 text-slate-100">{lvl.v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
