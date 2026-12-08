import crypto from 'crypto';
import { Op } from 'sequelize';
import { NotificationDelivery as NotificationDeliveryModel } from '../models/index.js';
import type { NotificationDelivery } from '../types/index.js';

function toNotificationDelivery(n: any): NotificationDelivery {
  return {
    id: n.id,
    alertTriggerId: (n.alertTriggerId as string) || undefined,
    userId: n.userId,
    channel: n.channel as any,
    destination: (n.destination as string) || '',
    status: n.status as any,
    attempts: Number(n.attempts),
    maxAttempts: Number(n.maxAttempts),
    nextAttemptAt: n.nextAttemptAt ? Number(n.nextAttemptAt) : undefined,
    lastAttemptAt: n.lastAttemptAt ? Number(n.lastAttemptAt) : undefined,
    deliveredAt: n.deliveredAt ? Number(n.deliveredAt) : undefined,
    lastError: (n.lastError as string) || undefined,
    payload: n.payload ? JSON.parse(n.payload as string) : undefined,
    createdAt: Number(n.createdAt),
  };
}

export const notificationRepo = {
  async record(
    delivery: Partial<NotificationDelivery> & { userId: string; channel: any; destination?: string },
  ): Promise<NotificationDelivery> {
    const id = delivery.id || `notif_${crypto.randomUUID().substring(0, 16)}`;
    const now = delivery.createdAt || Date.now();
    const existing = await NotificationDeliveryModel.findByPk(id);

    if (existing) {
      await NotificationDeliveryModel.update(
        {
          status: delivery.status || 'pending',
          attempts: delivery.attempts ?? existing.attempts,
          nextAttemptAt: delivery.nextAttemptAt ?? existing.nextAttemptAt,
          lastAttemptAt: delivery.lastAttemptAt ?? existing.lastAttemptAt,
          deliveredAt: delivery.deliveredAt ?? existing.deliveredAt,
          lastError: delivery.lastError ?? existing.lastError,
        } as any,
        { where: { id } },
      );
    } else {
      await NotificationDeliveryModel.create({
        id,
        userId: delivery.userId,
        channel: delivery.channel,
        alertTriggerId: delivery.alertTriggerId,
        destination: delivery.destination,
        status: delivery.status || 'pending',
        maxAttempts: delivery.maxAttempts || 4,
        nextAttemptAt: delivery.nextAttemptAt,
        lastAttemptAt: delivery.lastAttemptAt,
        deliveredAt: delivery.deliveredAt,
        lastError: delivery.lastError,
        payload: delivery.payload ? JSON.stringify(delivery.payload) : undefined,
        createdAt: now,
        attempts: 0,
      } as any);
    }

    return {
      id,
      userId: delivery.userId,
      channel: delivery.channel,
      destination: delivery.destination || '',
      status: delivery.status || 'pending',
      attempts: existing ? existing.attempts : 0,
      maxAttempts: delivery.maxAttempts || 4,
      createdAt: now,
      ...delivery,
    } as any;
  },

  async create(
    delivery: Omit<NotificationDelivery, 'id' | 'createdAt' | 'attempts'>,
  ): Promise<NotificationDelivery> {
    const id = `notif_${crypto.randomUUID().substring(0, 16)}`;
    const now = Date.now();
    await NotificationDeliveryModel.create({
      id,
      userId: delivery.userId,
      channel: delivery.channel,
      alertTriggerId: delivery.alertTriggerId,
      destination: delivery.destination,
      status: delivery.status || 'pending',
      maxAttempts: delivery.maxAttempts || 4,
      nextAttemptAt: delivery.nextAttemptAt || now,
      lastAttemptAt: delivery.lastAttemptAt,
      deliveredAt: delivery.deliveredAt,
      lastError: delivery.lastError,
      payload: delivery.payload ? JSON.stringify(delivery.payload) : undefined,
      createdAt: now,
      attempts: 0,
    } as any);

    return {
      ...delivery,
      id,
      attempts: 0,
      maxAttempts: delivery.maxAttempts || 4,
      createdAt: now,
    };
  },

  async findPending(limit = 25): Promise<NotificationDelivery[]> {
    const deliveries = await NotificationDeliveryModel.findAll({
      where: {
        status: { [Op.in]: ['pending', 'sending'] },
        nextAttemptAt: { [Op.or]: [{ [Op.lte]: Date.now() }, null] },
      },
      order: [['created_at', 'ASC']],
      limit,
    });
    return deliveries.map(toNotificationDelivery);
  },

  async update(
    id: string,
    updates: Partial<
      Pick<
        NotificationDelivery,
        'status' | 'attempts' | 'nextAttemptAt' | 'lastAttemptAt' | 'deliveredAt' | 'lastError'
      >
    >,
  ): Promise<void> {
    await NotificationDeliveryModel.update(updates as any, { where: { id } });
  },

  async findById(id: string): Promise<NotificationDelivery | null> {
    const n = await NotificationDeliveryModel.findByPk(id);
    return n ? toNotificationDelivery(n) : null;
  },

  async findByStatus(status?: string, limit = 100): Promise<NotificationDelivery[]> {
    const where: any = status ? { status } : {};
    const deliveries = await NotificationDeliveryModel.findAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
    });
    return deliveries.map(toNotificationDelivery);
  },

  async findFailed(limit = 100): Promise<NotificationDelivery[]> {
    return this.findByStatus('failed', limit);
  },

  async countRecent24h(userId: string): Promise<number> {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    return NotificationDeliveryModel.count({
      where: { userId, createdAt: { [Op.gte]: cutoff } },
    });
  },
};

export default notificationRepo;
