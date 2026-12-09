import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { useI18n } from '@/i18n';
import { CryptoCoinIcon } from './CryptoCoinIcons';
import { HeroScannerCard, HeroTopGainersCard } from './HeroFloatingCardItems';
import { CANDLES } from './heroFloatingCardsData';

interface HeroFloatingCardsProps {
  scrollProgress?: MotionValue<number>;
}

export function HeroFloatingCards({ scrollProgress }: HeroFloatingCardsProps) {
  const { tr } = useI18n();
  const [btcPrice, setBtcPrice] = useState(96420.5);
  const [inView, setInView] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const fallbackProgress = useMotionValue(0);
  const progress = scrollProgress ?? fallbackProgress;

  const card1Y = useTransform(progress, [0.0, 0.45], [0, -180]);
  const card1Opacity = useTransform(progress, [0.1, 0.48], [1, 0]);

  const card2Y = useTransform(progress, [0.12, 0.62], [0, -210]);
  const card2Opacity = useTransform(progress, [0.24, 0.65], [1, 0]);

  const card3Y = useTransform(progress, [0.26, 0.82], [0, -240]);
  const card3Opacity = useTransform(progress, [0.4, 0.85], [1, 0]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '120px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const id = window.setInterval(() => {
      setBtcPrice((prev) => Number((prev + (Math.random() - 0.48) * 12).toFixed(2)));
    }, 2200);
    return () => window.clearInterval(id);
  }, [inView]);

  return (
    <div
      ref={stageRef}
      className={`relative w-full min-h-[420px] sm:min-h-[480px] flex items-center justify-center lg:justify-end select-none ${
        inView ? '' : 'ms-offscreen-paused'
      }`}
      style={{ perspective: '1200px' }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 290 210"
        className="pointer-events-none absolute -right-4 sm:right-0 top-1/2 -translate-y-1/2 w-[320px] sm:w-[440px] h-[240px] sm:h-[300px] opacity-50"
        style={{
          maskImage:
            'radial-gradient(ellipse at 65% 45%, black 25%, rgba(0,0,0,0.45) 62%, transparent 92%)',
          WebkitMaskImage:
            'radial-gradient(ellipse at 65% 45%, black 25%, rgba(0,0,0,0.45) 62%, transparent 92%)',
        }}
      >
        <defs>
          <linearGradient id="msCandleUp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#168FD6" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id="msCandleDown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.14" />
          </linearGradient>
        </defs>
        {CANDLES.map((c, idx) => {
          const top = Math.min(c.o, c.c);
          const bodyH = Math.max(8, Math.abs(c.c - c.o));
          return (
            <g key={idx}>
              <line
                x1={c.x}
                y1={c.h}
                x2={c.x}
                y2={c.l}
                stroke={c.up ? 'rgba(16,185,129,0.45)' : 'rgba(244,63,94,0.32)'}
                strokeWidth="1.4"
              />
              <rect
                x={c.x - 4}
                y={top}
                width="8"
                height={bodyH}
                rx="2"
                fill={c.up ? 'url(#msCandleUp)' : 'url(#msCandleDown)'}
              />
            </g>
          );
        })}
      </svg>

      <div
        className="ms-hero-cards-3d relative w-full max-w-[630px] h-[460px] sm:h-[540px] origin-right lg:scale-[1.04] xl:scale-[1.08] lg:-translate-x-5 xl:-translate-x-8"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <motion.div
          className="absolute top-0 right-2 sm:right-6 w-[290px] sm:w-[375px] z-20"
          style={{
            y: card1Y,
            opacity: card1Opacity,
            z: 34,
            rotate: -2.5,
            willChange: 'transform, opacity',
          }}
        >
          <div className="ms-glass-card ms-float-a relative rounded-2xl p-5 sm:p-6 overflow-hidden border border-[#F7931A]/20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#F7931A]/55 to-transparent"
            />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#F7931A]/15 border border-[#F7931A]/45 flex items-center justify-center shadow-[0_0_12px_rgba(247,147,26,0.28)]">
                  <CryptoCoinIcon symbol="BTC" className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold tracking-wide text-slate-100">
                  BTC / USDT
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-[10px] font-mono font-semibold text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {tr('250ms L2', '250 мс L2')}
              </span>
            </div>

            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <div className="text-2xl sm:text-[26px] font-bold font-mono tracking-tight text-white tabular-nums leading-none">
                  {btcPrice.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-xs font-mono font-semibold">
                  <span className="text-emerald-400">+3.42%</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-[#BCEFFF]/90 text-[11px]">
                    {tr('Wall $6.42M', 'Стена $6.42M')}
                  </span>
                </div>
              </div>

              <svg viewBox="0 0 112 44" className="w-[104px] h-11 overflow-visible shrink-0">
                <defs>
                  <linearGradient id="msHeroSpark" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="msHeroSparkStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#24C4E8" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
                <path
                  d="M2,36 L16,30 L28,32 L42,22 L54,25 L68,16 L80,19 L94,10 L108,4 L108,44 L2,44 Z"
                  fill="url(#msHeroSpark)"
                />
                <path
                  d="M2,36 L16,30 L28,32 L42,22 L54,25 L68,16 L80,19 L94,10 L108,4"
                  fill="none"
                  stroke="url(#msHeroSparkStroke)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="108" cy="4" r="3" fill="#6EE7B7" />
                <circle cx="108" cy="4" r="7" fill="#10B981" fillOpacity="0.32" />
              </svg>
            </div>
          </div>
        </motion.div>

        <HeroScannerCard y={card2Y} opacity={card2Opacity} inView={inView} />
        <HeroTopGainersCard y={card3Y} opacity={card3Opacity} />
      </div>
    </div>
  );
}
