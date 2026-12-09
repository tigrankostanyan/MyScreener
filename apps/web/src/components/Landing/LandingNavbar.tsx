import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Menu, X } from 'lucide-react';
import { motion } from 'motion/react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LanguageSwitcher, useI18n } from '@/i18n';
import {
  LandingNavbarMobileMenu,
  NAV_ITEMS,
  type NavSectionId,
} from './LandingNavbarMobileMenu';

interface LandingNavbarProps {
  isSignedIn: boolean;
  primaryCtaTo: string;
  primaryCtaLabel: string;
}

export function LandingNavbar({
  isSignedIn,
  primaryCtaTo,
  primaryCtaLabel,
}: LandingNavbarProps) {
  const { t } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSectionId | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navLinkRefs = useRef<Partial<Record<NavSectionId, HTMLAnchorElement | null>>>({});
  const [pillRect, setPillRect] = useState<{ left: number; width: number } | null>(null);

  const syncPillRect = useCallback((section: NavSectionId | null) => {
    if (!section) {
      setPillRect(null);
      return;
    }
    const el = navLinkRefs.current[section];
    if (el) {
      setPillRect({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, []);

  useLayoutEffect(() => {
    syncPillRect(activeSection);
  }, [activeSection, syncPillRect, t]);

  useEffect(() => {
    const onResize = () => syncPillRect(activeSection);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [activeSection, syncPillRect]);

  const handleNavClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>, id: NavSectionId) => {
    e.preventDefault();
    setActiveSection(id);
    const evt = new CustomEvent('ms:scroll-to-section', { detail: { id }, cancelable: true });
    window.dispatchEvent(evt);
    if (!evt.defaultPrevented) {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    let cachedOffsets: { id: NavSectionId; top: number }[] = [];
    let cachedDocHeight = 0;
    let lastScrolled = false;
    let lastSection: NavSectionId | null = null;

    const measureSections = () => {
      const scrollY = window.scrollY;
      cachedOffsets = NAV_ITEMS.map((item) => {
        const el = document.getElementById(item.id);
        return {
          id: item.id,
          top: el ? el.getBoundingClientRect().top + scrollY : Number.POSITIVE_INFINITY,
        };
      });
      cachedDocHeight = document.documentElement.scrollHeight;
    };

    const updateScrollState = () => {
      rafId = 0;
      const y = window.scrollY;
      const nextScrolled = y > 24;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setScrolled(nextScrolled);
      }

      let current: NavSectionId | null = null;
      if (y >= 160) {
        const triggerY = y + window.innerHeight * 0.38;
        for (let i = 0; i < cachedOffsets.length; i++) {
          if (cachedOffsets[i].top <= triggerY) {
            current = cachedOffsets[i].id;
          }
        }
        if (window.innerHeight + y >= cachedDocHeight - 80) {
          current = 'pricing';
        }
      }

      if (current !== lastSection) {
        lastSection = current;
        setActiveSection(current);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollState);
      }
    };

    const onResize = () => {
      measureSections();
      onScroll();
    };

    measureSections();
    updateScrollState();
    const lateMeasureId = window.setTimeout(measureSections, 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.clearTimeout(lateMeasureId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleLogoClick = useCallback(() => {
    setActiveSection(null);
    setMobileMenuOpen(false);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const evt = new CustomEvent('ms:scroll-to-top', { cancelable: true });
    window.dispatchEvent(evt);
    if (!evt.defaultPrevented) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color] duration-300 ${
        scrolled
          ? 'bg-[#03050A]/90 backdrop-blur-md border-b border-white/[0.08]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="landing-container px-6 sm:px-10 lg:px-14 h-20 flex items-center justify-between gap-6">
        <motion.button
          type="button"
          onClick={handleLogoClick}
          aria-label={t('landing.nav.scrollToTop')}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 460, damping: 28 }}
          className="group relative flex items-center shrink-0 rounded-xl px-2 py-1.5 -ml-2 cursor-pointer focus:outline-none"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-2 rounded-2xl opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity duration-300"
            style={{
              background:
                'radial-gradient(ellipse 65% 65% at 45% 50%, rgba(36,196,232,0.16) 0%, rgba(22,143,214,0.05) 55%, transparent 78%)',
            }}
          />
          <span className="relative z-10 transition-[filter] duration-300 group-hover:drop-shadow-[0_0_8px_rgba(36,196,232,0.36)] group-active:drop-shadow-[0_0_12px_rgba(36,196,232,0.58)] flex items-center gap-2.5">
            <BrandLogo lockup="horizontal" theme="dark" size={38} priority />
          </span>
        </motion.button>

        <nav
          aria-label={t('landing.nav.primary')}
          className="relative hidden md:flex items-center gap-1 rounded-full bg-white/[0.03] border border-white/[0.08] backdrop-blur-xl px-2 py-1.5 text-[14px] font-medium text-slate-300"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full"
            style={{
              width: pillRect ? `${pillRect.width}px` : '0px',
              opacity: pillRect ? 1 : 0,
              transform: `translate3d(${pillRect ? pillRect.left : 0}px, 0, 0)`,
              transition:
                'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), width 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
              background: 'linear-gradient(90deg, #168FD6 0%, #24C4E8 100%)',
              boxShadow:
                '0 0 18px rgba(36,196,232,0.42), inset 0 1px 0 rgba(255,255,255,0.24)',
            }}
          />
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                ref={(el) => {
                  navLinkRefs.current[item.id] = el;
                }}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`relative z-10 px-4 py-1.5 rounded-full transition-colors duration-200 ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <span className="relative z-10">{t(item.labelKey)}</span>
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <LanguageSwitcher variant="pill" className="hidden sm:inline-flex" />
          {!isSignedIn && (
            <Link
              to="/login"
              className="hidden sm:inline-flex ms-btn-secondary px-5 py-2.5 rounded-full text-sm font-medium transition-all"
            >
              {t('landing.cta.login')}
            </Link>
          )}
          <Link
            to={primaryCtaTo}
            className="ms-btn-primary inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all whitespace-nowrap"
          >
            <span>{primaryCtaLabel}</span>
            <ArrowRight size={15} strokeWidth={2.3} />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={
              mobileMenuOpen ? t('landing.nav.closeMenu') : t('landing.nav.openMenu')
            }
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/15 bg-white/[0.04] text-slate-200 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <LandingNavbarMobileMenu
        open={mobileMenuOpen}
        activeSection={activeSection}
        isSignedIn={isSignedIn}
        primaryCtaTo={primaryCtaTo}
        primaryCtaLabel={primaryCtaLabel}
        onSelectSection={setActiveSection}
        onClose={() => setMobileMenuOpen(false)}
      />
    </header>
  );
}
