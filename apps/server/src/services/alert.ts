import { alertRepo, userRepo } from '../repositories/index.js';
import { EntitlementService } from './billing/EntitlementService.js';
import { MarketStateService } from './market-data/MarketStateService.js';
import { SSEManager } from './realtime/sseManager.js';
import { AppError } from '../utils/appError.js';

export const alertService = {
  async listRules(userId: string) {
    return alertRepo.findRulesByUser(userId);
  },

  async createRule(
    userId: string,
    body: any,
    ipAddress?: string,
  ): Promise<{ allowed: false; payload: Record<string, any> } | { allowed: true; rule: any }> {
    const check = await EntitlementService.getInstance().canCreateAlert(userId, body);
    if (!check.allowed) {
      return {
        allowed: false,
        payload: {
          error: check.code || 'PLAN_LIMIT_REACHED',
          message: check.reason,
          limit: check.limit,
          currentUsage: check.currentUsage,
        },
      };
    }

    const saved = await alertRepo.saveRule(body, userId);
    await userRepo.addAuditLog({
      userId,
      action: body.id ? 'ALERT_RULE_UPDATED' : 'ALERT_RULE_CREATED',
      resource: 'ALERT_RULE',
      resourceId: saved.id,
      details: { name: saved.name, symbols: saved.symbols, conditionsCount: saved.conditions.length },
      ipAddress,
    });
    return { allowed: true, rule: saved };
  },

  async deleteRule(ruleId: string, userId: string, ipAddress?: string): Promise<void> {
    const deleted = await alertRepo.deleteRule(ruleId, userId);
    if (!deleted) {
      throw new AppError('Alert rule not found or not authorized to delete', 404, 'NOT_FOUND');
    }
    await userRepo.addAuditLog({
      userId,
      action: 'ALERT_RULE_DELETED',
      resource: 'ALERT_RULE',
      resourceId: ruleId,
      ipAddress,
    });
  },

  async listTriggers(userId: string, limit = 100) {
    return alertRepo.findTriggers(Math.min(limit, 500), userId);
  },

  async markTriggerRead(triggerId: string | undefined, userId: string) {
    await alertRepo.markTriggerRead(triggerId, userId);
  },

  async clearTriggers(userId: string) {
    await alertRepo.clearTriggers(userId);
  },

  async testTrigger(userId: string) {
    const sampleTicker = await MarketStateService.getInstance().getTicker(
      'BINANCE',
      'SPOT',
      'BTCUSDT',
    );
    if (!sampleTicker) {
      throw new AppError(
        'No live BTCUSDT ticker available yet. Try again once the market feed is connected.',
        409,
        'NO_LIVE_TICKER',
      );
    }

    const trigger = await alertRepo.saveTrigger(
      {
        ruleId: 'manual_test',
        ruleName: 'Manual Simulation Alert',
        symbol: sampleTicker.symbol,
        exchange: sampleTicker.exchange,
        marketType: sampleTicker.marketType,
        message: 'Test simulation alert triggered manually from Terminal controls',
        conditionType: 'PRICE_ABOVE',
        metricValue: `$${sampleTicker.lastPrice.toLocaleString()}`,
        triggerPrice: sampleTicker.lastPrice,
        timestamp: Date.now(),
        channel: 'IN_APP',
        read: false,
      },
      userId,
    );

    SSEManager.getInstance().broadcastUser(userId, 'alert_trigger', trigger);
    return trigger;
  },
};

export default alertService;
