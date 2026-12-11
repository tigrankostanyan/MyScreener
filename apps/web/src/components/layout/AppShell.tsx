import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useRouterState } from '@tanstack/react-router';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { SubscriptionPaywall } from '@/components/Billing/SubscriptionPaywall';
import { useApp } from '@/providers/AppProviders';
import { useI18n } from '@/i18n';
import { isPublicScreenerRoute } from '@/lib/publicPreview';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { t } = useI18n();
  const {
    isAuthenticated,
    isLoading,
    openPricing,
    requiresUpgrade,
    subscriptionStatus,
    user,
  } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isRouterLoading = useRouterState({ select: (s) => s.isLoading });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isPublicPreview = isPublicScreenerRoute(pathname);
  const allowGuestAccess = !isAuthenticated && isPublicPreview;

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !allowGuestAccess) {
      const target = pathname.startsWith('/admin') ? '/admin/login' : '/login';
      navigate({ to: target, replace: true });
    }
  }, [allowGuestAccess, isAuthenticated, isLoading, navigate, pathname]);

  if (!isPublicPreview && (!mounted || isLoading)) {
    return (
      <div className="flex h-screen items-center justify-center bg-primary text-main">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin" />
          <p className="text-[10px] font-mono uppercase tracking-widest text-muted">{t('shell.loadingWorkspace')}</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !allowGuestAccess) {
    return (
      <div className="flex h-screen items-center justify-center bg-primary text-main">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin" />
          <p className="text-[10px] font-mono uppercase tracking-widest text-muted">{t('shell.redirectingSignIn')}</p>
        </div>
      </div>
    );
  }

  const isProfilePage = pathname === '/profile';
  const isPricingPage = pathname === '/pricing';
  const isAdmin = (user?.role ?? '').toUpperCase() === 'ADMIN';
  const showPaywall = !allowGuestAccess && !isAdmin && requiresUpgrade && !isProfilePage && !isPricingPage;

  const isExpired =
    subscriptionStatus === 'expired' ||
    subscriptionStatus === 'cancelled' ||
    subscriptionStatus === 'past_due';

  const overlayTitle = isExpired
    ? t('shell.subscriptionExpiredTitle')
    : t('shell.activePlanRequiredTitle');
  const overlayDescription = isExpired
    ? t('shell.subscriptionExpiredDesc')
    : t('shell.activePlanRequiredDesc');

  return (
    <div className="flex h-screen overflow-hidden bg-primary text-main">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex flex-col flex-1 min-w-0">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="relative flex-1 flex flex-col overflow-y-auto min-h-0">
          {isRouterLoading && (
            <div className="absolute top-0 left-0 right-0 h-[2px] z-[60] overflow-hidden bg-accent/15 pointer-events-none">
              <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-accent to-cyan animate-route-bar" />
            </div>
          )}
          <div
            key={pathname}
            className={
              showPaywall
                ? 'pointer-events-none select-none opacity-40 flex-1 flex flex-col min-h-0 animate-page-enter'
                : 'flex-1 flex flex-col min-h-0 animate-page-enter'
            }
          >
            {children}
          </div>
          {showPaywall && (
            <SubscriptionPaywall
              title={overlayTitle}
              description={overlayDescription}
              buttonText={t('shell.viewPlans')}
              onUpgrade={() => openPricing('PRO', overlayTitle)}
            />
          )}
        </main>
      </div>
    </div>
  );
};
