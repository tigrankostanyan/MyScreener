import React, { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Bell, TrendingUp } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useI18n } from '@/i18n';
import { PortalStageVisuals } from './PortalStageVisuals';
import { ReviewsSection } from './ReviewsSection';

interface LabShowcaseSectionProps {
  primaryCtaTo: string;
  primaryCtaLabel: string;
}

function PortalZoomThroughStage({
  primaryCtaTo,
  primaryCtaLabel,
}: {
  primaryCtaTo: string;
  primaryCtaLabel: string;
}) {
  const { t, tr } = useI18n();
  const runwayRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = runwayRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '160px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  const outerScale = useTransform(scrollYProgress, [0, 0.45], [1, 1.75]);
  const outerOpacity = useTransform(scrollYProgress, [0.08, 0.42], [1, 0]);
  const leftFlankX = useTransform(scrollYProgress, [0, 0.45], [0, -260]);
  const rightFlankX = useTransform(scrollYProgress, [0, 0.45], [0, 260]);

  const portalScale = useTransform(scrollYProgress, [0, 0.14, 0.54], [0.92, 1.05, 10.5]);
  const portalFrameOpacity = useTransform(scrollYProgress, [0, 0.32, 0.46], [1, 1, 0]);
  const portalFrameVisibility = useTransform(scrollYProgress, (v) =>
    v >= 0.47 ? 'hidden' : 'visible'
  );
  const portalAuraScale = useTransform(scrollYProgress, [0, 0.46], [0.95, 2.2]);
  const portalAuraOpacity = useTransform(scrollYProgress, [0, 0.26, 0.46], [0.9, 1, 0]);

  const innerBackdropOpacity = useTransform(scrollYProgress, [0.2, 0.44], [0, 1]);
  const ctaScale = useTransform(scrollYProgress, [0.38, 0.72, 1], [0.76, 1, 1]);
  const ctaOpacity = useTransform(scrollYProgress, [0.38, 0.66, 1], [0, 1, 1]);
  const ctaY = useTransform(scrollYProgress, [0.38, 0.72], [44, 0]);
  const ribbonsOpacity = useTransform(scrollYProgress, [0.34, 0.68], [0, 0.9]);
  const ribbonsScale = useTransform(scrollYProgress, [0.34, 0.78], [0.86, 1.04]);

  return (
    <div
      ref={runwayRef}
      className={`relative h-[260vh] w-full ${inView ? '' : 'ms-offscreen-paused'}`}
      aria-label={tr('Enter MyScreener Portal', 'Вход в терминал MyScreener')}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center">
        <motion.div
          style={{ scale: outerScale, opacity: outerOpacity, willChange: 'transform, opacity' }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <span
            aria-hidden="true"
            className="landing-display text-[17vw] sm:text-[15vw] lg:text-[190px] tracking-[-0.04em] text-white/[0.045] whitespace-nowrap select-none"
          >
            MyScreener
          </span>

          <motion.div
            style={{ x: leftFlankX }}
            className="hidden lg:flex flex-col gap-5 absolute left-8 xl:left-16 top-1/2 -translate-y-1/2 w-[250px]"
          >
            <div className="ms-panel-dark rounded-2xl p-4 ms-float-a">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{tr('Whale Bid Cluster', 'Крупный кластер Bid')}</span>
                <span className="text-[#24C4E8] font-mono">BINANCE</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="landing-display text-2xl text-white">$6.42M</span>
                <span className="text-xs font-medium text-[#24C4E8]">BTCUSDT</span>
              </div>
              <div className="mt-2.5 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-[#168FD6] to-[#24C4E8]" />
              </div>
            </div>

            <div className="ms-panel-dark rounded-2xl p-4 ms-float-b ml-8">
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <Bell size={12} className="text-[#24C4E8]" />
                <span>{tr('Sub-50ms Alert Dispatch', 'Доставка алертов <50 мс')}</span>
              </div>
              <div className="mt-2 text-xs text-slate-200 font-medium">
                {tr(
                  'ETHUSDT Ask Wall Dissolved · +1.82%',
                  'ETHUSDT: стена Ask разобрана · +1.82%'
                )}
              </div>
            </div>
          </motion.div>

          <motion.div
            style={{ x: rightFlankX }}
            className="hidden lg:flex flex-col gap-5 absolute right-8 xl:right-16 top-1/2 -translate-y-1/2 w-[250px]"
          >
            <div className="ms-panel-dark rounded-2xl p-4 ms-float-b mr-6">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{tr('Funding Anomaly', 'Аномалия фандинга')}</span>
                <span className="text-[#BCEFFF] font-mono">OKX PERP</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="landing-display text-2xl text-white">+0.031%</span>
                <span className="text-xs font-medium text-[#24C4E8]">SOLUSDT</span>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-400">
                {tr('Open Interest +11.4% in 15m', 'Открытый интерес +11.4% за 15м')}
              </div>
            </div>

            <div className="ms-panel-dark rounded-2xl p-4 ms-float-a">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{tr('Order Book Latency', 'Задержка стакана')}</span>
                <TrendingUp size={12} className="text-[#24C4E8]" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="landing-display text-2xl text-white">
                  {tr('250ms', '250 мс')}
                </span>
                <span className="text-[11px] text-[#24C4E8]">
                  {tr('Zero frame drops', 'Без просадок кадров')}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>

        <PortalStageVisuals
          innerBackdropOpacity={innerBackdropOpacity}
          portalScale={portalScale}
          portalFrameOpacity={portalFrameOpacity}
          portalFrameVisibility={portalFrameVisibility}
          portalAuraScale={portalAuraScale}
          portalAuraOpacity={portalAuraOpacity}
          ribbonsOpacity={ribbonsOpacity}
          ribbonsScale={ribbonsScale}
        />

        <motion.div
          style={{
            scale: ctaScale,
            opacity: ctaOpacity,
            y: ctaY,
            willChange: 'transform, opacity',
          }}
          className="absolute inset-0 z-30 flex items-center justify-center px-6 sm:px-10 lg:px-14"
        >
          <div className="landing-container text-center">
            <h2 className="landing-display text-4xl sm:text-6xl lg:text-[72px] xl:text-[80px] text-white leading-[1.02]">
              <span className="block sm:whitespace-nowrap">
                {tr('Join the best', 'Торгуйте на уровне профи')}
              </span>
              <span className="block sm:whitespace-nowrap text-ms-gradient">
                {tr('and get started today!', 'и начните уже сегодня!')}
              </span>
            </h2>

            <p className="mt-5 text-sm sm:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
              {tr(
                'Unlock institutional 250ms L2 wall detection, multi-venue market screening, and sub-50ms Telegram alerts in one unified terminal.',
                'Откройте институциональный поиск стен L2 за 250 мс, мультибиржевой скрининг рынка и мгновенные алерты в Telegram в одном терминале.'
              )}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to={primaryCtaTo}
                className="ms-btn-primary inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                <span>{primaryCtaLabel}</span>
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                  <ArrowRight size={12} />
                </span>
              </Link>

              <a
                href="#pricing"
                className="ms-btn-secondary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                <span>{t('landing.cta.explorePricing')}</span>
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export function LabShowcaseSection({
  primaryCtaTo,
  primaryCtaLabel,
}: LabShowcaseSectionProps) {
  const { tr } = useI18n();
  return (
    <section
      aria-label={tr('MyScreener Lab and Reviews', 'Платформа MyScreener и отзывы')}
      className="relative z-10 bg-transparent"
    >
      <PortalZoomThroughStage primaryCtaTo={primaryCtaTo} primaryCtaLabel={primaryCtaLabel} />
      <ReviewsSection />
    </section>
  );
}
