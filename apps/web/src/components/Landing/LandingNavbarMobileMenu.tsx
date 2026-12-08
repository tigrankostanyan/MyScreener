import React from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { LanguageSwitcher, useI18n } from '@/i18n';

export const NAV_ITEMS = [
  { id: 'platform', labelKey: 'landing.nav.platform' },
  { id: 'features', labelKey: 'landing.nav.features' },
  { id: 'numbers', labelKey: 'landing.nav.metrics' },
  { id: 'reviews', labelKey: 'landing.nav.reviews' },
  { id: 'pricing', labelKey: 'landing.nav.pricing' },
] as const;

export type NavSectionId = (typeof NAV_ITEMS)[number]['id'];

interface LandingNavbarMobileMenuProps {
  open: boolean;
  activeSection: NavSectionId | null;
  isSignedIn: boolean;
  primaryCtaTo: string;
  primaryCtaLabel: string;
  onSelectSection: (id: NavSectionId) => void;
  onClose: () => void;
}

export function LandingNavbarMobileMenu({
  open,
  activeSection,
  isSignedIn,
  primaryCtaTo,
  primaryCtaLabel,
  onSelectSection,
  onClose,
}: LandingNavbarMobileMenuProps) {
  const { t } = useI18n();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
          className="md:hidden border-t border-white/[0.08] bg-[#04070F]/96 backdrop-blur-xl px-6 py-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        >
          <nav aria-label={t('landing.nav.primary')} className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => {
                    onSelectSection(item.id);
                    onClose();
                  }}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#168FD6]/20 text-white border border-[#24C4E8]/35'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {t(item.labelKey)}
                </a>
              );
            })}
          </nav>

          <div className="mt-4 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <LanguageSwitcher variant="pill" align="left" />
            <div className="flex items-center gap-2.5">
              {!isSignedIn && (
                <Link
                  to="/login"
                  onClick={onClose}
                  className="ms-btn-secondary px-4 py-2 rounded-full text-xs font-medium transition-all"
                >
                  {t('landing.cta.login')}
                </Link>
              )}
              <Link
                to={primaryCtaTo}
                onClick={onClose}
                className="ms-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight size={13} strokeWidth={2.3} />
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
