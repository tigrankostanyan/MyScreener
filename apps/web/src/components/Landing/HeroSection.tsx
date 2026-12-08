import React, { useRef } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Layers,
  MonitorSmartphone,
  Play,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useI18n } from '@/i18n';
import { HeroFloatingCards } from './HeroFloatingCards';
import type { HeroSettingsData } from '@/lib/api-admin';

interface HeroSectionProps {
  isSignedIn: boolean;
  primaryCtaTo: string;
  hero?: HeroSettingsData | null;
}

const HERO_PILLARS = [
  {
    icon: TrendingUp,
    titleEn: 'Live Market Data',
    titleRu: 'Рынок в реальном времени',
    subtitleEn: '250ms L2 order books',
    subtitleRu: 'Стаканы L2 за 250 мс',
    iconColor: '#34D399',
    bgTint: 'rgba(16, 185, 129, 0.12)',
    borderTint: 'rgba(52, 211, 153, 0.34)',
    glowTint: 'rgba(16, 185, 129, 0.22)',
  },
  {
    icon: Layers,
    titleEn: 'Whale Wall Detection',
    titleRu: 'Детекция стен ликвидности',
    subtitleEn: 'Spot institutional depth',
    subtitleRu: 'Институциональные плотности',
    iconColor: '#24C4E8',
    bgTint: 'rgba(36, 196, 232, 0.12)',
    borderTint: 'rgba(36, 196, 232, 0.36)',
    glowTint: 'rgba(36, 196, 232, 0.22)',
  },
  {
    icon: ShieldCheck,
    titleEn: 'Instant Smart Alerts',
    titleRu: 'Мгновенные алерты',
    subtitleEn: 'Telegram & webhooks',
    subtitleRu: 'Telegram и вебхуки',
    iconColor: '#FBBF24',
    bgTint: 'rgba(245, 158, 11, 0.12)',
    borderTint: 'rgba(251, 191, 36, 0.34)',
    glowTint: 'rgba(245, 158, 11, 0.22)',
  },
  {
    icon: MonitorSmartphone,
    titleEn: 'Multi-Venue Access',
    titleRu: 'Мультибиржевой доступ',
    subtitleEn: '10+ global exchanges',
    subtitleRu: '10+ мировых площадок',
    iconColor: '#A78BFA',
    bgTint: 'rgba(139, 92, 246, 0.13)',
    borderTint: 'rgba(167, 139, 250, 0.34)',
    glowTint: 'rgba(139, 92, 246, 0.22)',
  },
];

