import React, { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useI18n } from '@/i18n';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { CoinConstellation } from './CoinConstellation';
import { ONBOARDING_STEPS } from './numbersData';
import { ScrollRevealRise } from './ScrollChoreo';

interface NumbersSectionProps {
  primaryCtaTo?: string;
}

export function NumbersSection({ primaryCtaTo = '/login' }: NumbersSectionProps) {
  const { t, tr } = useI18n();
  const { stepsSection } = useSiteBranding();
  const [activeStep, setActiveStep] = useState(0);
  const [inView, setInView] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const stepsContainerRef = useRef<HTMLDivElement>(null);

  const steps =
    stepsSection?.items && stepsSection.items.length > 0
      ? stepsSection.items.map((item) => ({
          num: item.num,
          titleEn: item.title,
          titleRu: item.title,
          descriptionEn: item.description,
          descriptionRu: item.description,
        }))
      : ONBOARDING_STEPS;

  const { scrollYProgress: stepsScrollProgress } = useScroll({
    target: stepsContainerRef,
    offset: ['start 75%', 'end 30%'],
  });

  useMotionValueEvent(stepsScrollProgress, 'change', (latest) => {
    const idx = Math.min(
      steps.length - 1,
      Math.max(0, Math.floor(latest * steps.length))
    );
    setActiveStep((prev) => (prev === idx ? prev : idx));
  });

  useEffect(() => {
    const el = sectionRef.current;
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

  return (
    <section
      ref={sectionRef}
      id="numbers"
      aria-label={tr('Start Screening in Minutes', 'Запуск скрининга за минуты')}
      className="relative z-10 bg-transparent py-12 sm:py-16 lg:py-20 overflow-hidden"
    >
      <div className="landing-container relative z-10 px-6 sm:px-10 lg:px-14">
        <ScrollRevealRise distance={36} tilt={3}>
          <CoinConstellation inView={inView} />
        </ScrollRevealRise>

        <ScrollRevealRise distance={44} tilt={3}>
          <div
            ref={stepsContainerRef}
            className="w-full grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-0 items-stretch"
          >
            <div className="lg:col-span-6 lg:pr-16 xl:pr-24 flex flex-col justify-between gap-10">
              <div>
                <h2 className="landing-display text-5xl sm:text-7xl lg:text-[74px] xl:text-[86px] leading-[1.01] tracking-tight">
                  <span className="text-white block">
                    {stepsSection?.title || tr('Start Screening', 'Начните скрининг')}
                  </span>
                  <span className="text-ms-gradient block">
                    {stepsSection?.accentTitle || tr('in Minutes', 'за пару минут')}
                  </span>
                </h2>

                <p className="mt-7 text-base sm:text-lg lg:text-[19px] text-slate-400 leading-relaxed max-w-xl">
                  {stepsSection?.subtitle ||
                    tr(
                      'Connect to 10+ global exchanges with real-time 250ms L2 wall detection, cross-venue imbalance tracking, and instant Telegram alerts.',
                      'Подключайтесь к 10+ мировым биржам с детекцией стен L2 за 250 мс, контролем дисбаланса стакана и мгновенными алертами в Telegram.'
                    )}
                </p>
              </div>

              <div>
                <Link
                  to={primaryCtaTo}
                  className="ms-btn-primary inline-flex items-center gap-3 rounded-full px-9 py-4 text-base font-semibold"
                >
                  <span>{t('landing.cta.getStarted')}</span>
                  <ArrowRight size={17} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 relative lg:pl-16 xl:pl-24">
              <div
                aria-hidden="true"
                className="hidden lg:block absolute left-0 top-1 bottom-1 w-px bg-white/[0.12]"
              >
                <motion.div
                  className="w-[3px] -ml-[1px] rounded-full bg-gradient-to-b from-[#BCEFFF] via-[#24C4E8] to-[#168FD6] shadow-[0_0_18px_rgba(36,196,232,0.95)]"
                  style={{ height: '33.333%' }}
                  animate={{ y: `${activeStep * 100}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>

              <div className="flex flex-col justify-between gap-9 sm:gap-11 h-full">
                {steps.map((step, idx) => {
                  const isActive = idx === activeStep;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      onMouseEnter={() => setActiveStep(idx)}
                      className="group text-left focus:outline-none cursor-pointer transition-all duration-300"
                    >
                      <span
                        className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1 font-mono text-xs font-semibold tracking-wider border transition-all duration-300 ${
                          isActive
                            ? 'bg-[#24C4E8]/15 border-[#24C4E8]/55 text-[#BCEFFF] shadow-[0_0_16px_rgba(36,196,232,0.32)]'
                            : 'bg-white/[0.03] border-white/[0.1] text-slate-400 group-hover:border-white/25 group-hover:text-slate-300'
                        }`}
                      >
                        {step.num}
                      </span>

                      <p className="mt-3.5 text-lg sm:text-xl lg:text-[22px] leading-[1.48] transition-colors duration-300">
                        <span
                          className={`font-semibold transition-colors duration-300 ${
                            isActive
                              ? 'text-white'
                              : 'text-slate-400 group-hover:text-slate-300'
                          }`}
                        >
                          {tr(step.titleEn, step.titleRu)}
                        </span>{' '}
                        <span
                          className={`transition-colors duration-300 ${
                            isActive
                              ? 'text-slate-300'
                              : 'text-slate-400 group-hover:text-slate-400'
                          }`}
                        >
                          {tr(step.descriptionEn, step.descriptionRu)}
                        </span>
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </ScrollRevealRise>
      </div>
    </section>
  );
}
