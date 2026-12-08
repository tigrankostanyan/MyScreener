import crypto from 'crypto';
import {
  Subscription as SubscriptionModel,
  BillingEvent as BillingEventModel,
  BillingWebhookEvent as BillingWebhookEventModel,
} from '../models/index.js';
import type {
  BillingEvent,
  SubscriptionPlanId,
  SubscriptionStatus,
  UserSubscription,
} from '../types/index.js';

function toSubscription(s: any): UserSubscription {
  const now = Date.now();
  return {
    userId: s.userId,
    plan: (s.plan as SubscriptionPlanId) || 'FREE',
    status: (s.status as SubscriptionStatus) || 'active',
    billingProvider: (s.billingProvider as string) || 'manual',
    externalCustomerId: (s.externalCustomerId as string) || undefined,
    externalSubscriptionId: (s.externalSubscriptionId as string) || undefined,
    currentPeriodStart: Number(s.currentPeriodStart) || now,
    currentPeriodEnd: Number(s.currentPeriodEnd) || now + 30 * 24 * 60 * 60 * 1000,
    cancelAtPeriodEnd: Boolean(s.cancelAtPeriodEnd),
    trialEndsAt: s.trialEndsAt ? Number(s.trialEndsAt) : undefined,
    createdAt: Number(s.createdAt) || now,
    updatedAt: Number(s.updatedAt) || now,
  };
}

function toBillingEvent(e: any): BillingEvent {
  return {
    id: e.id,
    userId: e.userId,
    eventType: e.eventType as any,
    plan: (e.plan as any) || undefined,
    provider: e.provider,
    details: e.details ? JSON.parse(e.details as string) : undefined,
    ipAddress: (e.ipAddress as string) || undefined,
    createdAt: Number(e.createdAt),
  };
}

async function upsertRow(data: Partial<UserSubscription> & { userId: string }): Promise<void> {
  const existing = await SubscriptionModel.findByPk(data.userId);
  const now = Date.now();
  const payload = { ...data, updatedAt: now };
  if (existing) {
    await SubscriptionModel.update(payload as any, { where: { userId: data.userId } });
  } else {
    await SubscriptionModel.create({ ...payload, createdAt: data.createdAt || now } as any);
  }
}

export const subscriptionRepo = {
  async getByUser(userId: string): Promise<UserSubscription> {
    const sub = await SubscriptionModel.findByPk(userId);
    if (!sub) {
      const now = Date.now();
      const defaultSub: UserSubscription = {
        userId,
        plan: 'FREE',
        status: 'active',
        billingProvider: 'manual',
        currentPeriodStart: now,
        currentPeriodEnd: now + 365 * 24 * 60 * 60 * 1000,
        cancelAtPeriodEnd: false,
        createdAt: now,
        updatedAt: now,
      };
      await upsertRow(defaultSub);
      return defaultSub;
    }
    return toSubscription(sub);
  },

  async save(sub: UserSubscription): Promise<void> {
    await upsertRow(sub);
  },

  async updatePlan(
    userId: string,
    plan: SubscriptionPlanId,
    status: SubscriptionStatus = 'active',
    provider = 'stripe',
    externalSubId?: string,
    externalCustId?: string,
  ): Promise<UserSubscription> {
    const existing = await this.getByUser(userId);
    const updated: UserSubscription = {
      ...existing,
      plan,
      status,
      billingProvider: provider,
      externalSubscriptionId: externalSubId || existing.externalSubscriptionId,
      externalCustomerId: externalCustId || existing.externalCustomerId,
      updatedAt: Date.now(),
    };
    await upsertRow(updated);
    return updated;
  },

  async update(userId: string, updates: Partial<UserSubscription>): Promise<UserSubscription> {
    const existing = await this.getByUser(userId);
    const updated: UserSubscription = {
      ...existing,
      ...updates,
      userId,
      updatedAt: Date.now(),
    };
    await upsertRow(updated);
    return updated;
  },

  async recordBillingEvent(event: Omit<BillingEvent, 'id' | 'createdAt'>): Promise<BillingEvent> {
    const id = `bevt_${crypto.randomUUID().substring(0, 12)}`;
    const created = await BillingEventModel.create({
      id,
      userId: event.userId,
      eventType: event.eventType,
      plan: event.plan,
      provider: event.provider,
      details: event.details ? JSON.stringify(event.details) : undefined,
      ipAddress: event.ipAddress,
      createdAt: Date.now(),
    } as any);
    return { ...event, id, createdAt: Number(created.createdAt) };
  },

  async getBillingEvents(userId: string, limit = 50): Promise<BillingEvent[]> {
    const events = await BillingEventModel.findAll({
      where: { userId },
      order: [['created_at', 'DESC']],
      limit,
    });
    return events.map(toBillingEvent);
  },

  async isWebhookProcessed(eventId: string): Promise<boolean> {
    const ev = await BillingWebhookEventModel.findByPk(eventId);
    return ev !== null;
  },

  async recordWebhook(
    eventId: string,
    provider: string,
    eventType: string,
    payloadHash?: string,
    status = 'PROCESSED',
  ): Promise<void> {
    await BillingWebhookEventModel.create({
      eventId,
      provider,
      eventType,
      payloadHash,
      status,
      processedAt: Date.now(),
    } as any);
  },
};

export default subscriptionRepo;
