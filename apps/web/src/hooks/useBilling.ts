import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { fetchPlans, fetchSubscription } from '@/lib/api';
import type { ActionResult } from '@/types/index';
import type { PlanDefinition, UserSubscription } from '@/types/index';

export interface UseBillingResult {
  subscription: UserSubscription | null;
  setSubscription: React.Dispatch<React.SetStateAction<UserSubscription | null>>;
  plans: PlanDefinition[];
  openPricing: (highlightPlan?: string, reason?: string | null) => void;
  refreshSubscription: () => Promise<void>;
  refreshPlans: () => Promise<void>;
  handleStartCheckout: (planId: string, interval: 'monthly' | 'annual') => Promise<ActionResult>;
  handleOpenBillingPortal: () => Promise<void>;
}

export function useBilling(enabled: boolean): UseBillingResult {
  const navigate = useNavigate();
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [plans, setPlans] = useState<PlanDefinition[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetchSubscription()
      .then((d) => !cancelled && setSubscription(d))
      .catch(() => {});
    fetchPlans()
      .then((d) => !cancelled && setPlans(d))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const openPricing = useCallback(
    (plan = 'PRO', reason: string | null = null) => {
      const params = new URLSearchParams();
      if (plan) params.set('plan', plan);
      if (reason) params.set('reason', reason);
      navigate({ href: `/pricing?${params.toString()}` });
    },
    [navigate],
  );

  const refreshSubscription = useCallback(async (): Promise<void> => {
    try {
      setSubscription(await fetchSubscription());
    } catch {
    }
  }, []);

  const refreshPlans = useCallback(async (): Promise<void> => {
    try {
      setPlans(await fetchPlans());
    } catch {
    }
  }, []);

  const handleStartCheckout = useCallback(
    async (planId: string, interval: 'monthly' | 'annual'): Promise<ActionResult> => {
      navigate({ href: `/pricing?plan=${encodeURIComponent(planId)}&interval=${interval === 'annual' ? 'yearly' : 'monthly'}` });
      return { ok: true };
    },
    [navigate],
  );

  const handleOpenBillingPortal = useCallback(async (): Promise<void> => {
    navigate({ href: '/pricing' });
  }, [navigate]);

  return {
    subscription,
    setSubscription,
    plans,
    openPricing,
    refreshSubscription,
    refreshPlans,
    handleStartCheckout,
    handleOpenBillingPortal,
  };
}
