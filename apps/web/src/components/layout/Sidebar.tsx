import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useApp } from '@/providers/AppProviders';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useI18n } from '@/i18n';
import {
  TAB_ROUTES,
  PREMIUM_ROUTES,
  buildNavSections,
  type NavTab,
} from './sidebarNavConfig';
import { SidebarNavItem } from './SidebarNavItem';
import { SidebarFeedsFooter } from './SidebarFeedsFooter';

export type { NavTab };

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = React.memo(({
  collapsed,
  setCollapsed,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { pathname } = useLocation();
  const { user, openPricing, requiresUpgrade, connectors } = useApp();
  const { t } = useI18n();
  const isAdmin = (user?.role ?? '').toUpperCase() === 'ADMIN';
  const isCompact = collapsed && !mobileOpen;

  const activeTab: NavTab | null =
    pathname === '/pricing'
      ? 'profile'
      : ((Object.entries(TAB_ROUTES).find(([, route]) => pathname === route)?.[0] as NavTab | undefined) ?? null);

  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Map<NavTab, HTMLAnchorElement | null>>(new Map());
  const [indicator, setIndicator] = useState<{ top: number; height: number; ready: boolean }>({
    top: 0,
    height: 0,
    ready: false,
  });

  const measureIndicator = () => {
    const navEl = navRef.current;
    const activeEl = activeTab ? itemRefs.current.get(activeTab) : null;
    if (!navEl || !activeEl) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const navRect = navEl.getBoundingClientRect();
    const itemRect = activeEl.getBoundingClientRect();
    const top = itemRect.top - navRect.top + navEl.scrollTop;
    const height = itemRect.height;
    setIndicator({ top, height, ready: true });
  };

  useLayoutEffect(() => {
    measureIndicator();
    const timer = window.setTimeout(measureIndicator, 220);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, collapsed, isAdmin]);

  useEffect(() => {
    const onResize = () => measureIndicator();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, collapsed]);

  const sections = useMemo(() => buildNavSections(isAdmin, t), [isAdmin, t]);

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[105] lg:hidden animate-backdrop-in"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-[110] lg:relative lg:z-auto flex flex-col border-r border-divider bg-card transition-[width,transform] duration-200 ease-out select-none flex-none overflow-x-hidden ${
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-[68px]' : 'lg:w-[232px]'}`}
      >
        <div className="h-14 flex items-center justify-between px-3.5 border-b border-divider shrink-0">
          {!isCompact ? (
            <Link to="/screener" className="flex items-center overflow-hidden cursor-pointer shrink-0">
              <BrandLogo lockup="horizontal" theme="dark" size={28} priority />
            </Link>
          ) : (
            <Link to="/screener" className="flex items-center justify-center mx-auto cursor-pointer" title="MyScreener">
              <BrandLogo lockup="symbol" theme="dark" size={26} responsive priority />
            </Link>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg hover:bg-surface text-muted hover:text-main transition-colors shrink-0 cursor-pointer"
            title={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden flex items-center justify-center w-8 h-8 rounded-lg hover:bg-surface text-muted hover:text-main transition-colors shrink-0 cursor-pointer"
              aria-label={t('nav.closeMenu')}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav ref={navRef} className="relative flex-1 py-3.5 px-2.5 space-y-5 overflow-y-auto overflow-x-hidden">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute left-2.5 right-2.5 top-0 rounded-lg bg-gradient-to-r from-accent/18 via-surface to-surface/95 border border-accent/35 shadow-[0_2px_14px_rgba(37,150,235,0.16)] transition-[transform,opacity] duration-200 ease-out will-change-transform ${
              indicator.ready ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              transform: `translateY(${indicator.top}px)`,
              height: indicator.height || 40,
            }}
          >
            <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-accent shadow-[0_0_10px_rgba(37,150,235,0.9)]" />
          </div>

          {sections.map((section) => (
            <div key={section.title} className="relative z-10 space-y-1">
              <div
                className={`px-3 h-5 flex items-center text-[11px] font-semibold uppercase tracking-wider text-muted/80 whitespace-nowrap overflow-hidden transition-opacity duration-150 ${
                  isCompact ? 'opacity-0' : 'opacity-100'
                }`}
              >
                {section.title}
              </div>
              {section.items.map((item) => {
                const isLocked = !isAdmin && requiresUpgrade && PREMIUM_ROUTES.has(item.id);
                const isActive = !isLocked && activeTab === item.id;
                return (
                  <SidebarNavItem
                    key={item.id}
                    item={item}
                    isLocked={isLocked}
                    isActive={isActive}
                    isCompact={isCompact}
                    onRef={(el) => itemRefs.current.set(item.id, el)}
                    onLockedClick={(label) => openPricing('PRO', t('nav.requiresSubscription', { label }))}
                    onNavigate={mobileOpen && onCloseMobile ? onCloseMobile : undefined}
                  />
                );
              })}
            </div>
          ))}
        </nav>

        <SidebarFeedsFooter connectors={connectors} isCompact={isCompact} />
      </aside>
    </>
  );
});

Sidebar.displayName = 'Sidebar';
