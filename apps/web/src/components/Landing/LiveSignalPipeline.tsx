import React, { useEffect, useRef, useState } from 'react';
import { Radio } from 'lucide-react';
import { motion } from 'motion/react';
import { useI18n } from '@/i18n';
import { PIPELINE_STAGES, type ScreenerTabKey } from './liveSignalPipelineData';
import { PipelineStageBottomRow } from './PipelineStageBottomRow';
import { PipelineStageTopRow } from './PipelineStageTopRow';
import { ScrollRevealRise } from './ScrollChoreo';

interface LiveSignalPipelineProps {
  primaryCtaTo: string;
}

export function LiveSignalPipeline({ primaryCtaTo }: LiveSignalPipelineProps) {
  const { tr } = useI18n();
  const [activeStage, setActiveStage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [activeTab, setActiveTab] = useState<ScreenerTabKey>('Walls');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '140px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (isPaused || !inView) return;
    const id = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % 4);
    }, 2800);
    return () => window.clearInterval(id);
  }, [isPaused, inView]);

  const cardShellClass = (stageIdx: number) =>
    `group relative rounded-[24px] p-6 sm:p-8 transition-[transform,border-color,background-color,box-shadow] duration-500 ${
      activeStage === stageIdx
        ? 'bg-[#071122]/94 border border-[#24C4E8]/40 shadow-[0_24px_70px_rgba(0,0,0,0.65),0_0_45px_rgba(36,196,232,0.12)] -translate-y-1'
        : 'bg-[#050A14]/92 border border-white/[0.08] shadow-[0_20px_56px_rgba(0,0,0,0.55)] hover:border-[#24C4E8]/25 hover:-translate-y-0.5'
    }`;

  return (
    <ScrollRevealRise distance={44} tilt={3}>
      <div
        ref={containerRef}
        className={`relative ${inView ? '' : 'ms-offscreen-paused'}`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1080px] h-[760px]"
            style={{
              background:
                'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(36,196,232,0.09) 0%, rgba(22,143,214,0.04) 42%, transparent 70%)',
            }}
          />
        </div>

        <div className="relative z-20 flex flex-col md:flex-row md:items-center justify-between gap-5 mb-12 sm:mb-16">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#24C4E8]/10 border border-[#24C4E8]/30 px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#BCEFFF]">
              <Radio size={12} className="text-[#24C4E8] animate-pulse" />
              <span>{tr('Live Signal Pipeline', 'Конвейер сигналов Live')}</span>
            </span>
            <span className="hidden sm:inline-block text-xs font-mono text-slate-400">
              {tr('BTCUSDT · $6.42M BID · 250ms cycle', 'BTCUSDT · $6.42M BID · цикл 250 мс')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PIPELINE_STAGES.map((stage, idx) => {
              const isCurrent = activeStage === idx;
              const isPassed = idx < activeStage;
              return (
                <React.Fragment key={stage.code}>
                  <button
                    type="button"
                    onClick={() => setActiveStage(idx)}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all duration-300 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#24C4E8]/16 border-[#24C4E8]/55 text-white shadow-[0_0_20px_rgba(36,196,232,0.28)]'
                        : isPassed
                          ? 'bg-white/[0.04] border-[#24C4E8]/20 text-slate-300'
                          : 'bg-white/[0.02] border-white/[0.07] text-slate-400 hover:text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        isCurrent ? 'text-[#24C4E8]' : 'text-slate-400'
                      }`}
                    >
                      {stage.code}
                    </span>
                    <span>{tr(stage.labelEn, stage.labelRu)}</span>
                  </button>
                  {idx < PIPELINE_STAGES.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`hidden sm:inline-block w-4 h-px transition-colors duration-500 ${
                        isPassed || isCurrent ? 'bg-[#24C4E8]/60' : 'bg-white/[0.1]'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="relative">
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 860"
            fill="none"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full z-0 overflow-visible"
          >
            <defs>
              <linearGradient id="msPipeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#168FD6" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#24C4E8" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#BCEFFF" stopOpacity="1" />
              </linearGradient>
            </defs>

            <path
              d="M 540 190 C 615 190, 585 275, 660 275"
              stroke="rgba(188,239,255,0.12)"
              strokeWidth="1.5"
            />
            {inView && (
              <motion.path
                d="M 540 190 C 615 190, 585 275, 660 275"
                stroke="url(#msPipeGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0.25, pathOffset: 0, opacity: 0.4 }}
                animate={{
                  pathOffset: [0, 1],
                  opacity: activeStage === 0 || activeStage === 1 ? [0.25, 1, 0.25] : 0.2,
                }}
                transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            <path
              d="M 660 410 C 570 465, 630 535, 540 570"
              stroke="rgba(188,239,255,0.12)"
              strokeWidth="1.5"
            />
            {inView && (
              <motion.path
                d="M 660 410 C 570 465, 630 535, 540 570"
                stroke="url(#msPipeGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0.28, pathOffset: 0, opacity: 0.35 }}
                animate={{
                  pathOffset: [0, 1],
                  opacity: activeStage === 1 || activeStage === 2 ? [0.25, 1, 0.25] : 0.2,
                }}
                transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut', delay: 0.35 }}
              />
            )}

            <path
              d="M 540 650 C 615 650, 585 725, 660 725"
              stroke="rgba(188,239,255,0.12)"
              strokeWidth="1.5"
            />
            {inView && (
              <motion.path
                d="M 540 650 C 615 650, 585 725, 660 725"
                stroke="url(#msPipeGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0.25, pathOffset: 0, opacity: 0.35 }}
                animate={{
                  pathOffset: [0, 1],
                  opacity: activeStage === 2 || activeStage === 3 ? [0.25, 1, 0.25] : 0.2,
                }}
                transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
              />
            )}
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-y-12 lg:gap-x-16 items-start">
            <PipelineStageTopRow
              activeStage={activeStage}
              activeTab={activeTab}
              onSelectStage={setActiveStage}
              onSelectTab={setActiveTab}
              cardShellClass={cardShellClass}
            />
            <PipelineStageBottomRow
              activeStage={activeStage}
              primaryCtaTo={primaryCtaTo}
              onSelectStage={setActiveStage}
              cardShellClass={cardShellClass}
            />
          </div>
        </div>
      </div>
    </ScrollRevealRise>
  );
}
