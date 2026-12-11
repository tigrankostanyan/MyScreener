import crypto from 'crypto';
import { Op } from 'sequelize';
import { sequelize } from '../utils/db.js';
import {
  User,
  UserSettings,
  AuditLog,
  SavedFilterPreset as SavedFilterPresetModel,
  DeletedAccount,
  Watchlist,
  WatchlistItem,
  AlertRule as AlertRuleModel,
  AlertTrigger as AlertTriggerModel,
  Subscription as SubscriptionModel,
  BillingEvent as BillingEventModel,
  NotificationDelivery as NotificationDeliveryModel,
  UserTelegramLink as UserTelegramLinkModel,
  TelegramLinkToken as TelegramLinkTokenModel,
  PaymentProof as PaymentProofModel,
  ExchangeAccount as ExchangeAccountModel,
  TradingOrder as TradingOrderModel,
  Session,
} from '../models/index.js';
import type {
  AuditLogEntry,
  SavedFilterPreset,
  SubscriptionPlanId,
  SubscriptionStatus,
  UserProfile,
  UserRole,
  UserSettings as UserSettingsType,
} from '../types/index.js';
import { watchlistRepo } from './watchlist.js';
import { alertRepo } from './alert.js';
import { subscriptionRepo } from './subscription.js';
import { telegramRepo } from './telegram.js';

const DEFAULT_EXCHANGES =
  'BINANCE,BYBIT,MEXC,OKX,GATE,BITGET,KUCOIN,HYPERLIQUID,ASTERDEX,KRAKEN,BINGX,LIGHTER,STOCK_EXCHANGE';

function genId(prefix: string, bytes = 6): string {
  return `${prefix}_${crypto.randomBytes(bytes).toString('hex')}`;
}

export function toUserProfile(u: any): UserProfile {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: ((u.role as UserRole) || 'USER').toUpperCase() as UserRole,
    status: (u.status === 'suspended' ? 'suspended' : 'active') as 'active' | 'suspended',
    lastActiveAt: u.lastActiveAt ? Number(u.lastActiveAt) : undefined,
    createdAt: Number(u.createdAt),
    trialStartDate: u.trialStartDate ? Number(u.trialStartDate) : undefined,
    trialEndDate: u.trialEndDate ? Number(u.trialEndDate) : undefined,
  };
}

function toUserSettings(s: any): UserSettingsType {
  return {
    theme: (s.theme as 'dark' | 'light') || 'dark',
    decimalPrecision: Number(s.decimalPrecision) || 2,
    currency: (s.currency as 'USD' | 'USDT') || 'USD',
    refreshRateMs: Number(s.refreshRateMs) || 1000,
    defaultPresetId: s.defaultPresetId || undefined,
    defaultCrossExchangeAggregation: Boolean(s.defaultCrossExchangeAggregation),
    wallMinVolumeDefaultUsd: Number(s.wallMinVolumeDefaultUsd) || 500000,
    wallMinDurationDefaultSec: Number(s.wallMinDurationDefaultSec) || 15,
    wallDistanceDefaultPercent: Number(s.wallDistanceDefaultPercent) || 2.5,
    enabledExchanges: ((s.enabledExchanges as string) || DEFAULT_EXCHANGES).split(',') as any,
    soundEnabled: Boolean(s.soundEnabled),
    telegramBotToken: (s.telegramBotToken as string) || undefined,
    telegramChatId: (s.telegramChatId as string) || undefined,
    emailRecipient: (s.emailRecipient as string) || undefined,
    webhookUrl: (s.webhookUrl as string) || undefined,
    finnhubApiKey: (s.finnhubApiKey as string) || undefined,
    polygonApiKey: (s.polygonApiKey as string) || undefined,
  };
}

