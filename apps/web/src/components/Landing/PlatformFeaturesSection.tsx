import React, { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useI18n } from '@/i18n';
import { TerminalPreviewPanel } from './TerminalPreviewPanel';
import { LiveSignalPipeline } from './LiveSignalPipeline';

interface PlatformFeaturesSectionProps {
  primaryCtaTo: string;
}

function KineticFeaturesHeadline() {
  const { tr } = useI18n();
  const runwayRef = useRef<HTMLDivElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);
  const kineticLabel = tr(
    '250ms L2 Depth for 5,240+ pairs across 10+ exchanges',
    'Стакан L2 250 мс для 5 240+ пар на 10+ мировых биржах'
  );
  const kineticText = tr(
    '250ms L2 Depth  ·  for 5,240+ pairs  ·  across 10+ exchanges',
    'Стакан L2 250 мс  ·  5 240+ торговых пар  ·  10+ мировых бирж'
  );

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start 90%', 'end 10%'],
  });

  const stageOpacity = useTransform(scrollYProgress, [0, 0.1, 0.9, 1], [0, 1, 1, 0]);
  const waveY = useTransform(scrollYProgress, [0, 0.5, 1], [24, 0, -24]);

  useEffect(() => {
    let lastPct = Number.NaN;
    const updateOffset = (progress: number) => {
      const el = textPathRef.current;
      if (!el) return;
      const pct = Math.round((94 - progress * 182) * 20) / 20;
      if (pct === lastPct) return;
      lastPct = pct;
      el.setAttribute('startOffset', `${pct}%`);
    };

    updateOffset(scrollYProgress.get());
    const unsubscribe = scrollYProgress.on('change', updateOffset);
    return () => unsubscribe();
  }, [scrollYProgress]);

  const wavePathD =
    'M -320 255 C 140 320, 480 320, 900 255 C 1320 190, 1660 190, 2080 255 C 2320 292, 2520 292, 2760 255';

  return (
    <div
      ref={runwayRef}
      className="relative h-[155vh] w-full select-none"
      aria-label={kineticLabel}
    >
      <div className="sticky top-[22vh] sm:top-[24vh] h-[52vh] w-full overflow-hidden flex items-center justify-center">
        <motion.div
          style={{ opacity: stageOpacity, y: waveY, willChange: 'transform, opacity' }}
          className="w-full"
        >
          <svg
            viewBox="0 0 1800 460"
            className="w-full h-[240px] sm:h-[320px] lg:h-[380px] overflow-visible"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label={kineticLabel}
          >
            <defs>
              <path id="msKineticWavePath" d={wavePathD} fill="none" />

              <linearGradient id="msWaveTextGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#BCEFFF" />
                <stop offset="35%" stopColor="#24C4E8" />
                <stop offset="60%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#168FD6" />
              </linearGradient>

              <linearGradient id="msWaveGuideGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#168FD6" stopOpacity="0" />
                <stop offset="25%" stopColor="#24C4E8" stopOpacity="0.22" />
                <stop offset="50%" stopColor="#BCEFFF" stopOpacity="0.34" />
                <stop offset="75%" stopColor="#24C4E8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#168FD6" stopOpacity="0" />
              </linearGradient>
            </defs>

            <path
              d={wavePathD}
              fill="none"
              stroke="url(#msWaveGuideGrad)"
              strokeWidth="1.5"
              transform="translate(0, 36)"
            />

            <text
              fill="url(#msWaveTextGrad)"
              fontSize="148"
              fontWeight="800"
              letterSpacing="1"
              wordSpacing="24"
              style={{
                fontFamily:
                  '"Outfit", "Manrope Variable", -apple-system, BlinkMacSystemFont, sans-serif',
              }}
            >
              <textPath
                ref={textPathRef}
                href="#msKineticWavePath"
                startOffset="94%"
                method="align"
                spacing="auto"
              >
                {kineticText}
              </textPath>
            </text>
          </svg>
        </motion.div>
      </div>
    </div>
  );
}

