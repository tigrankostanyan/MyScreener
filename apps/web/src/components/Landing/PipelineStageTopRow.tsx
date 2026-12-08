import React from 'react';
import { Layers, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import { useI18n } from '@/i18n';
import { CryptoCoinIcon } from './CryptoCoinIcons';
import {
  PIPELINE_WALLS,
  SCREENER_TABS,
  type ScreenerTabKey,
} from './liveSignalPipelineData';

export function StageHeader({
  code,
  tag,
  title,
  description,
  isActive,
}: {
  code: string;
  tag: string;
  title: string;
  description: string;
  isActive: boolean;
}) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2.5 mb-3">
        <span
          className={`inline-flex items-center justify-center rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider border transition-all duration-500 ${
            isActive
              ? 'bg-[#24C4E8]/18 border-[#24C4E8]/60 text-[#BCEFFF] shadow-[0_0_16px_rgba(36,196,232,0.35)]'
              : 'bg-white/[0.03] border-white/[0.1] text-slate-400'
          }`}
        >
          {code}
        </span>
        <span
          className={`text-[11px] font-mono uppercase tracking-[0.16em] transition-colors duration-500 ${
            isActive ? 'text-[#24C4E8]' : 'text-slate-400'
          }`}
        >
          {tag}
        </span>
      </div>
      <h3 className="text-xl sm:text-2xl font-semibold text-white tracking-tight leading-snug">
        {title}
      </h3>
      <p className="mt-2 text-sm sm:text-[15px] text-slate-400 leading-relaxed">
        {description}
      </p>
    </div>
  );
}

interface PipelineStageTopRowProps {
  activeStage: number;
  activeTab: ScreenerTabKey;
  onSelectStage: (stage: number) => void;
  onSelectTab: (tab: ScreenerTabKey) => void;
  cardShellClass: (stageIdx: number) => string;
}