function toAuditLogEntry(a: any): AuditLogEntry {
  return {
    id: a.id,
    userId: a.userId,
    action: a.action,
    resource: a.resource,
    resourceId: (a.resourceId as string) || undefined,
    details: a.detailsJson ? JSON.parse(a.detailsJson as string) : undefined,
    ipAddress: (a.ipAddress as string) || undefined,
    createdAt: Number(a.createdAt),
  };
}

export const userRepo = {
  async createUser(user: {
    email: string;
    passwordHash: string;
    passwordSalt: string;
    name: string;
    role?: UserRole;
    trialStartDate?: number;
    trialEndDate?: number;
  }): Promise<UserProfile> {
    const id = genId('usr');
    const now = Date.now();
    const role: UserRole = user.role || 'USER';
    const storedRole = String(role).toLowerCase();
    const trialStart = user.trialStartDate || now;
    const trialEnd = user.trialEndDate || now + 24 * 60 * 60 * 1000;

    await sequelize.transaction(async (transaction) => {
      await User.create(
        {
          id,
          email: user.email,
          passwordHash: user.passwordHash,
          passwordSalt: user.passwordSalt,
          name: user.name,
          role: storedRole,
          createdAt: now,
          trialStartDate: trialStart,
          trialEndDate: trialEnd,
        } as any,
        { transaction },
      );

      await UserSettings.create(
        {
          id: `set_${id}`,
          userId: id,
          theme: 'dark',
          decimalPrecision: 2,
          currency: 'USD',
          refreshRateMs: 1000,
          defaultCrossExchangeAggregation: 0,
          wallMinVolumeDefaultUsd: 500000,
          wallMinDurationDefaultSec: 15,
          wallDistanceDefaultPercent: 2.5,
          enabledExchanges: DEFAULT_EXCHANGES,
          soundEnabled: 1,
          updatedAt: now,
        } as any,
        { transaction },
      );

      await Watchlist.create(
        {
          id: genId('wl'),
          userId: id,
          name: 'My Favorites',
          createdAt: now,
        } as any,
        { transaction },
      );
    });

    return { id, email: user.email, name: user.name, role, createdAt: now };
  },

  async findByEmail(
    email: string,
  ): Promise<(UserProfile & { passwordHash: string; passwordSalt: string }) | null> {
    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) return null;
    return {
      ...toUserProfile(user),
      passwordHash: user.passwordHash,
      passwordSalt: user.passwordSalt,
    };
  },

  async findById(id: string): Promise<UserProfile | null> {
    const user = await User.findByPk(id);
    return user ? toUserProfile(user) : null;
  },

  async findAll(): Promise<UserProfile[]> {
    const users = await User.findAll({
      where: { email: { [Op.not]: null } },
      attributes: ['id', 'email', 'name', 'role', 'status', 'lastActiveAt', 'createdAt', 'trialStartDate', 'trialEndDate'],
      order: [['createdAt', 'DESC']],
    });
    return users.map(toUserProfile);
  },

  async findAllWithDetails(): Promise<
    Array<{
      id: string;
      email: string;
      name: string;
      role: UserRole;
      plan: SubscriptionPlanId;
      subscriptionStatus: SubscriptionStatus;
      createdAt: number;
      activeAlertsCount: number;
      watchlistItemsCount: number;
    }>
  > {
    const [rows]: any = await sequelize.query(`
      SELECT
        u.id, u.email, u.name, u.role, u.created_at,
        COALESCE(s.plan, 'FREE') as plan,
        COALESCE(s.status, 'active') as sub_status,
        (SELECT count(*) FROM alert_rules r WHERE r.user_id = u.id AND r.enabled = 1) as active_alerts,
        (SELECT count(*) FROM watchlist_items wi JOIN watchlists w ON wi.watchlist_id = w.id WHERE w.user_id = u.id) as wl_items
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      ORDER BY u.created_at DESC
    `);
    return rows.map((r: any) => ({
      id: r.id,
      email: r.email,
      name: r.name,
      role: r.role as UserRole,
      plan: (r.plan as SubscriptionPlanId) || 'FREE',
      subscriptionStatus: (r.sub_status as SubscriptionStatus) || 'active',
      createdAt: Number(r.created_at),
      activeAlertsCount: Number(r.active_alerts) || 0,
      watchlistItemsCount: Number(r.wl_items) || 0,
    }));
  },

  async updateRole(userId: string, newRole: UserRole): Promise<void> {
    await User.update(
      { role: String(newRole).toLowerCase(), updatedAt: Date.now() },
      { where: { id: userId } },
    );
  },

  async updateStatus(userId: string, status: 'active' | 'suspended'): Promise<void> {
    await User.update(
      { status, updatedAt: Date.now() },
      { where: { id: userId } },
    );
    if (status === 'suspended') {
      await Session.destroy({ where: { userId } });
    }
  },

  async touchLastActive(userId: string, now = Date.now()): Promise<void> {
    await User.update({ lastActiveAt: now }, { where: { id: userId } });
  },

  async updatePassword(userId: string, passwordHash: string, passwordSalt: string): Promise<void> {
    await User.update({ passwordHash, passwordSalt, updatedAt: Date.now() }, { where: { id: userId } });
  },

  async getSettings(userId: string): Promise<UserSettingsType> {
    const settings = await UserSettings.findOne({ where: { userId } });
    if (!settings) {
      return {
        theme: 'dark',
        decimalPrecision: 2,
        currency: 'USD',
        refreshRateMs: 1000,
        defaultCrossExchangeAggregation: false,
        wallMinVolumeDefaultUsd: 500000,
        wallMinDurationDefaultSec: 15,
        wallDistanceDefaultPercent: 2.5,
        enabledExchanges: DEFAULT_EXCHANGES.split(',') as any,
        soundEnabled: true,
      };
    }
    return toUserSettings(settings);
  },

  async updateSettings(settings: Partial<UserSettingsType>, userId: string): Promise<void> {
    const current = await this.getSettings(userId);
    const updated = { ...current, ...settings };
    const payload = {
      id: `set_${userId}`,
      userId,
      theme: updated.theme,
      decimalPrecision: updated.decimalPrecision,
      currency: updated.currency,
      refreshRateMs: updated.refreshRateMs,
      defaultPresetId: updated.defaultPresetId || null,
      defaultCrossExchangeAggregation: updated.defaultCrossExchangeAggregation ? 1 : 0,
      wallMinVolumeDefaultUsd: updated.wallMinVolumeDefaultUsd,
      wallMinDurationDefaultSec: updated.wallMinDurationDefaultSec,
      wallDistanceDefaultPercent: updated.wallDistanceDefaultPercent,
      enabledExchanges: updated.enabledExchanges.join(','),
      soundEnabled: updated.soundEnabled ? 1 : 0,
      telegramBotToken: updated.telegramBotToken || null,
      telegramChatId: updated.telegramChatId || null,
      emailRecipient: updated.emailRecipient || null,
      webhookUrl: updated.webhookUrl || null,
      finnhubApiKey: updated.finnhubApiKey || null,
      polygonApiKey: updated.polygonApiKey || null,
      updatedAt: Date.now(),
    };

    const existing = await UserSettings.findOne({ where: { userId } });
    if (existing) {
      await UserSettings.update(payload as any, { where: { userId } });
    } else {
      await UserSettings.create(payload as any);
    }
  },

  async clearTelegramChatId(userId: string): Promise<void> {
    await UserSettings.update({ telegramChatId: null }, { where: { userId } });
  },

  async addAuditLog(entry: {
    userId: string;
    action: string;
    resource: string;
    resourceId?: string;
    details?: Record<string, any>;
    ipAddress?: string;
  }): Promise<void> {
    await AuditLog.create({
      id: genId('aud'),
      userId: entry.userId,
      action: entry.action,
      resource: entry.resource,
      resourceId: entry.resourceId,
      detailsJson: entry.details ? JSON.stringify(entry.details) : undefined,
      ipAddress: entry.ipAddress,
      createdAt: Date.now(),
    } as any);
  },

  async getAuditLogs(limit = 100, userId?: string): Promise<AuditLogEntry[]> {
    const where: any = {};
    if (userId) where.userId = userId;
    const logs = await AuditLog.findAll({ where, order: [['created_at', 'DESC']], limit });
    return logs.map(toAuditLogEntry);
  },

  async getFilterPresets(userId: string): Promise<SavedFilterPreset[]> {
    const presets = await SavedFilterPresetModel.findAll({
      where: { userId },
      order: [['createdAt', 'ASC']],
    });
    return presets.map((p) => {
      let parsedFilters: Record<string, any> = {};
      if (p.filtersJson) {
        if (typeof p.filtersJson === 'string') {
          try {
            const parsed = JSON.parse(p.filtersJson);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              parsedFilters = parsed;
            }
          } catch {
            parsedFilters = {};
          }
        } else if (typeof p.filtersJson === 'object' && !Array.isArray(p.filtersJson)) {
          parsedFilters = p.filtersJson as Record<string, any>;
        }
      }
      return {
        id: p.id,
        name: p.name || '',
        isDefault: Boolean(p.isDefault),
        filters: parsedFilters as any,
        createdAt: Number(p.createdAt) || Date.now(),
      };
    });
  },

  async saveFilterPreset(
    preset: Omit<SavedFilterPreset, 'id' | 'createdAt'> & { id?: string },
    userId: string,
  ): Promise<SavedFilterPreset> {
    const id = preset.id || genId('pst');
    const createdAt = Date.now();
    const safeFilters =
      preset.filters && typeof preset.filters === 'object' && !Array.isArray(preset.filters)
        ? preset.filters
        : ({} as any);

    if (preset.isDefault) {
      await SavedFilterPresetModel.update({ isDefault: 0 }, { where: { userId, isDefault: 1 } });
    }

    const existing = preset.id
      ? await SavedFilterPresetModel.findOne({ where: { id: preset.id, userId } })
      : null;

    if (existing) {
      await existing.update({
        name: preset.name,
        isDefault: preset.isDefault ? 1 : 0,
        filtersJson: JSON.stringify(safeFilters),
      });
      return {
        id: existing.id,
        name: preset.name,
        isDefault: Boolean(preset.isDefault),
        filters: safeFilters,
        createdAt: Number(existing.createdAt) || createdAt,
      };
    }

    await SavedFilterPresetModel.create({
      id,
      userId,
      name: preset.name,
      isDefault: preset.isDefault ? 1 : 0,
      filtersJson: JSON.stringify(safeFilters),
      createdAt,
    } as any);

    return {
      id,
      name: preset.name,
      isDefault: Boolean(preset.isDefault),
      filters: safeFilters,
      createdAt,
    };
  },

  async deleteFilterPreset(presetId: string, userId: string): Promise<boolean> {
    const deleted = await SavedFilterPresetModel.destroy({ where: { id: presetId, userId } });
    return deleted > 0;
  },

  async isEmailPermanentlyDeleted(email: string): Promise<boolean> {
    try {
      const row = await DeletedAccount.findOne({ where: { email: email.toLowerCase().trim() } });
      return Boolean(row);
    } catch {
      return false;
    }
  },

  async markEmailPermanentlyDeleted(email: string, transaction?: any): Promise<void> {
    const normalized = email.toLowerCase().trim();
    const existing = await DeletedAccount.findOne({ where: { email: normalized }, transaction });
    if (existing) return;
    await DeletedAccount.create(
      {
        id: genId('del', 8),
        email: normalized,
        deletedAt: Date.now(),
      } as any,
      { transaction },
    );
  },

  async exportUserData(userId: string): Promise<object> {
    const user = await User.findByPk(userId);
    if (!user) throw new Error(`User not found: ${userId}`);

    const settings = await UserSettings.findOne({ where: { userId } });
    const watchlists = await watchlistRepo.findByUser(userId);
    const alertRules = await alertRepo.findRulesByUser(userId);
    const alertTriggers = await alertRepo.findTriggers(1000, userId);
    const subscription = await subscriptionRepo.getByUser(userId);
    const billingEvents = await subscriptionRepo.getBillingEvents(userId, 1000);
    const auditLogs = await this.getAuditLogs(1000, userId);
    const telegramLink = await telegramRepo.findByUser(userId);

    const exchangeAccounts = (
      await ExchangeAccountModel.findAll({
        where: { userId },
        attributes: ['id', 'exchange', 'label', 'mode', 'status', 'createdAt'],
      })
    ).map((a) => ({
      id: a.id,
      exchange: a.exchange,
      label: a.label || undefined,
      mode: a.mode,
      status: a.status,
      createdAt: Number(a.createdAt),
    }));

    const tradingOrders = (
      await TradingOrderModel.findAll({
        where: { userId },
        order: [['createdAt', 'DESC']],
        limit: 1000,
      })
    ).map((o) => ({
      id: o.id,
      accountId: o.accountId,
      exchange: o.exchange,
      marketType: o.marketType,
      symbol: o.symbol,
      side: o.side,
      type: o.type,
      quantity: Number(o.quantity),
      price: o.price != null ? Number(o.price) : undefined,
      status: o.status,
      mode: o.mode,
      filledQuantity: Number(o.filledQuantity),
      avgFillPrice: o.avgFillPrice != null ? Number(o.avgFillPrice) : undefined,
      createdAt: Number(o.createdAt),
    }));

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      },
      settings: settings || null,
      watchlists,
      alertRules,
      alertTriggers,
      subscription,
      billingEvents,
      auditLogs,
      telegramLink,
      exchangeAccounts,
      tradingOrders,
    };
  },

  async deleteUserAccount(
    userId: string,
    options?: { blockEmailReRegistration?: boolean },
  ): Promise<void> {
    const user = await User.findByPk(userId);
    if (!user) throw new Error(`User not found: ${userId}`);
    const blockEmail = options?.blockEmailReRegistration !== false;

    const transaction = await sequelize.transaction();
    try {
      const watchlists = await Watchlist.findAll({ where: { userId }, transaction });
      if (watchlists.length > 0) {
        await WatchlistItem.destroy({
          where: { watchlistId: { [Op.in]: watchlists.map((w) => w.id) } },
          transaction,
        });
        await Watchlist.destroy({ where: { userId }, transaction });
      }

      const rules = await AlertRuleModel.findAll({ where: { userId }, transaction });
      if (rules.length > 0) {
        await AlertTriggerModel.destroy({
          where: { ruleId: { [Op.in]: rules.map((r) => r.id) } },
          transaction,
        });
        await AlertRuleModel.destroy({ where: { userId }, transaction });
      }
      await AlertTriggerModel.destroy({ where: { userId }, transaction });

      await SubscriptionModel.destroy({ where: { userId }, transaction });
      await BillingEventModel.destroy({ where: { userId }, transaction });
      await NotificationDeliveryModel.destroy({ where: { userId }, transaction });
      await UserTelegramLinkModel.destroy({ where: { userId }, transaction });
      await TelegramLinkTokenModel.destroy({ where: { userId }, transaction });
      await PaymentProofModel.destroy({ where: { userId }, transaction });
      await TradingOrderModel.destroy({ where: { userId }, transaction });
      await ExchangeAccountModel.destroy({ where: { userId }, transaction });
      await UserSettings.destroy({ where: { userId }, transaction });
      await SavedFilterPresetModel.destroy({ where: { userId }, transaction });
      await AuditLog.destroy({ where: { userId }, transaction });
      await Session.destroy({ where: { userId }, transaction });

      if (blockEmail && user.email) {
        await this.markEmailPermanentlyDeleted(user.email, transaction);
      }

      await User.destroy({ where: { id: userId }, transaction });
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};

export default userRepo;
