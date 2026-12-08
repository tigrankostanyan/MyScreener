import { AlertTrigger, NotificationChannelType, NotificationDelivery } from '../../types/index.js';
import { notificationRepo } from '../../repositories/index.js';

export class NotificationQueue {
  private static instance: NotificationQueue;

  private constructor() {
  }

  public static getInstance(): NotificationQueue {
    if (!NotificationQueue.instance) {
      NotificationQueue.instance = new NotificationQueue();
    }
    return NotificationQueue.instance;
  }

  public async enqueue(
    trigger: AlertTrigger,
    channel: NotificationChannelType,
    destination: string
  ): Promise<NotificationDelivery> {
    if (!trigger.userId) {
      throw new Error('NotificationQueue.enqueue requires a trigger bound to a registered user');
    }

    const job = await notificationRepo.create({
      alertTriggerId: trigger.id,
      userId: trigger.userId,
      channel,
      destination,
      status: 'pending',
      maxAttempts: 4,
      nextAttemptAt: Date.now(),
      payload: {
        ruleId: trigger.ruleId,
        ruleName: trigger.ruleName,
        symbol: trigger.symbol,
        exchange: trigger.exchange,
        marketType: trigger.marketType,
        message: trigger.message,
        triggerPrice: trigger.triggerPrice,
        timestamp: trigger.timestamp
      }
    });

    return job;
  }

  public async getPendingJobs(limit = 25): Promise<NotificationDelivery[]> {
    return notificationRepo.findPending(limit);
  }

  public async markDelivered(id: string, deliveredAt = Date.now()): Promise<void> {
    await notificationRepo.update(id, {
      status: 'delivered',
      deliveredAt
    });
  }

  public async markFailed(
    id: string,
    currentAttempts: number,
    maxAttempts: number,
    error: string,
    isRetryable: boolean
  ): Promise<void> {
    const newAttempts = currentAttempts + 1;
    const now = Date.now();

    if (isRetryable && newAttempts < maxAttempts) {
      const backoffIntervals = [5000, 30000, 120000, 600000];
      const backoffMs = backoffIntervals[newAttempts - 1] || 600000;
      const nextAttemptAt = now + backoffMs;

      await notificationRepo.update(id, {
        status: 'pending',
        attempts: newAttempts,
        nextAttemptAt,
        lastAttemptAt: now,
        lastError: error
      });
    } else {
      await notificationRepo.update(id, {
        status: 'failed',
        attempts: newAttempts,
        lastAttemptAt: now,
        lastError: error
      });
    }
  }
}
