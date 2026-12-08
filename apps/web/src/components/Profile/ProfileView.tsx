import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { User, CreditCard, LogOut, RefreshCw } from 'lucide-react';
import { useApp } from '@/providers/AppProviders';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatTime } from '@/lib/format';
import { useI18n } from '@/i18n';
import {
  fetchBillingHistory,
  type BillingEvent,
  fetchCurrentUser,
  fetchTelegramStatus,
} from '@/lib/api';
import { ProfileSummaryCards } from './ProfileSummaryCards';
import { ProfileBillingHistory } from './ProfileBillingHistory';
import { ProfileDangerZone } from './ProfileDangerZone';

export const ProfileView: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const {
    user,
    setUser,
    trial,
    subscription,
    subscriptionStatus,
    plans,
    connectors,
    settings,
    openPricing,
    handleOpenBillingPortal,
    signOut,
  } = useApp();

  const [billingEvents, setBillingEvents] = useState<BillingEvent[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [telegramConnected, setTelegramConnected] = useState<boolean | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadBillingHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const events = await fetchBillingHistory();
      setBillingEvents(Array.isArray(events) ? events : []);
    } catch (err: any) {
      setHistoryError(err?.message || t('profile.errHistory'));
    } finally {
      setIsLoadingHistory(false);
    }
  }, [t]);

  useEffect(() => {
    loadBillingHistory();
    fetchTelegramStatus()
      .then((res) => setTelegramConnected(Boolean(res?.connected)))
      .catch(() => setTelegramConnected(false));
  }, [loadBillingHistory]);

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      const [userData] = await Promise.allSettled([
        fetchCurrentUser(),
        loadBillingHistory(),
        fetchTelegramStatus()
          .then((res) => setTelegramConnected(Boolean(res?.connected)))
          .catch(() => setTelegramConnected(false)),
      ]);
      if (userData.status === 'fulfilled' && userData.value?.user) {
        setUser(userData.value.user);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await signOut();
    } catch {
      navigate({ href: '/login', replace: true });
    }
  };

  const handleAccountDeleted = async () => {
    try {
      await signOut();
    } catch {
    }
    navigate({ href: '/login', replace: true });
  };

  const role = user?.role ?? 'USER';
  const isAdmin = role.toUpperCase() === 'ADMIN';
  const plan = isAdmin ? 'ADMIN' : (subscription?.plan ?? 'FREE');
  const isTrialActive = trial?.status === 'active';
  const isTrialExpired = trial?.status === 'expired';

  const currentPlanDef = useMemo(
    () => plans.find((p) => p.id === (subscription?.plan ?? 'FREE')),
    [plans, subscription?.plan],
  );

  const periodEndDate = subscription?.currentPeriodEnd
    ? formatTime(subscription.currentPeriodEnd)
    : trial?.trialEndDate
      ? formatTime(trial.trialEndDate)
      : null;

  const configuredConnectors = connectors.filter((c) => c.status !== 'NOT_CONFIGURED');
  const connectedCount = configuredConnectors.filter((c) => c.connected).length;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary text-xs">
      <div className="flex-none">
        <PageHeader
          icon={<User size={18} />}
          title={t('profile.title')}
          subtitle={t('profile.subtitle')}
          actions={
            <div className="flex items-center gap-2">
              <button
                onClick={handleRefreshAll}
                disabled={isRefreshing}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface hover:bg-panel border border-divider text-muted hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
                <span>{t('profile.refresh')}</span>
              </button>
              <button
                onClick={() => openPricing()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-accent hover:bg-accent/90 text-white font-semibold transition-colors cursor-pointer"
              >
                <CreditCard size={13} />
                <span>{t('profile.plans')}</span>
              </button>
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface hover:bg-ask/15 border border-divider hover:border-ask/40 text-muted hover:text-ask font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <LogOut size={13} />
                <span>{isLoggingOut ? t('profile.signingOut') : t('profile.signOut')}</span>
              </button>
            </div>
          }
        />
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        <ProfileSummaryCards
          user={user}
          role={role}
          isAdmin={isAdmin}
          plan={plan}
          subscriptionStatus={subscriptionStatus}
          billingProvider={subscription?.billingProvider}
          isTrialActive={isTrialActive}
          isTrialExpired={isTrialExpired}
          trialRemainingHours={trial?.remainingHours}
          trialRemainingDays={trial?.remainingDays}
          periodEndDate={periodEndDate}
          maxActiveAlerts={currentPlanDef?.limits.maxActiveAlerts}
          maxWatchlistItems={currentPlanDef?.limits.maxWatchlistItems}
          connectedCount={connectedCount}
          totalConnectors={configuredConnectors.length}
          soundEnabled={settings?.soundEnabled}
          telegramConnected={telegramConnected}
          onOpenSettings={() => navigate({ to: '/settings' })}
          onOpenPricing={() => openPricing()}
          onOpenBillingPortal={handleOpenBillingPortal}
        />

        <ProfileBillingHistory
          billingEvents={billingEvents}
          isLoading={isLoadingHistory}
          error={historyError}
        />

        <ProfileDangerZone onDeleted={handleAccountDeleted} />
      </div>
    </div>
  );
};
