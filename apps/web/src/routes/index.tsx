import React, { Suspense, lazy, useEffect, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { cancelFrame, frame, motion, useScroll, useTransform } from 'motion/react';
import { fetchSession } from '@/lib/api';
import { PUBLIC_SCREENER_PREVIEW } from '@/lib/publicPreview';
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
    const ua = navigator.userAgent;
    const isSafari = /^((?!chrome|chromium|crios|android|fxios|edg|opr).)*safari/i.test(ua);
    if (isSafari) {
      document.documentElement.classList.add('ms-safari');
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (prefersReduced || isCoarsePointer) {
      return () => {
        if (isSafari) document.documentElement.classList.remove('ms-safari');
      };
    }

    let cancelled = false;
    let destroyLenis: (() => void) | null = null;
    let frameCallback: ((data: { timestamp: number }) => void) | null = null;
    let handleScrollToTop: ((e: Event) => void) | null = null;
    let handleScrollToSection: ((e: Event) => void) | null = null;

    const initLenis = () => {
      if (cancelled) return;
      Promise.all([import('lenis'), import('lenis/dist/lenis.css')]).then(([{ default: Lenis }]) => {
        if (cancelled) return;

        const lenis = new Lenis({
          lerp: isSafari ? 0.14 : 0.12,
          smoothWheel: true,
          wheelMultiplier: 1,
          touchMultiplier: 1.5,
          syncTouch: false,
          anchors: true,
          autoRaf: false,
        });

        // Sync Lenis directly into motion's frame.update loop so scroll position
        // and motion scroll transforms execute in the exact same frame (zero 1-frame stutter).
        frameCallback = (data: { timestamp: number }) => {
          lenis.raf(data.timestamp);
        };
        frame.update(frameCallback, true);

        handleScrollToTop = (e: Event) => {
          e.preventDefault();
          lenis.scrollTo(0, { duration: 1.1 });
        };
        handleScrollToSection = (e: Event) => {
          const custom = e as CustomEvent<{ id?: string }>;
          const id = custom.detail?.id;
          if (!id) return;
          const target = document.getElementById(id);
          if (!target) return;
          e.preventDefault();
          lenis.scrollTo(target, { duration: 1.05 });
        };
        window.addEventListener('ms:scroll-to-top', handleScrollToTop);
        window.addEventListener('ms:scroll-to-section', handleScrollToSection);
        destroyLenis = () => lenis.destroy();
      });
    };

    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    let timerId: number | null = null;
    if (typeof idleWindow.requestIdleCallback === 'function') {
      idleId = idleWindow.requestIdleCallback(initLenis, { timeout: 600 });
    } else {
      timerId = window.setTimeout(initLenis, 150);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof idleWindow.cancelIdleCallback === 'function') {
        idleWindow.cancelIdleCallback(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
      if (isSafari) document.documentElement.classList.remove('ms-safari');
      if (handleScrollToTop) window.removeEventListener('ms:scroll-to-top', handleScrollToTop);
      if (handleScrollToSection) window.removeEventListener('ms:scroll-to-section', handleScrollToSection);
      if (frameCallback) cancelFrame(frameCallback);
      destroyLenis?.();
    };
  }, []);

  const primaryCtaTo = isSignedIn || PUBLIC_SCREENER_PREVIEW ? '/screener' : '/login';
  const primaryCtaLabel = isSignedIn
    ? t('landing.cta.openTerminal')
    : t('landing.cta.getStarted');

  const { scrollYProgress } = useScroll();
  const graphiteOpacity = useTransform(
    scrollYProgress,
    [0, 0.22, 0.46, 0.65, 0.84, 1],
    [0, 0.85, 0.18, 1, 0.45, 0]
  );

  return (
    <div className="landing-root relative min-h-screen selection:bg-[#24C4E8]/30 selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#03050A]"
      >
        <motion.div
          style={{
            opacity: graphiteOpacity,
            background:
              'radial-gradient(ellipse 85% 65% at 50% 42%, rgba(148,163,184,0.06) 0%, rgba(17,20,27,0.92) 48%, #11141B 100%)',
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
        <Suspense fallback={<div className="min-h-[40vh]" />}>
          <PlatformFeaturesSection primaryCtaTo={primaryCtaTo} />
        </Suspense>
        <Suspense fallback={<div className="min-h-[30vh]" />}>
          <NumbersSection primaryCtaTo={primaryCtaTo} />
        </Suspense>
        <Suspense fallback={<div className="min-h-[40vh]" />}>
          <LabShowcaseSection
            primaryCtaTo={primaryCtaTo}
            primaryCtaLabel={primaryCtaLabel}
          />
        </Suspense>
        <Suspense fallback={<div className="min-h-[40vh]" />}>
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
