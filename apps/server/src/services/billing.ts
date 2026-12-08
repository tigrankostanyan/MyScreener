import { subscriptionRepo } from '../repositories/index.js';
import { UsageService } from './billing/UsageService.js';
import { cmsService } from './cms.js';

export const billingService = {
  isConfigured(): boolean {
    return false;
  },

  getConfig() {
    return {
      configured: false,
      provider: null,
    };
  },

  async getPlans() {
    const plans = await cmsService.getEffectivePlans();
    return {
      plans: plans.filter((p) => p.enabled),
      billingConfigured: false,
    };
  },

  async getSubscription(userId: string) {
    const subscription = await subscriptionRepo.getByUser(userId);
    const usage = await UsageService.getInstance().getUsage(userId);
    return { subscription, usage, billingConfigured: false };
  },

  async getEvents(userId: string) {
    return subscriptionRepo.getBillingEvents(userId);
  },
};

export default billingService;