export function PipelineStageTopRow({
  activeStage,
  activeTab,
  onSelectStage,
  onSelectTab,
  cardShellClass,
}: PipelineStageTopRowProps) {
  const { tr } = useI18n();

  return (
    <>
      <div
        onMouseEnter={() => onSelectStage(0)}
        className={`lg:col-span-6 ${cardShellClass(0)}`}
      >
        <span
          aria-hidden="true"
          className={`hidden lg:flex absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full items-center justify-center border transition-all duration-500 ${
            activeStage === 0
              ? 'bg-[#041122] border-[#24C4E8] shadow-[0_0_16px_rgba(36,196,232,0.85)]'
              : 'bg-[#050A14] border-white/15'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              activeStage === 0 ? 'bg-[#BCEFFF]' : 'bg-slate-600'
            }`}
          />
        </span>

        <StageHeader
          code="01"
          tag={tr('Liquidity Radar', 'Радар ликвидности')}
          title={tr('Real-Time Wall Detection', 'Детекция стен в реальном времени')}
          description={tr(
            'Track Forming and Confirmed bid/ask walls with exact USD size, duration, and price distance in 250ms.',
            'Отслеживайте формирующиеся и подтверждённые стены bid/ask с точным объёмом в USD, длительностью и дистанцией за 250 мс.'
          )}
          isActive={activeStage === 0}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {PIPELINE_WALLS.map((wall) => (
            <div
              key={wall.pair}
              className="rounded-2xl bg-[#040914]/90 border border-white/[0.07] hover:border-[#24C4E8]/30 p-4 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                    <CryptoCoinIcon symbol={wall.symbol} className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">{wall.pair}</div>
                    <div className="text-[10px] font-mono text-slate-400">{wall.venue}</div>
                  </div>
                </div>
                <span className="rounded-full bg-[#24C4E8]/12 border border-[#24C4E8]/30 px-2 py-0.5 text-[9px] font-mono font-semibold text-[#BCEFFF]">
                  BID
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[10px] text-slate-400">
                    {tr('Wall Liquidity', 'Объём стены')}
                  </div>
                  <div className="landing-display text-xl text-[#24C4E8]">{wall.size}</div>
                </div>
                <svg viewBox="0 0 72 30" className="w-16 h-7 overflow-visible">
                  <path
                    d={wall.path}
                    fill="none"
                    stroke="#24C4E8"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-400">
                  {tr('Dist', 'Дист.')} {wall.dist}
                </span>
                <span className="inline-flex items-center gap-1 text-[#BCEFFF]">
                  <Layers size={10} />
                  {wall.duration}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        onMouseEnter={() => onSelectStage(1)}
        className={`lg:col-span-6 lg:mt-16 ${cardShellClass(1)}`}
      >
        <span
          aria-hidden="true"
          className={`hidden lg:flex absolute -left-2.5 top-1/3 -translate-y-1/2 w-5 h-5 rounded-full items-center justify-center border transition-all duration-500 ${
            activeStage === 1
              ? 'bg-[#041122] border-[#24C4E8] shadow-[0_0_16px_rgba(36,196,232,0.85)]'
              : 'bg-[#050A14] border-white/15'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              activeStage === 1 ? 'bg-[#BCEFFF]' : 'bg-slate-600'
            }`}
          />
        </span>

        <StageHeader
          code="02"
          tag={tr('5,240+ Pairs', '5 240+ пар')}
          title={tr('Multi-Venue Institutional Filter', 'Мультибиржевой фильтр')}
          description={tr(
            'Filter spot, perpetual, and wall anomalies across 10+ global exchanges by volume spike, funding, and OI.',
            'Фильтруйте спот, фьючерсы и аномалии стен на 10+ биржах по всплеску объёма, фандингу и открытому интересу (OI).'
          )}
          isActive={activeStage === 1}
        />

        <div className="rounded-2xl bg-[#040914]/90 border border-white/[0.07] p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3 mb-3">
            <div className="flex items-center gap-5">
              {(['Spot', 'Perps', 'Walls'] as ScreenerTabKey[]).map((tab) => {
                const isSelected = activeTab === tab;
                const tabLabel =
                  tab === 'Spot'
                    ? tr('Spot', 'Спот')
                    : tab === 'Perps'
                      ? tr('Perps', 'Фьючерсы')
                      : tr('Walls', 'Стены');
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onSelectTab(tab)}
                    className={`relative pb-1 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected ? 'text-white' : 'text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    {tabLabel}
                    {isSelected && (
                      <motion.span
                        layoutId="msPipelineTabUnderline"
                        className="absolute inset-x-0 -bottom-[13px] h-[2px] rounded-full bg-[#24C4E8] shadow-[0_0_8px_#24C4E8]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#24C4E8]">
              <TrendingUp size={11} />
              {tr('10+ VENUES', '10+ БИРЖ')}
            </span>
          </div>

          <div className="grid grid-cols-3 text-[10px] font-mono uppercase tracking-wider text-slate-400 pb-2 px-1.5">
            <span>{tr('Pair', 'Пара')}</span>
            <span className="text-right">{tr('Last / Depth', 'Цена / Объём')}</span>
            <span className="text-right">{tr('24h / Dist', '24ч / Дист.')}</span>
          </div>

          <div className="space-y-1">
            {SCREENER_TABS[activeTab].map((item, idx) => {
              const isHighlighted = idx === 0 && activeStage === 1;
              return (
                <div
                  key={`${activeTab}-${item.symbol}`}
                  className={`grid grid-cols-3 items-center py-2 px-2 text-xs rounded-xl transition-colors ${
                    isHighlighted
                      ? 'bg-[#24C4E8]/[0.09] border border-[#24C4E8]/25'
                      : 'hover:bg-white/[0.025] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CryptoCoinIcon symbol={item.symbol} className="w-4 h-4 shrink-0" />
                    <span className="font-semibold text-white">{item.symbol}</span>
                    <span className="text-[10px] text-slate-400">{item.quote}</span>
                  </div>
                  <div className="text-right font-mono text-slate-200">{item.price}</div>
                  <div
                    className={`text-right font-mono font-semibold ${
                      item.up ? 'text-[#24C4E8]' : 'text-rose-400'
                    }`}
                  >
                    {item.change}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