export function HeroSection({ isSignedIn, primaryCtaTo, hero }: HeroSectionProps) {
  const { t, tr } = useI18n();
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const arcScaleX = useTransform(scrollYProgress, [0, 1], [1, 1.48]);
  const arcScaleY = useTransform(scrollYProgress, [0, 1], [1, 0.78]);
  const arcY = useTransform(scrollYProgress, [0, 1], [0, 95]);
  const arcOpacity = useTransform(scrollYProgress, [0, 0.65, 1], [1, 0.65, 0]);

  const eyebrowY = useTransform(scrollYProgress, [0.0, 0.42], [0, -110]);
  const eyebrowOpacity = useTransform(scrollYProgress, [0.06, 0.44], [1, 0]);

  const titleY = useTransform(scrollYProgress, [0.06, 0.54], [0, -140]);
  const titleOpacity = useTransform(scrollYProgress, [0.14, 0.56], [1, 0]);

  const subtitleY = useTransform(scrollYProgress, [0.14, 0.66], [0, -165]);
  const subtitleOpacity = useTransform(scrollYProgress, [0.22, 0.68], [1, 0]);

  const ctaY = useTransform(scrollYProgress, [0.22, 0.78], [0, -190]);
  const ctaOpacity = useTransform(scrollYProgress, [0.32, 0.8], [1, 0]);

  const pillarsY = useTransform(scrollYProgress, [0.32, 0.9], [0, -110]);
  const pillarsOpacity = useTransform(scrollYProgress, [0.42, 0.9], [1, 0]);

  const scrollToDemo = () => {
    const el = document.getElementById('platform');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      ref={heroRef}
      className="relative z-10 min-h-[92vh] sm:min-h-[95vh] bg-transparent flex flex-col justify-between overflow-hidden pt-28 sm:pt-32 pb-12 sm:pb-16"
    >
      {hero?.backgroundImageUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-25"
          style={{
            backgroundImage: `url(${hero.backgroundImageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            maskImage: 'linear-gradient(180deg, black 0%, black 60%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(180deg, black 0%, black 60%, transparent 100%)',
          }}
        />
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(180deg, transparent 0%, black 12%, black 82%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, transparent 0%, black 12%, black 82%, transparent 100%)',
        }}
      >
        <motion.div
          style={{
            scaleX: arcScaleX,
            scaleY: arcScaleY,
            y: arcY,
            opacity: arcOpacity,
            transformOrigin: '50% 85%',
            willChange: 'transform, opacity',
          }}
          className="absolute inset-0"
        >
          <div
            className="absolute left-1/2 -translate-x-1/2 bottom-[2%] w-[130vw] max-w-[1720px] h-[520px] rounded-full opacity-65"
            style={{
              background:
                'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(22,143,214,0.34) 0%, rgba(17,113,178,0.16) 36%, rgba(17,113,178,0.04) 60%, transparent 76%)',
            }}
          />

          <div
            className="absolute left-1/2 -translate-x-1/2 bottom-[16%] w-[168vw] sm:w-[132vw] max-w-[1800px] aspect-square rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(3,5,10,0.94) 46%, rgba(8,29,49,0.94) 63%, rgba(17,113,178,0.88) 79%, rgba(22,143,214,0.94) 92%, rgba(188,239,255,0.95) 100%)',
              boxShadow:
                '0 22px 115px rgba(22,143,214,0.36), inset 0 -2px 26px rgba(188,239,255,0.50)',
            }}
          />
        </motion.div>
      </div>

      <div className="landing-container relative z-20 flex-1 flex items-center px-6 sm:px-10 lg:px-14">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 items-center gap-12 lg:gap-8 py-4 sm:py-8">
          <div className="lg:col-span-6 text-left">
            <motion.div
              style={{ y: eyebrowY, opacity: eyebrowOpacity, willChange: 'transform, opacity' }}
            >
              <div
                className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.12] backdrop-blur-md mb-6"
              >
                <span className="w-2 h-2 rounded-full bg-[#24C4E8] shadow-[0_0_10px_#24C4E8]" />
                <span className="text-xs sm:text-[13px] font-medium tracking-wide text-slate-200">
                  {hero?.eyebrow || t('landing.hero.eyebrow')}
                </span>
              </div>
            </motion.div>

            <motion.div
              style={{ y: titleY, opacity: titleOpacity, willChange: 'transform, opacity' }}
            >
              <h1
                className="landing-display text-4xl sm:text-5xl lg:text-[56px] xl:text-[64px] leading-[1.06] text-white"
              >
                {hero?.titleLine1 || t('landing.hero.titleLine1')}
                <br />
                {hero?.titleLine2Prefix || t('landing.hero.titleLine2Prefix')}
                <span className="bg-gradient-to-r from-[#BCEFFF] via-[#24C4E8] to-[#168FD6] bg-clip-text text-transparent">
                  {hero?.titleLine2Accent || t('landing.hero.titleLine2Accent')}
                </span>
              </h1>
            </motion.div>

            <motion.div
              style={{ y: subtitleY, opacity: subtitleOpacity, willChange: 'transform, opacity' }}
            >
              <p
                className="mt-6 text-base sm:text-[17px] text-slate-300/90 max-w-xl leading-relaxed font-normal"
              >
                {hero?.subtitle || t('landing.hero.subtitle')}
              </p>
            </motion.div>

            <motion.div
              style={{ y: ctaY, opacity: ctaOpacity, willChange: 'transform, opacity' }}
            >
              <div
                className="mt-8 flex flex-wrap items-center gap-3.5 sm:gap-4"
              >
                <Link
                  to={primaryCtaTo}
                  className="ms-btn-primary inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full text-sm font-semibold transition-all"
                >
                  <span>
                    {hero?.primaryCtaText ||
                      (isSignedIn
                        ? t('landing.cta.openTerminal')
                        : t('landing.cta.startScreening'))}
                  </span>
                  <ArrowRight size={16} strokeWidth={2.4} />
                </Link>

                <button
                  type="button"
                  onClick={scrollToDemo}
                  className="ms-btn-secondary inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full text-sm font-medium transition-all cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-full bg-[#168FD6]/30 flex items-center justify-center text-white">
                    <Play size={11} className="fill-current ml-0.5" />
                  </span>
                  <span>{hero?.secondaryCtaText || t('landing.cta.watchDemo')}</span>
                </button>
              </div>
            </motion.div>
          </div>

          <div className="lg:col-span-6">
            <HeroFloatingCards scrollProgress={scrollYProgress} />
          </div>
        </div>
      </div>

      <motion.div
        style={{ y: pillarsY, opacity: pillarsOpacity, willChange: 'transform, opacity' }}
        className="landing-container relative z-20 px-6 sm:px-10 lg:px-14 mt-10 sm:mt-14"
      >
        <div
          className="pt-7 sm:pt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8"
        >
          {HERO_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.titleEn}
                className="flex items-center gap-3.5 group"
              >
                <div
                  className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center border transition-transform duration-300 group-hover:scale-105"
                  style={{
                    backgroundColor: item.bgTint,
                    borderColor: item.borderTint,
                    color: item.iconColor,
                    boxShadow: `0 0 22px ${item.glowTint}`,
                  }}
                >
                  <Icon size={18} strokeWidth={1.9} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    {tr(item.titleEn, item.titleRu)}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {tr(item.subtitleEn, item.subtitleRu)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}

