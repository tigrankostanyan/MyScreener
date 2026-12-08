import React, { useState } from 'react';
import { Copy, Check, ExternalLink, Sliders } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

interface ProfileSummaryCardsProps {
  user: {
    id?: string;
    name?: string | null;
    email?: string | null;
    role?: string | null;
    createdAt?: string | number | null;
  } | null;
  role: string;
  isAdmin: boolean;
  plan: string;
  subscriptionStatus?: string | null;
  billingProvider?: string | null;
  isTrialActive: boolean;
  isTrialExpired: boolean;
  trialRemainingHours?: number | null;
  trialRemainingDays?: number | null;
  periodEndDate: string | null;
  maxActiveAlerts?: number;
  maxWatchlistItems?: number;
  connectedCount: number;
  totalConnectors: number;
  soundEnabled?: boolean;
  telegramConnected: boolean | null;
  onOpenSettings: () => void;
  onOpenPricing: () => void;
  onOpenBillingPortal: () => void;
}

export const ProfileSummaryCards: React.FC<ProfileSummaryCardsProps> = ({
  user,
  role,
  isAdmin,
  plan,
  subscriptionStatus,
  billingProvider,
  isTrialActive,
  isTrialExpired,
  trialRemainingHours,
  trialRemainingDays,
  periodEndDate,
  maxActiveAlerts,
  maxWatchlistItems,
  connectedCount,
  totalConnectors,
  soundEnabled,
  telegramConnected,
  onOpenSettings,
  onOpenPricing,
  onOpenBillingPortal,
}) => {
  const { t, tr, locale } = useI18n();
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = (id: string) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const initials = (user?.name || user?.email || 'U')
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(locale === 'ru' ? 'ru-RU' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '--';

  const providerLabel = billingProvider
    ? billingProvider.toUpperCase()
    : isAdmin
      ? t('profile.providerInternal')
      : t('profile.providerNone');

  const subscriptionBadgeText = () => {
    if (isAdmin) return t('profile.unrestricted');
    if (isTrialActive) {
      if (trialRemainingHours && trialRemainingHours <= 24) {
        return t('profile.trialHoursLeft', { hours: trialRemainingHours });
      }
      return t('profile.trialDaysLeft', { days: trialRemainingDays ?? 0 });
    }
    const raw = (subscriptionStatus || 'FREE').toUpperCase();
    if (raw === 'ACTIVE') return tr('ACTIVE', 'АКТИВЕН');
    if (raw === 'FREE') return tr('FREE', 'БЕСПЛАТНЫЙ');
    if (raw === 'EXPIRED') return tr('EXPIRED', 'ИСТЁК');
    if (raw === 'CANCELED' || raw === 'CANCELLED') return tr('CANCELED', 'ОТМЕНЁН');
    if (raw === 'TRIAL') return tr('TRIAL', 'ТРИАЛ');
    return raw;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      <section className="lg:col-span-7 bg-card border border-divider rounded-lg p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-divider">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-surface border border-divider flex items-center justify-center text-sm font-bold text-accent shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white truncate">{user?.name || t('profile.defaultUser')}</h2>
                  <Badge tone={isAdmin ? 'purple' : 'blue'}>{role}</Badge>
                </div>
                <p className="text-xs text-muted truncate mt-0.5">{user?.email || '--'}</p>
              </div>
            </div>
            <Badge tone="green" bordered>{t('profile.statusActive')}</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 py-4">
            <div className="flex items-center justify-between py-1 border-b border-divider/50">
              <span className="text-muted">{t('profile.memberSince')}</span>
              <span className="font-mono tabular-nums text-main font-medium">{memberSince}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-divider/50">
              <span className="text-muted">{t('profile.accountId')}</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-main text-[11px] max-w-[140px] truncate">
                  {user?.id || '--'}
                </span>
                {user?.id && (
                  <button
                    onClick={() => handleCopyId(user.id!)}
                    className="text-muted hover:text-white transition-colors cursor-pointer"
                    title={t('profile.copyAccountId')}
                  >
                    {copiedId ? <Check size={12} className="text-bid" /> : <Copy size={12} />}
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-divider/50">
              <span className="text-muted">{t('profile.liveFeeds')}</span>
              <span className="font-mono tabular-nums text-main font-medium">
                {totalConnectors > 0
                  ? t('profile.feedsConnected', { connected: connectedCount, total: totalConnectors })
                  : t('profile.connecting')}
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-divider/50">
              <span className="text-muted">{t('profile.auth')}</span>
              <span className="font-mono text-main font-medium">HttpOnly Cookie</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-divider flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-muted">{t('profile.notifications')}</span>
            <Badge tone={soundEnabled ? 'green' : 'neutral'}>
              {soundEnabled ? t('profile.audioOn') : t('profile.audioOff')}
            </Badge>
            <Badge tone={telegramConnected ? 'green' : 'neutral'}>
              {telegramConnected === null
                ? t('profile.tgLoading')
                : telegramConnected
                  ? t('profile.tgConnected')
                  : t('profile.tgNotLinked')}
            </Badge>
          </div>
          <button
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline font-medium cursor-pointer"
          >
            <Sliders size={12} />
            <span>{t('profile.settingsLink')}</span>
          </button>
        </div>
      </section>

      <section className="lg:col-span-5 bg-card border border-divider rounded-lg p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-divider">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">{t('profile.currentPlan')}</div>
              <div className="text-lg font-bold text-white mt-0.5 font-mono">{plan}</div>
            </div>
            <Badge
              tone={
                isAdmin || subscriptionStatus === 'active'
                  ? 'green'
                  : isTrialActive
                    ? 'yellow'
                    : isTrialExpired
                      ? 'red'
                      : 'neutral'
              }
              bordered
            >
              {subscriptionBadgeText()}
            </Badge>
          </div>

          <div className="space-y-2.5 py-4">
            <div className="flex items-center justify-between py-1 border-b border-divider/50">
              <span className="text-muted">{t('profile.billingProvider')}</span>
              <span className="font-mono text-main font-medium">{providerLabel}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-divider/50">
              <span className="text-muted">{isTrialActive ? t('profile.trialEnds') : t('profile.periodEnd')}</span>
              <span className="font-mono tabular-nums text-main font-medium">{periodEndDate || '--'}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-divider/50">
              <span className="text-muted">{t('profile.alertLimit')}</span>
              <span className="font-mono tabular-nums text-main font-medium">
                {isAdmin ? t('profile.unlimited') : maxActiveAlerts ?? '--'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-divider/50">
              <span className="text-muted">{t('profile.watchlistCapacity')}</span>
              <span className="font-mono tabular-nums text-main font-medium">
                {isAdmin
                  ? t('profile.unlimited')
                  : maxWatchlistItems !== undefined
                    ? t('profile.symbolsCount', { count: maxWatchlistItems })
                    : '--'}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-divider flex items-center gap-2">
          <button
            onClick={onOpenPricing}
            className="flex-1 py-2 px-3 rounded-md bg-accent hover:bg-accent/90 text-white font-semibold transition-colors cursor-pointer text-center"
          >
            {isAdmin ? t('profile.viewPlans') : plan === 'FREE' ? t('profile.upgradePlan') : t('profile.changePlan')}
          </button>
          {billingProvider === 'stripe' && (
            <button
              onClick={onOpenBillingPortal}
              className="py-2 px-3 rounded-md bg-surface hover:bg-panel border border-divider text-main font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>{t('profile.portal')}</span>
              <ExternalLink size={12} />
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
