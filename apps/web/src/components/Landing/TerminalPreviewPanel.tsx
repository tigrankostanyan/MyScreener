import React, { useRef, useState } from 'react';
import {
  Activity,
  Bell,
  ChevronDown,
  Crosshair,
  Layers,
  LayoutGrid,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useI18n } from '@/i18n';
import { TerminalDashboardTab } from './TerminalDashboardTab';
import { TerminalFocusTab } from './TerminalFocusTab';
import type { PreviewTab, Timeframe } from './terminalPreviewData';
import { TerminalScreenerTab, TerminalWallsTab } from './TerminalScreenerWallsTabs';

const TABS: { id: PreviewTab; labelEn: string; labelRu: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', labelEn: 'Dashboard', labelRu: 'Обзор', icon: <LayoutGrid size={14} /> },
  { id: 'screener', labelEn: 'Screener', labelRu: 'Скринер', icon: <TrendingUp size={14} /> },
  { id: 'walls', labelEn: 'Walls', labelRu: 'Стены', icon: <Layers size={14} /> },
  { id: 'focus', labelEn: 'L2 Focus', labelRu: 'L2 Фокус', icon: <SlidersHorizontal size={14} /> },
];

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

export function TerminalPreviewPanel() {
  const { tr } = useI18n();
  const [tab, setTab] = useState<PreviewTab>('dashboard');
  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const stageRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start 95%', 'start 26%'],
  });

  const rotateX = useTransform(scrollYProgress, [0, 1], [24, 0], { ease: easeOutCubic });
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1], { ease: easeOutCubic });
  const y = useTransform(scrollYProgress, [0, 1], [48, -16], { ease: easeOutCubic });

  return (
    <div ref={stageRef} className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[92%] h-[380px] rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(ellipse 50% 50% at 50% 40%, rgba(36,196,232,0.22) 0%, rgba(22,143,214,0.09) 42%, transparent 74%)',
        }}
      />

      <div style={{ perspective: '1450px' }} className="relative z-10">
        <motion.div
          style={{
            rotateX,
            scale,
            y,
            transformOrigin: '50% 100%',
            WebkitBackfaceVisibility: 'hidden',
            backfaceVisibility: 'hidden',
          }}
          className="rounded-3xl border border-white/[0.11] bg-[#070B13]/96 shadow-[0_45px_120px_rgba(0,0,0,0.92),0_0_70px_rgba(36,196,232,0.12)] overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#BCEFFF]/70 to-transparent"
          />

          <div className="px-4 sm:px-5 py-3 border-b border-white/[0.06] bg-white/[0.015] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="ms-btn-primary w-8 h-8 rounded-lg flex items-center justify-center">
                <Activity size={16} strokeWidth={2.6} />
              </div>

              <div className="flex items-center gap-1">
                {TABS.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={tr(item.labelEn, item.labelRu)}
                      onClick={() => setTab(item.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? 'ms-btn-primary font-semibold'
                          : 'bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]'
                      }`}
                    >
                      {item.icon}
                      <span className="hidden sm:inline">{tr(item.labelEn, item.labelRu)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden md:inline-flex items-center gap-2 ml-2 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.07] text-xs">
                <span className="w-2 h-2 rounded-full bg-[#24C4E8]" />
                <span className="font-mono font-semibold text-white">BTC/USDT</span>
                <span className="text-[10px] font-mono text-slate-400">PERP</span>
                <ChevronDown size={12} className="text-slate-400" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.07] text-xs text-slate-400 w-36">
                <Search size={12} />
                <span>{tr('Search...', 'Поиск...')}</span>
              </div>
              <div className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.07] flex items-center justify-center text-slate-400 relative">
                <Bell size={13} />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#24C4E8]" />
              </div>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#168FD6]/12 border border-[#24C4E8]/30 text-xs font-mono text-[#BCEFFF]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#24C4E8] shadow-[0_0_8px_#24C4E8]" />
                <span>{tr('250ms LIVE', '250 мс LIVE')}</span>
              </div>
            </div>
          </div>

          <div className="flex">
            <div className="hidden sm:flex flex-col items-center gap-2.5 py-4 px-2.5 border-r border-white/[0.06] bg-[#05080F]/90">
              <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-slate-300">
                <Plus size={14} />
              </div>
              <div className="w-8 h-8 rounded-lg bg-[#24C4E8]/18 border border-[#24C4E8]/40 flex items-center justify-center text-[#BCEFFF] shadow-[0_0_14px_rgba(36,196,232,0.28)]">
                <Crosshair size={14} />
              </div>
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-label={tr(item.labelEn, item.labelRu)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                    tab === item.id
                      ? 'bg-[#24C4E8]/18 text-[#BCEFFF] border border-[#24C4E8]/35'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  {item.icon}
                </button>
              ))}
              <div className="mt-auto w-8 h-8 rounded-lg flex items-center justify-center text-slate-400">
                <Settings size={14} />
              </div>
            </div>

            <div className="flex-1 p-4 sm:p-5 min-w-0">
              {tab === 'dashboard' && (
                <TerminalDashboardTab timeframe={timeframe} onSelectTimeframe={setTimeframe} />
              )}
              {tab === 'screener' && <TerminalScreenerTab />}
              {tab === 'walls' && <TerminalWallsTab />}
              {tab === 'focus' && <TerminalFocusTab />}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
