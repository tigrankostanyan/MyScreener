import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Sparkles, Zap, Shield, Hourglass, AlertTriangle } from 'lucide-react';
import { useApp, useAlertTriggers } from '@/providers/AppProviders';
import type { AlertTrigger } from '@/types/index';
import { LanguageSwitcher, useI18n } from '@/i18n';
import { AlertsDropdown } from './AlertsDropdown';
import { UserMenuDropdown } from './UserMenuDropdown';

export const RightControls: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const {
    user,
    signOut,
    subscription,
    trial,
    openPricing,
    openSymbolFocus,
    handleMarkAlertRead,
    handleClearAlertTriggers,
  } = useApp();
  const alertTriggers = useAlertTriggers();

  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const alertsContainerRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const unreadAlerts = alertTriggers.filter((t) => !t.read);
  const isAdmin = (user?.role ?? '').toUpperCase() === 'ADMIN';
  const plan = isAdmin ? 'ADMIN' : subscription?.plan ?? 'FREE';
  const isTrialActive = trial?.status === 'active';
  const isTrialExpired = trial?.status === 'expired';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (alertsContainerRef.current && !alertsContainerRef.current.contains(target)) {
        setShowAlertsDropdown(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserDropdown(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowAlertsDropdown(false);
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleAlertClick = (alert: AlertTrigger) => {
    handleMarkAlertRead(alert.id);
    const exchange = alert.exchange ?? 'BINANCE';
    const marketType = alert.marketType ?? 'SPOT';
    openSymbolFocus(alert.symbol, exchange as any, marketType as any);
    setShowAlertsDropdown(false);
  };

  const handleMarkAllRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    handleClearAlertTriggers();
  };

  return (
    <div className="flex items-center gap-2 shrink-0">
      <LanguageSwitcher variant="compact" />

      {!isAdmin && isTrialActive && trial ? (
        <button
          onClick={() => openPricing()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-bid/40 bg-bid/12 text-bid hover:bg-bid/20 transition text-xs font-semibold cursor-pointer"
          title={t('controls.trialActiveTitle')}
        >
          <Hourglass size={13} />
          <span className="hidden sm:inline">
            {trial.remainingHours && trial.remainingHours <= 24
              ? t('controls.trialHoursLeft', { hours: trial.remainingHours })
              : t('controls.trialDaysLeft', { days: trial.remainingDays })}
          </span>
          <span className="sm:hidden">
            {trial.remainingHours && trial.remainingHours <= 24
              ? t('controls.trialHoursShort', { hours: trial.remainingHours })
              : t('controls.trialDaysShort', { days: trial.remainingDays })}
          </span>
          <span className="text-[11px] px-1.5 py-0.5 rounded bg-bid/20 font-bold">{t('controls.upgrade')}</span>
        </button>
      ) : !isAdmin && isTrialExpired ? (
        <button
          onClick={() => openPricing()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ask/45 bg-ask/15 text-ask hover:bg-ask/25 transition text-xs font-semibold cursor-pointer"
          title={t('controls.trialExpiredTitle')}
        >
          <AlertTriangle size={13} />
          <span>{t('controls.trialExpiredCta')}</span>
        </button>
      ) : (
        <button
          onClick={() => (isAdmin ? navigate({ to: '/admin' }) : openPricing())}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            plan === 'ADVANCED' || plan === 'PRO'
              ? 'bg-accent/15 border-accent/40 text-accent hover:bg-accent/25'
              : plan === 'ADMIN'
                ? 'bg-[#168FD6]/15 border-[#168FD6]/40 text-[#24C4E8] hover:bg-[#168FD6]/25'
                : 'bg-accent hover:bg-accent/90 border-accent text-white shadow-sm'
          }`}
          title={isAdmin ? 'Open Admin Panel' : t('controls.viewPlanBilling')}
        >
          {plan === 'ADVANCED' ? <Sparkles size={13} /> : plan === 'PRO' ? <Zap size={13} /> : <Shield size={13} />}
          <span className={plan === 'FREE' ? '' : 'font-mono text-xs'}>
            {plan === 'FREE' ? t('controls.upgradeToPro') : plan}
          </span>
        </button>
      )}

      <AlertsDropdown
        containerRef={alertsContainerRef}
        open={showAlertsDropdown}
        onToggle={() => setShowAlertsDropdown((v) => !v)}
        unreadAlerts={unreadAlerts}
        onAlertClick={handleAlertClick}
        onMarkAllRead={handleMarkAllRead}
        onViewAll={() => {
          navigate({ href: '/alerts' });
          setShowAlertsDropdown(false);
        }}
      />

      <UserMenuDropdown
        containerRef={userMenuRef}
        open={showUserDropdown}
        onToggle={() => setShowUserDropdown((v) => !v)}
        user={user}
        plan={plan}
        onNavigateProfile={() => {
          navigate({ href: '/profile' });
          setShowUserDropdown(false);
        }}
        onOpenPricing={() => {
          openPricing();
          setShowUserDropdown(false);
        }}
        onNavigateSettings={() => {
          navigate({ href: '/settings' });
          setShowUserDropdown(false);
        }}
        onLogout={async () => {
          try {
            await signOut();
          } catch (err) {
            console.error('[RightControls] Logout failed:', err);
            navigate({ href: '/login', replace: true });
          }
        }}
      />
    </div>
  );
};
