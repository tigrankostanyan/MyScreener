import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { ArrowLeft, Check, CreditCard, RefreshCw, ShieldCheck } from 'lucide-react';
import type { SubscriptionPlanId, UserSubscription, PlanDefinition } from '@/types/index';
import {
  fetchPlans,
  fetchSubscription,
  fetchManualPaymentConfig,
  fetchMyPaymentReceipts,
  submitPaymentReceipt,
} from '@/lib/api';
import type { ManualPaymentConfig, PaymentReceiptRow } from '@/lib/api';
import { Badge } from '@/components/ui/Badge';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { PricingCard } from '@/components/Billing/PricingCard';
import { ManualPaymentPanel } from '@/components/Billing/ManualPaymentPanel';
import { PaymentReceiptsList, PricingSkeleton } from '@/components/Billing/PaymentReceiptsList';
import { formatDate, getPlanCards, PLAN_ORDER } from '@/components/Billing/planCardsData';
import { useApp } from '@/providers/AppProviders';
import { useI18n } from '@/i18n';

export const Route = createFileRoute('/_app/pricing')({
  component: PricingPage,
});

function PricingPage() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const planCards = useMemo(() => getPlanCards(locale), [locale]);
  const {
    plans: cachedPlans,
    subscription: cachedSubscription,
    refreshPlans,
    refreshSubscription,
  } = useApp();

  const [plans, setPlans] = useState<PlanDefinition[]>(cachedPlans);
  const [subscription, setSubscription] = useState<UserSubscription | null>(cachedSubscription);
  const [manualConfig, setManualConfig] = useState<ManualPaymentConfig | null>(null);
  const [receipts, setReceipts] = useState<PaymentReceiptRow[]>([]);
  const [interval, setInterval] = useState<'monthly' | 'yearly'>('yearly');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId | null>(null);
  const [reasonMessage, setReasonMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(cachedPlans.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshedOk, setRefreshedOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const paySectionRef = useRef<HTMLDivElement>(null);

  const loadData = async (reloadReceipts = true, isManualRefresh = false) => {
    const startedAt = Date.now();
    try {
      setError(null);
      if (isManualRefresh) {
        setRefreshing(true);
        setRefreshedOk(false);
      }
      const [p, sub, cfg] = await Promise.all([
        fetchPlans(),
        fetchSubscription(),
        fetchManualPaymentConfig(),
      ]);
      setPlans(p);
      setSubscription(sub);
      setManualConfig(cfg);
      if (isManualRefresh) {
        void refreshPlans();
        void refreshSubscription();
      }
      if (reloadReceipts) {
        try {
          setReceipts(await fetchMyPaymentReceipts());
        } catch {
          setReceipts([]);
        }
      }
      if (isManualRefresh) {
        const remaining = 350 - (Date.now() - startedAt);
        if (remaining > 0) await new Promise((r) => setTimeout(r, remaining));
        setRefreshedOk(true);
        setTimeout(() => setRefreshedOk(false), 1800);
      }
    } catch (err: any) {
      setError(err?.message || t('billing.page.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    const params = new URLSearchParams(window.location.search);
    const plan = params.get('plan');
    if (plan === 'FREE' || plan === 'PRO' || plan === 'ADVANCED') setSelectedPlan(plan);
    const billingInterval = params.get('interval');
    if (billingInterval === 'monthly' || billingInterval === 'yearly') setInterval(billingInterval);
    const reason = params.get('reason');
    if (reason) setReasonMessage(reason);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const priceFor = useMemo(() => {
    const byId: Record<string, PlanDefinition> = {};
    plans.forEach((p) => (byId[p.id] = p));
    return {
      monthly: (id: SubscriptionPlanId) => byId[id]?.priceMonthlyUsd ?? 0,
      yearly: (id: SubscriptionPlanId) => byId[id]?.priceYearlyUsd ?? 0,
    };
  }, [plans]);

  const currentPlan: SubscriptionPlanId = subscription?.plan || 'FREE';
  const currentStatus = subscription?.status || 'free';
  const isActivePaid = (currentPlan === 'PRO' || currentPlan === 'ADVANCED') && currentStatus === 'active';
  const activeReceipt = receipts.find((r) => r.status === 'pending');
  const lastApproved = receipts.find((r) => r.status === 'approved');

  const handlePay = (planId: SubscriptionPlanId) => {
    setSelectedPlan(planId);
    setSuccess(null);
    setError(null);
    setTimeout(() => paySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const handleSubmitReceipt = async (payload: {
    plan: SubscriptionPlanId;
    interval: 'monthly' | 'yearly';
    imageData: string;
    mimeType: string;
    note?: string;
  }): Promise<boolean> => {
    setError(null);
    setSuccess(null);
    try {
      await submitPaymentReceipt(payload);
      setSuccess(t('billing.page.receiptSubmitted'));
      setReceipts(await fetchMyPaymentReceipts());
      return true;
    } catch (err: any) {
      setError(err?.message || t('billing.page.receiptSubmitError'));
      return false;
    }
  };

  const panelPlan = selectedPlan && planCards[selectedPlan];
  const panelPrice = selectedPlan
    ? interval === 'yearly'
      ? priceFor.yearly(selectedPlan)
      : priceFor.monthly(selectedPlan)
    : 0;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[radial-gradient(ellipse_at_top,rgba(37,150,235,0.08),transparent_55%)]">
      <div className="w-full px-5 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4 pb-5 border-b border-divider/60">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#168FD6]/20 to-[#24C4E8]/10 border border-[#24C4E8]/30 flex items-center justify-center p-2 shadow-[0_0_24px_rgba(36,196,232,0.14)]">
              <BrandLogo lockup="symbol" theme="dark" size={28} responsive />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white tracking-tight">{t('billing.page.title')}</h1>
              <p className="text-xs text-muted mt-0.5">{t('billing.page.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.navigate({ to: '/screener' })}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface/90 hover:bg-panel border border-divider hover:border-accent/40 text-main hover:text-white text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>{t('billing.page.backToTerminal')}</span>
          </button>
        </div>

        {error && <MessageBanner type="error" onDismiss={() => setError(null)}>{error}</MessageBanner>}
        {success && <MessageBanner type="success" onDismiss={() => setSuccess(null)}>{success}</MessageBanner>}
        {reasonMessage && (
          <MessageBanner type="info" onDismiss={() => setReasonMessage(null)}>{reasonMessage}</MessageBanner>
        )}

        {loading && plans.length === 0 ? (
          <PricingSkeleton />
        ) : (
          <>
            <div className="bg-card/90 border border-divider/80 rounded-2xl px-5 py-3.5 flex flex-wrap items-center gap-3 text-xs shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-bid/10 border border-bid/25 flex items-center justify-center shrink-0">
                  <ShieldCheck size={15} className="text-bid" />
                </span>
                <span className="font-semibold text-muted">
                  {t('billing.page.currentPlan')} <span className="font-extrabold text-white">{currentPlan}</span>
                </span>
                {currentStatus === 'active' && <Badge tone="green" size="sm">{t('billing.page.status.active')}</Badge>}
                {(currentStatus === 'expired' || currentStatus === 'cancelled' || currentStatus === 'past_due') && (
                  <Badge tone="red" size="sm">{t(`billing.page.status.${currentStatus}` as const)}</Badge>
                )}
              </div>
              {subscription?.currentPeriodEnd && isActivePaid && (
                <span className="text-muted flex items-center gap-1.5 pl-1 border-l border-divider/70">
                  <CreditCard size={13} />
                  {t('billing.page.activeUntil', { date: formatDate(locale, subscription.currentPeriodEnd) })}
                </span>
              )}
              {lastApproved && (
                <span className="text-bid flex items-center gap-1.5">
                  <Check size={13} /> {t('billing.page.lastPaymentApproved', { date: formatDate(locale, lastApproved.reviewedAt) })}
                </span>
              )}
              <button
                type="button"
                onClick={() => loadData(true, true)}
                disabled={refreshing}
                className={`ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer disabled:opacity-75 ${
                  refreshedOk
                    ? 'bg-bid/15 border-bid/40 text-bid'
                    : 'bg-surface hover:bg-panel border-divider/80 hover:border-accent/40 text-main hover:text-white'
                }`}
              >
                {refreshedOk ? (
                  <>
                    <Check size={12} />
                    <span>{t('billing.page.updated')}</span>
                  </>
                ) : (
                  <>
                    <RefreshCw size={12} className={refreshing ? 'animate-spin text-accent' : ''} />
                    <span>{refreshing ? t('billing.page.refreshing') : t('billing.page.refreshStatus')}</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 pt-1">
              <div className="inline-flex items-center gap-1 bg-card p-1 rounded-xl border border-divider shadow-inner text-xs">
                <button
                  type="button"
                  onClick={() => setInterval('monthly')}
                  className={`px-4 py-1.5 rounded-lg transition font-semibold cursor-pointer ${
                    interval === 'monthly' ? 'bg-panel text-white shadow-sm' : 'text-muted hover:text-white'
                  }`}
                >
                  {t('billing.page.monthly')}
                </button>
                <button
                  type="button"
                  onClick={() => setInterval('yearly')}
                  className={`px-4 py-1.5 rounded-lg transition font-semibold flex items-center gap-1.5 cursor-pointer ${
                    interval === 'yearly'
                      ? 'bg-gradient-to-r from-[#168FD6] to-[#24C4E8] text-white font-bold shadow-md shadow-[#168FD6]/25'
                      : 'text-muted hover:text-white'
                  }`}
                >
                  <span>{t('billing.page.annual')}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold ${
                    interval === 'yearly' ? 'bg-white/20 text-white' : 'bg-bid/15 text-bid'
                  }`}>
                    {t('billing.page.saveBadge')}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-1">
              {PLAN_ORDER.map((id) => {
                const card = planCards[id];
                return (
                  <PricingCard
                    key={id}
                    planId={id}
                    name={card.name}
                    description={card.description}
                    icon={card.icon}
                    priceMonthly={priceFor.monthly(id)}
                    priceYearly={priceFor.yearly(id)}
                    freeForever={priceFor.monthly(id) <= 0}
                    features={card.features}
                    isCurrent={currentPlan === id}
                    isHighlighted={selectedPlan === id}
                    badgeLabel={card.badgeLabel}
                    interval={interval}
                    onPay={() => handlePay(id)}
                    accentColor={card.accentColor}
                    buttonTextColor={card.buttonTextColor}
                  />
                );
              })}
            </div>

            {selectedPlan && panelPlan && (
              <ManualPaymentPanel
                key={selectedPlan}
                panelRef={paySectionRef}
                selectedPlan={selectedPlan}
                panelPlan={panelPlan}
                panelPrice={panelPrice}
                interval={interval}
                manualConfig={manualConfig}
                activeReceipt={activeReceipt}
                onClose={() => setSelectedPlan(null)}
                onError={setError}
                onSubmitReceipt={handleSubmitReceipt}
              />
            )}

            <PaymentReceiptsList receipts={receipts} />
          </>
        )}
      </div>
    </div>
  );
}
