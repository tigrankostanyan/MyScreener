import crypto from 'crypto';
import { Op } from 'sequelize';
import { AlertRule as AlertRuleModel, AlertTrigger as AlertTriggerModel } from '../models/index.js';
import type { AlertRule, AlertTrigger } from '../types/index.js';
import { AppError } from '../utils/appError.js';

function genId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function toAlertRule(r: any): AlertRule {
  return {
    id: r.id,
    name: r.name,
    enabled: Boolean(r.enabled),
    symbols: JSON.parse((r.symbols as string) || '[]'),
    exchanges: JSON.parse((r.exchanges as string) || '[]'),
    marketTypes: JSON.parse((r.marketTypes as string) || '[]'),
    logic: (r.logic as 'AND' | 'OR') || 'AND',
    conditions: JSON.parse((r.conditionsJson as string) || '[]'),
    cooldownSeconds: Number(r.cooldownSeconds) || 300,
    lastTriggeredAt: r.lastTriggeredAt ? Number(r.lastTriggeredAt) : undefined,
    notifyChannels: ((r.notifyChannels as string) || 'IN_APP').split(',') as any,
    createdAt: Number(r.createdAt),
    updatedAt: Number(r.updatedAt),
  };
}

function toAlertTrigger(t: any): AlertTrigger {
  return {
    id: t.id,
    ruleId: t.ruleId,
    ruleName: t.ruleName,
    symbol: t.symbol,
    exchange: t.exchange as any,
    marketType: t.marketType as any,
    message: t.message,
    conditionType: t.conditionType as any,
    metricValue: t.metricValue as string,
    triggerPrice: Number(t.triggerPrice),
    channel: (t.channel as any) || 'IN_APP',
    read: Boolean(t.read),
    timestamp: Number(t.timestamp),
  };
}

const rulesListeners = new Set<() => void>();
function notifyRulesChanged(): void {
  for (const listener of rulesListeners) listener();
}

export const alertRepo = {
  onRulesChange(listener: () => void): void {
    rulesListeners.add(listener);
  },

  async findAllRules(): Promise<AlertRule[]> {
    const rules = await AlertRuleModel.findAll();
    return rules.map(toAlertRule);
  },

  async findRulesByUser(userId: string): Promise<AlertRule[]> {
    const rules = await AlertRuleModel.findAll({
      where: { userId },
      order: [['created_at', 'DESC']],
    });
    return rules.map(toAlertRule);
  },

  async findRuleById(ruleId: string, userId: string): Promise<AlertRule | null> {
    const rule = await AlertRuleModel.findOne({ where: { id: ruleId, userId } });
    return rule ? toAlertRule(rule) : null;
  },

  async saveRule(
    rule: Omit<AlertRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    userId: string,
  ): Promise<AlertRule> {
    const now = Date.now();
    if (rule.id) {
      const existingById = await AlertRuleModel.findByPk(rule.id);
      if (existingById && existingById.userId !== userId) {
        throw new AppError('Unauthorized to modify alert rule', 403, 'FORBIDDEN');
      }
      if (existingById) {
        await AlertRuleModel.update(
          {
            name: rule.name,
            enabled: rule.enabled ? 1 : 0,
            symbols: JSON.stringify(rule.symbols),
            exchanges: JSON.stringify(rule.exchanges),
            marketTypes: JSON.stringify(rule.marketTypes),
            logic: rule.logic,
            conditionsJson: JSON.stringify(rule.conditions),
            cooldownSeconds: rule.cooldownSeconds,
            notifyChannels: (rule.notifyChannels || ['IN_APP']).join(','),
            updatedAt: now,
          } as any,
          { where: { id: rule.id, userId } },
        );
        notifyRulesChanged();
        return {
          ...rule,
          id: rule.id,
          notifyChannels: rule.notifyChannels || ['IN_APP'],
          createdAt: Number(existingById.createdAt) || now,
          updatedAt: now,
        };
      }
    }

    const id = rule.id || genId('rl');
    await AlertRuleModel.create({
      id,
      userId,
      name: rule.name,
      enabled: rule.enabled ? 1 : 0,
      symbols: JSON.stringify(rule.symbols),
      exchanges: JSON.stringify(rule.exchanges),
      marketTypes: JSON.stringify(rule.marketTypes),
      logic: rule.logic ?? 'AND',
      conditionsJson: JSON.stringify(rule.conditions),
      cooldownSeconds: rule.cooldownSeconds ?? 300,
      notifyChannels: (rule.notifyChannels || ['IN_APP']).join(','),
      createdAt: now,
      updatedAt: now,
    } as any);

    notifyRulesChanged();
    return {
      ...rule,
      id,
      notifyChannels: rule.notifyChannels || ['IN_APP'],
      createdAt: now,
      updatedAt: now,
    };
  },

  async updateRuleLastTriggered(ruleId: string, timestamp: number): Promise<void> {
    await AlertRuleModel.update(
      { lastTriggeredAt: timestamp, updatedAt: Date.now() },
      { where: { id: ruleId } },
    );
  },

  async deleteRule(ruleId: string, userId: string): Promise<boolean> {
    const deleted = await AlertRuleModel.destroy({ where: { id: ruleId, userId } });
    if (deleted > 0) notifyRulesChanged();
    return deleted > 0;
  },

  async saveTrigger(trigger: Omit<AlertTrigger, 'id'>, userId: string): Promise<AlertTrigger> {
    const id = genId('trg');
    await AlertTriggerModel.create({
      id,
      userId,
      ruleId: trigger.ruleId,
      ruleName: trigger.ruleName,
      symbol: trigger.symbol,
      exchange: trigger.exchange,
      marketType: trigger.marketType,
      message: trigger.message,
      conditionType: trigger.conditionType,
      metricValue: String(trigger.metricValue),
      triggerPrice: trigger.triggerPrice,
      channel: trigger.channel ?? 'IN_APP',
      timestamp: Date.now(),
    } as any);
    return { ...trigger, id };
  },

  async findTriggers(limit: number, userId: string): Promise<AlertTrigger[]> {
    const triggers = await AlertTriggerModel.findAll({
      where: { [Op.or]: [{ userId }, { userId: null }] },
      order: [['timestamp', 'DESC']],
      limit,
    });
    return triggers.map(toAlertTrigger);
  },

  async markTriggerRead(triggerId: string | undefined, userId: string): Promise<void> {
    if (triggerId) {
      await AlertTriggerModel.update(
        { read: 1 },
        { where: { id: triggerId, [Op.or]: [{ userId }, { userId: null }] } },
      );
    } else {
      await AlertTriggerModel.update(
        { read: 1 },
        { where: { [Op.or]: [{ userId }, { userId: null }] } },
      );
    }
  },

  async clearTriggers(userId: string): Promise<void> {
    await AlertTriggerModel.destroy({
      where: { [Op.or]: [{ userId }, { userId: null }] },
    });
  },
};

export default alertRepo;