export function PlatformFeaturesSection({
  primaryCtaTo,
}: PlatformFeaturesSectionProps) {
  const { tr } = useI18n();
  const headerStageRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: headerStageRef,
    offset: ['start 75%', 'end 15%'],
  });

  const headerScale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);
  const headerY = useTransform(scrollYProgress, [0, 1], [0, 56]);
  const headerOpacity = useTransform(scrollYProgress, [0, 0.75, 1], [1, 0.85, 0.35]);

  return (
    <section
      id="platform"
      className="relative z-10 bg-transparent pt-16 sm:pt-20 pb-20 sm:pb-24 overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[620px] overflow-hidden"
      >
        <div
          className="absolute -top-12 left-[44%] -translate-x-1/2 w-[560px] sm:w-[680px] h-[600px] -rotate-[16deg] opacity-40"
          style={{
            background:
              'radial-gradient(ellipse 46% 52% at 50% 34%, rgba(188,239,255,0.24) 0%, rgba(22,143,214,0.14) 36%, rgba(17,113,178,0.04) 60%, transparent 76%)',
          }}
        />
        <div
          className="absolute -top-12 left-[56%] -translate-x-1/2 w-[560px] sm:w-[680px] h-[600px] rotate-[16deg] opacity-38"
          style={{
            background:
              'radial-gradient(ellipse 46% 52% at 50% 34%, rgba(36,196,232,0.22) 0%, rgba(22,143,214,0.12) 38%, transparent 74%)',
          }}
        />
        <div
          className="absolute -top-4 left-1/2 -translate-x-1/2 w-[760px] h-[380px] opacity-42"
          style={{
            background:
              'radial-gradient(ellipse 50% 50% at 50% 40%, rgba(188,239,255,0.18) 0%, rgba(22,143,214,0.1) 42%, transparent 74%)',
          }}
        />
      </div>

      <div className="landing-container relative z-10 px-6 sm:px-10 lg:px-14">
        <motion.div
          ref={headerStageRef}
          style={{
            scale: headerScale,
            y: headerY,
            opacity: headerOpacity,
            willChange: 'transform, opacity',
          }}
          className="relative z-0 max-w-4xl mx-auto text-center pt-4 pb-8 sm:pb-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute inset-x-0 top-0 bottom-2 border-x border-[#BCEFFF]/[0.08] rounded-b-3xl"
            style={{
              maskImage: 'linear-gradient(180deg, transparent 0%, black 45%, black 100%)',
              WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, black 45%, black 100%)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute left-[-2.5px] bottom-2 w-[5px] h-[5px] rounded-full bg-[#BCEFFF]/90 shadow-[0_0_10px_rgba(36,196,232,0.85)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute right-[-2.5px] bottom-2 w-[5px] h-[5px] rounded-full bg-[#BCEFFF]/90 shadow-[0_0_10px_rgba(36,196,232,0.85)]"
          />

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.04] border border-[#24C4E8]/25 text-xs font-mono uppercase tracking-[0.18em] text-[#BCEFFF] mb-5 backdrop-blur-md"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#24C4E8] shadow-[0_0_8px_#24C4E8]" />
            <span>{tr('250ms L2 Workstation', 'L2-терминал · 250 мс')}</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, delay: 0.05 }}
            className="landing-display text-5xl sm:text-7xl lg:text-[82px] xl:text-[90px] leading-[1.01] bg-gradient-to-b from-white via-white to-[#BCEFFF]/85 bg-clip-text text-transparent"
          >
            {tr('All in one place', 'Всё в одном терминале')}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="mt-5 text-base sm:text-[17px] text-slate-300/80 max-w-2xl mx-auto leading-relaxed"
          >
            {tr(
              "With MyScreener's institutional terminal, the entire market is at your fingertips. Track live candlestick depth, monitor confirmed bid/ask walls, and filter 5,200+ pairs across 10+ global exchanges with zero lag.",
              'В институциональном терминале MyScreener весь рынок у вас под рукой. Следите за свечным графиком с глубиной L2, отслеживайте подтверждённые стены bid/ask и фильтруйте 5 200+ пар на 10+ биржах без задержек.'
            )}
          </motion.p>
        </motion.div>

        <div className="relative z-20 mb-10 sm:mb-14">
          <TerminalPreviewPanel />
        </div>
      </div>

      <div id="features">
        <KineticFeaturesHeadline />
      </div>

      <div className="landing-container relative z-10 px-6 sm:px-10 lg:px-14">
        <LiveSignalPipeline primaryCtaTo={primaryCtaTo} />
      </div>
    </section>
  );
}
