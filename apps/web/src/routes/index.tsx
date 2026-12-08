import React, { Suspense, lazy, useEffect, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { motion, useScroll, useTransform } from 'motion/react';
import { fetchSession } from '@/lib/api';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { useI18n } from '@/i18n';
import '@/components/Landing/landing.css';
import { LandingNavbar } from '@/components/Landing/LandingNavbar';
import { HeroSection } from '@/components/Landing/HeroSection';
import { ExchangesMarquee } from '@/components/Landing/ExchangesMarquee';

const PlatformFeaturesSection = lazy(() =>
  import('@/components/Landing/PlatformFeaturesSection').then((m) => ({ default: m.PlatformFeaturesSection }))
);
const NumbersSection = lazy(() =>
  import('@/components/Landing/NumbersSection').then((m) => ({ default: m.NumbersSection }))
);
const LabShowcaseSection = lazy(() =>
  import('@/components/Landing/LabShowcaseSection').then((m) => ({ default: m.LabShowcaseSection }))
);
const PricingSection = lazy(() =>
  import('@/components/Landing/PricingSection').then((m) => ({ default: m.PricingSection }))
);
const LandingFooter = lazy(() =>
  import('@/components/Landing/LandingFooter').then((m) => ({ default: m.LandingFooter }))
);

export const Route = createFileRoute('/')({
  component: LandingPage,
});

function LandingPage() {
  const { t } = useI18n();
  const { site, hero, plans } = useSiteBranding();
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    fetchSession()
      .then((res) => {
        if (res?.authenticated) setIsSignedIn(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let cancelled = false;
    let rafId = 0;
    let destroyLenis: (() => void) | null = null;
    let handleScrollToTop: ((e: Event) => void) | null = null;

    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      const { default: Lenis } = await import('lenis');
      if (cancelled) return;

      const lenis = new Lenis({
        lerp: 0.12,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.5,
        syncTouch: false,
        anchors: true,
      });

      const raf = (time: number) => {
        lenis.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };
      rafId = window.requestAnimationFrame(raf);

      handleScrollToTop = (e: Event) => {
        e.preventDefault();
        lenis.scrollTo(0, { duration: 1.15 });
      };
      window.addEventListener('ms:scroll-to-top', handleScrollToTop);
      destroyLenis = () => lenis.destroy();
    }, 900);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (handleScrollToTop) window.removeEventListener('ms:scroll-to-top', handleScrollToTop);
      if (rafId) window.cancelAnimationFrame(rafId);
      destroyLenis?.();
    };
  }, []);

  const primaryCtaTo = isSignedIn ? '/screener' : '/login';
  const primaryCtaLabel = isSignedIn
    ? t('landing.cta.openTerminal')
    : t('landing.cta.getStarted');

  const { scrollYProgress } = useScroll();
  const graphiteOpacity = useTransform(
    scrollYProgress,
    [0, 0.22, 0.46, 0.65, 0.84, 1],
    [0, 0.85, 0.18, 1, 0.45, 0]
  );
  const sheenOpacity = useTransform(
    scrollYProgress,
    [0, 0.22, 0.46, 0.65, 0.84, 1],
    [0, 0.55, 0.15, 0.65, 0.3, 0]
  );

  return (
    <div className="landing-root relative min-h-screen selection:bg-[#24C4E8]/30 selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#03050A]"
      >
        <motion.div
          style={{ opacity: graphiteOpacity, willChange: 'opacity' }}
          className="absolute inset-0 bg-[#11141B]"
        />
        <motion.div
          style={{
            opacity: sheenOpacity,
            willChange: 'opacity',
            background:
              'radial-gradient(ellipse 85% 65% at 50% 42%, rgba(148,163,184,0.065) 0%, rgba(100,116,139,0.025) 48%, transparent 80%)',
          }}
          className="absolute inset-0"
        />
      </div>

      {site?.announcementEnabled && site.announcementText && (
        <div className="relative z-[60] bg-gradient-to-r from-[#173D9A] via-[#168FD6] to-[#24C4E8] text-white text-center text-xs font-semibold py-2 px-4">
          {site.announcementText}
        </div>
      )}

      <LandingNavbar
        isSignedIn={isSignedIn}
        primaryCtaTo={primaryCtaTo}
        primaryCtaLabel={primaryCtaLabel}
      />

      <main className="relative z-10">
        <HeroSection
          isSignedIn={isSignedIn}
          primaryCtaTo={primaryCtaTo}
          hero={hero}
        />
        <ExchangesMarquee />
        <Suspense fallback={<div className="min-h-[60vh]" />}>
          <PlatformFeaturesSection primaryCtaTo={primaryCtaTo} />
          <NumbersSection primaryCtaTo={primaryCtaTo} />
          <LabShowcaseSection
            primaryCtaTo={primaryCtaTo}
            primaryCtaLabel={primaryCtaLabel}
          />
          <PricingSection
            isSignedIn={isSignedIn}
            primaryCtaTo={primaryCtaTo}
            plans={plans}
          />
        </Suspense>
      </main>

      <Suspense fallback={null}>
        <LandingFooter
          primaryCtaTo={primaryCtaTo}
          primaryCtaLabel={primaryCtaLabel}
        />
      </Suspense>
    </div>
  );
}
