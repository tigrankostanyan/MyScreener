import React, { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Activity, ArrowRight, Bell, Layers, SlidersHorizontal, Terminal, TrendingUp } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useI18n } from '@/i18n';
import { AnimatedCtaChart } from './AnimatedCtaChart';
import { DOCK_MODES, type DockIconId } from './landingFooterData';

interface LandingFooterProps {
  primaryCtaTo: string;
  primaryCtaLabel: string;
}

const DOCK_ICONS: Record<DockIconId, React.ReactNode> = {
  walls: <Layers size={13} />,
  screener: <TrendingUp size={13} />,
  focus: <SlidersHorizontal size={13} />,
  alerts: <Bell size={13} />,
  terminal: <Terminal size={13} />,
};

export function LandingFooter({
  primaryCtaTo,
  primaryCtaLabel,
}: LandingFooterProps) {
  const { t, tr } = useI18n();
  const [activeId, setActiveId] = useState<DockIconId>('walls');
  const activeMode = DOCK_MODES.find((m) => m.id === activeId) ?? DOCK_MODES[0];

  return (
    <>
      <section className="relative z-10 overflow-hidden bg-transparent pt-28 pb-16 sm:pt-36 sm:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[58%] w-[1040px] h-[680px] rounded-full opacity-55 transition-opacity duration-700"
          style={{
            background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${activeMode.accent}26 0%, ${activeMode.secondaryAccent}10 42%, transparent 72%)`,
          }}
        />

        <AnimatedCtaChart mode={activeMode} />

        <div className="landing-container relative z-10 px-6 sm:px-10 lg:px-14 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/12 backdrop-blur-md text-xs font-medium text-slate-200 mb-7 shadow-[0_0_24px_rgba(36,85,195,0.18)]">
            <span className="text-[#24C4E8]">{DOCK_ICONS[activeMode.id]}</span>
            <span>{tr(activeMode.badge, activeMode.badgeRu)}</span>
          </div>

          <h2 className="landing-display text-4xl sm:text-6xl lg:text-[72px] xl:text-[80px] text-white leading-[1.02] max-w-5xl">
            <span className="block sm:whitespace-nowrap">
              {tr(activeMode.titleTop, activeMode.titleTopRu)}
            </span>
            <span className="block sm:whitespace-nowrap text-ms-gradient">
              {tr(activeMode.titleBottom, activeMode.titleBottomRu)}
              <span className="text-[#24C4E8]">.</span>
            </span>
          </h2>

          <p className="mt-5 text-sm sm:text-base text-slate-400 max-w-lg leading-relaxed">
            {tr(activeMode.subtitle, activeMode.subtitleRu)}
          </p>

          <div className="mt-9">
            <Link
              to={primaryCtaTo}
              className="ms-btn-primary inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-sm font-semibold transition-all"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight size={15} strokeWidth={2.4} />
            </Link>
          </div>

          <div className="mt-20 sm:mt-28 w-full flex justify-center">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-full bg-[#07111D]/92 border border-white/[0.09] backdrop-blur-md shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_32px_rgba(22,143,214,0.16)]">
              <div className="ms-btn-primary w-10 h-10 rounded-full flex items-center justify-center shrink-0">
                <Activity size={17} strokeWidth={2.5} />
              </div>

              <div className="flex items-center gap-0.5 sm:gap-1 px-1">
                {DOCK_MODES.map((mode) => {
                  const isActive = mode.id === activeId;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setActiveId(mode.id)}
                      className={`relative px-3 sm:px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#168FD6]/22 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-gradient-to-r from-[#168FD6] to-[#24C4E8] shadow-[0_0_10px_#24C4E8]"
                        />
                      )}
                      {tr(mode.label, mode.labelRu)}
                    </button>
                  );
                })}
              </div>

              <Link
                to={primaryCtaTo}
                aria-label={primaryCtaLabel}
                className="ms-btn-primary w-10 h-10 rounded-full flex items-center justify-center transition-all shrink-0"
              >
                <ArrowRight size={16} strokeWidth={2.5} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.08] bg-[#03050A] py-9">
        <div className="landing-container px-6 sm:px-10 lg:px-14 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <BrandLogo lockup="horizontal" theme="dark" size={24} />
            <span className="text-white/15">|</span>
            <span>{t('landing.footer.tagline')}</span>
            <span className="text-white/15">·</span>
            <span>
              {t('landing.footer.poweredBy')}{' '}
              <a
                href="https://myitsoft.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-200 hover:text-[#24C4E8] font-medium transition-colors"
              >
                MyITSoft
              </a>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/terms" className="hover:text-white transition-colors">
              {t('landing.footer.terms')}
            </Link>
            <Link to="/privacy" className="hover:text-white transition-colors">
              {t('landing.footer.privacy')}
            </Link>
            <Link to="/aup" className="hover:text-white transition-colors">
              {t('landing.footer.aup')}
            </Link>
            <Link to="/cookies" className="hover:text-white transition-colors">
              {t('landing.footer.cookies')}
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
