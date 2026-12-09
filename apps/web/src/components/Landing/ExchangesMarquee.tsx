import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n';
import { EXCHANGES } from './landingData';

export function ExchangesMarquee() {
  const { t, tr } = useI18n();
  const items = [...EXCHANGES, ...EXCHANGES];
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '120px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label={t('landing.marquee.aria')}
      className={`relative z-10 bg-transparent py-12 sm:py-16 overflow-hidden ${
        inView ? '' : 'ms-offscreen-paused'
      }`}
    >
      <p className="text-center text-xs sm:text-sm text-slate-400/85 font-medium tracking-wide mb-8 px-6">
        {t('landing.marquee.subtitle')}
      </p>

      <div className="ms-marquee-banner relative -mx-8 -rotate-[1.8deg] py-5 sm:py-6 border-y border-[#24C4E8]/18 bg-gradient-to-r from-[#060E1C]/88 via-[#0B1D36]/92 to-[#060E1C]/88 backdrop-blur-md shadow-[0_16px_48px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(188,239,255,0.14),inset_0_-1px_0_rgba(36,196,232,0.12)]">
        <div className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 sm:w-36 bg-gradient-to-r from-[#060E1C] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 sm:w-36 bg-gradient-to-l from-[#060E1C] to-transparent"
          />
          <div className="ms-marquee-track items-center gap-14 sm:gap-20 lg:gap-24 px-10">
            {items.map((name, idx) => (
              <div
                key={`${name}-${idx}`}
                className="flex items-center gap-4 text-slate-200/85 hover:text-white transition-colors select-none"
              >
                <span className="w-2 h-2 rounded-full bg-[#24C4E8] shadow-[0_0_12px_rgba(36,196,232,0.85)] shrink-0" />
                <span className="landing-display text-xl sm:text-2xl lg:text-[28px] tracking-[0.14em] uppercase whitespace-nowrap">
                  {name === 'US Equities' ? tr('US Equities', 'Акции США') : name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
