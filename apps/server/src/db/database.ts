import crypto from 'crypto';
import { Op } from 'sequelize';
import { getSequelize, initSequelize, closeSequelize, sequelize } from './sequelize.js';
import '../models/index.js';
import { logger } from '../utils/logger.js';
import { SessionRepository } from '../repositories/SessionRepository.js';
import { AlertRuleRepository, AlertTriggerRepository } from '../repositories/AlertRepository.js';
import { WatchlistRepository } from '../repositories/WatchlistRepository.js';
import { BlacklistRepository } from '../repositories/BlacklistRepository.js';
import { TelegramRepository } from '../repositories/TelegramRepository.js';
import { DetectedWallRepository, WallHistoryRepository } from '../repositories/WallRepository.js';
import { SubscriptionRepository } from '../repositories/SubscriptionRepository.js';
import { PaymentProofRepository } from '../repositories/PaymentProofRepository.js';
import { NotificationDeliveryRepository } from '../repositories/NotificationDeliveryRepository.js';
import { UserRepository } from '../repositories/UserRepository.js';
import { User, UserSettings, Session, Watchlist, WatchlistItem, SavedFilterPreset as SavedFilterPresetModel, AlertRule as AlertRuleModel, AlertTrigger as AlertTriggerModel, Subscription as SubscriptionModel, BillingEvent as BillingEventModel, NotificationDelivery as NotificationDeliveryModel, PaymentProof as PaymentProofModel, TelegramLinkToken as TelegramLinkTokenModel, UserTelegramLink as UserTelegramLinkModel, AuditLog as AuditLogModel, DeletedAccount as DeletedAccountModel, ExchangeAccount as ExchangeAccountModel, TradingOrder as TradingOrderModel } from '../models/index.js';

import type {
  AlertRule, AlertTrigger, AuditLogEntry, BillingEvent, BlacklistEntry,
  DailyWallAggregate, DetectedWall, HistoricalWallRecord, NotificationDelivery,
  PaymentProof, ReceiptStatus, SavedFilterPreset, SubscriptionPlanId, SubscriptionStatus, UserProfile,
  UserRole, UserSettings as UserSettingsType, UserSubscription,
  UserTelegramLink, Watchlist as WatchlistType, WatchlistItem as WatchlistItemType,
} from '../types/index.js';

function genId(prefix: string, bytes = 6): string {
  return `${prefix}_${crypto.randomBytes(bytes).toString('hex')}`;
}

function toUserProfile(u: any): UserProfile {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: ((u.role as UserRole) || 'USER').toUpperCase() as UserRole,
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
    enabledExchanges: ((s.enabledExchanges as string) || 'BINANCE,BYBIT,MEXC,OKX,GATE,BITGET,KUCOIN,HYPERLIQUID,ASTERDEX,KRAKEN,BINGX,LIGHTER,STOCK_EXCHANGE').split(',') as any,
    soundEnabled: Boolean(s.soundEnabled),
    telegramBotToken: (s.telegramBotToken as string) || undefined,
    telegramChatId: (s.telegramChatId as string) || undefined,
    emailRecipient: (s.emailRecipient as string) || undefined,
    webhookUrl: (s.webhookUrl as string) || undefined,
    finnhubApiKey: (s.finnhubApiKey as string) || undefined,
    polygonApiKey: (s.polygonApiKey as string) || undefined,
  };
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

function toTelegramLink(l: any): UserTelegramLink {
  return {
    userId: l.userId,
    telegramChatId: l.telegramChatId,
    telegramUserId: l.telegramUserId,
    telegramUsername: l.telegramUsername || undefined,
    linkedAt: Number(l.linkedAt),
    enabled: Boolean(l.enabled),
  };
}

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
    currentPeriodEnd: Number(s.currentPeriodEnd) || (now + 30 * 24 * 60 * 60 * 1000),
    cancelAtPeriodEnd: Boolean(s.cancelAtPeriodEnd),
    trialEndsAt: s.trialEndsAt ? Number(s.trialEndsAt) : undefined,
    createdAt: Number(s.createdAt) || now,
    updatedAt: Number(s.updatedAt) || now,
  };
}

function toWatchlist(w: any, items: any[]): WatchlistType {
  return {
    id: w.id,
    name: w.name,
    items: items.map((i: any) => ({
      id: i.id,
      symbol: i.symbol,
      exchange: i.exchange as any,
      marketType: i.marketType as any,
      notes: (i.notes as string) || undefined,
      addedAt: Number(i.addedAt),
    })),
    createdAt: Number(w.createdAt),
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

function toHistoricalWall(w: any): HistoricalWallRecord {
  return {
    id: w.id,
    symbol: w.symbol,
    exchange: w.exchange as any,
    marketType: w.marketType as any,
    side: w.side as any,
    price: Number(w.price),
    volumeAmount: 0,
    volumeUsd: Number(w.volumeUsd),
    referencePrice: Number(w.referencePrice),
    distancePercent: Number(w.distancePercent),
    firstSeenAt: Number(w.firstSeenAt),
    lastSeenAt: Number(w.lastSeenAt),
    durationSeconds: Number(w.durationSeconds),
    state: (w.finalState as any) || 'CONFIRMED',
    initialVolumeUsd: Number(w.volumeUsd),
    peakVolumeUsd: Number(w.peakVolumeUsd) || Number(w.volumeUsd),
    remainingVolumeUsd: 0,
    isAggregated: Boolean(w.isAggregated),
    createdAt: Number(w.createdAt),
    updatedAt: Number(w.createdAt),
    fillPercentage: w.fillPercentage ? Number(w.fillPercentage) : undefined,
  };
}

function toDailyAggregate(a: any): DailyWallAggregate {
  return {
    id: a.id,
    date: a.date,
    symbol: a.symbol,
    exchange: a.exchange as any,
    marketType: a.marketType as any,
    wallCount: Number(a.wallCount),
    bidWallCount: Number(a.bidWallCount),
    askWallCount: Number(a.askWallCount),
    avgVolumeUsd: Number(a.avgVolumeUsd),
    peakVolumeUsd: Number(a.peakVolumeUsd),
    avgDurationSeconds: Number(a.avgDurationSeconds),
    filledCount: Number(a.filledCount),
    removedCount: Number(a.removedCount),
  };
}

function toBlacklistEntry(b: any): BlacklistEntry {
  return {
    id: b.id,
    symbol: (b.symbol as string) || undefined,
    exchange: (b.exchange as any) || undefined,
    category: (b.category as any) || undefined,
    reason: b.reason,
    addedAt: Number(b.addedAt),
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

function toPaymentProof(p: any): PaymentProof {
  return {
    id: p.id,
    userId: p.userId,
    plan: p.plan as any,
    interval: (p.interval as 'monthly' | 'yearly') || 'monthly',
    amountUsd: Number(p.amountUsd),
    currency: (p.currency as string) || 'USD',
    imageData: p.imageData,
    mimeType: p.mimeType,
    note: (p.note as string) || undefined,
    status: (p.status as ReceiptStatus) || 'pending',
    reviewedBy: (p.reviewedBy as string) || undefined,
    reviewedAt: p.reviewedAt ? Number(p.reviewedAt) : undefined,
    createdAt: Number(p.createdAt),
  };
}

export class DatabaseService {
  private static instance: DatabaseService;
  private isInitialized = false;
  private blacklistListeners = new Set<() => void>();

  public onBlacklistChange(listener: () => void): void {
    this.blacklistListeners.add(listener);
  }

  private userRepo = new UserRepository();
  private sessionRepo = new SessionRepository();
  private alertRuleRepo = new AlertRuleRepository();
  private alertTriggerRepo = new AlertTriggerRepository();
  private watchlistRepo = new WatchlistRepository();
  private blacklistRepo = new BlacklistRepository();
  private telegramRepo = new TelegramRepository();
  private detectedWallRepo = new DetectedWallRepository();
  private wallHistoryRepo = new WallHistoryRepository();
  private subscriptionRepo = new SubscriptionRepository();
  private notifRepo = new NotificationDeliveryRepository();
  private paymentProofRepo = new PaymentProofRepository();

  private constructor() {}

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  public async initialize(): Promise<void> {
    if (this.isInitialized) return;
    await initSequelize();
    await this.syncSchema();
    this.isInitialized = true;
    logger.info('Sequelize connected to MySQL database');
  }

  private async syncSchema(): Promise<void> {
    await sequelize.sync();

    const queryInterface = sequelize.getQueryInterface();
    for (const model of Object.values(sequelize.models)) {
      const tableName = String(model.getTableName());
      try {
        const existingColumns = await queryInterface.describeTable(tableName);
        for (const [attributeName, attribute] of Object.entries(model.getAttributes())) {
          const columnName = (attribute as any).field || attributeName;
          if (!existingColumns[columnName]) {
            await queryInterface.addColumn(tableName, columnName, attribute as any);
            logger.info(`[DB] Added missing column: ${tableName}.${columnName}`);
          }
        }
      } catch (err: any) {
        logger.error(`[DB] Schema update skipped for ${tableName}: ${err?.message || err}`);
      }
    }
  }

  public async runIntegrityCheck(): Promise<void> {
    try {
      await sequelize.authenticate();
      console.log('[DB] MySQL connection is healthy');
    } catch (e: any) {
      console.error('[DB] MySQL connection check error:', e.message);
    }
  }

  public async createUser(user: { email: string; passwordHash: string; passwordSalt: string; name: string; role?: UserRole; trialStartDate?: number; trialEndDate?: number }): Promise<UserProfile> {
    const id = `usr_${crypto.randomBytes(6).toString('hex')}`;
    const now = Date.now();
    const role: UserRole = user.role || 'USER';
    const storedRole = String(role).toLowerCase();
    const trialStart = user.trialStartDate || now;
    const trialEnd = user.trialEndDate || (now + 24 * 60 * 60 * 1000);

    await sequelize.transaction(async (transaction) => {
      await User.create({
        id,
        email: user.email,
        passwordHash: user.passwordHash,
        passwordSalt: user.passwordSalt,
        name: user.name,
        role: storedRole,
        createdAt: now,
        trialStartDate: trialStart,
        trialEndDate: trialEnd,
      } as any, { transaction });

      await UserSettings.create({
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
        enabledExchanges: 'BINANCE,BYBIT,MEXC,OKX,GATE,BITGET,KUCOIN,HYPERLIQUID,ASTERDEX,KRAKEN,BINGX,LIGHTER,STOCK_EXCHANGE',
        soundEnabled: 1,
        updatedAt: now,
      } as any, { transaction });

      await Watchlist.create({
        id: `wl_${crypto.randomBytes(6).toString('hex')}`,
        userId: id,
        name: 'My Favorites',
        createdAt: now,
      } as any, { transaction });
    });

    return { id, email: user.email, name: user.name, role, createdAt: now };
  }

  public async getUserByEmail(email: string): Promise<(UserProfile & { passwordHash: string; passwordSalt: string }) | null> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) return null;
    return {
      ...toUserProfile(user),
      passwordHash: user.passwordHash,
      passwordSalt: user.passwordSalt,
    };
  }

  public async getUserById(id: string): Promise<UserProfile | null> {
    const user = await this.userRepo.findById(id);
    return user ? toUserProfile(user) : null;
  }

  public async createSession(userId: string, tokenHash: string, expiresAt: number, ipAddress?: string, userAgent?: string, fingerprintHash?: string): Promise<void> {
    const id = `sess_${crypto.randomBytes(8).toString('hex')}`;
    await this.sessionRepo.create({ id, tokenHash, userId, expiresAt, ipAddress, userAgent, fingerprintHash });
  }

  public async getSessionByTokenHash(tokenHash: string): Promise<{ session: any; user: UserProfile } | null> {
    const result = await this.sessionRepo.findByTokenHash(tokenHash);
    if (!result) return null;
    return {
      session: {
        id: result.session.id,
        tokenHash: result.session.tokenHash,
        userId: result.session.userId,
        expiresAt: Number(result.session.expiresAt),
        revokedAt: result.session.revokedAt ? Number(result.session.revokedAt) : null,
        ipAddress: result.session.ipAddress,
        userAgent: result.session.userAgent,
        fingerprintHash: result.session.fingerprintHash,
      },
      user: toUserProfile(result.user),
    };
  }

  public async revokeSession(tokenHash: string): Promise<void> {
    await this.sessionRepo.revoke(tokenHash);
  }

  public async revokeAllUserSessions(userId: string): Promise<void> {
    await this.sessionRepo.revokeAllByUser(userId);
  }

  public async cleanupExpiredSessions(): Promise<void> {
    await this.sessionRepo.cleanupExpired();
  }

  public async countActiveSessions(userId: string): Promise<number> {
    return this.sessionRepo.countByUser(userId);
  }

  public async revokeOldestSession(userId: string): Promise<void> {
    const sessions = await Session.findAll({
      where: { userId, revokedAt: null },
      order: [['createdAt', 'ASC']],
      limit: 1
    });
    if (sessions.length > 0) {
      await this.revokeSession(sessions[0].tokenHash);
    }
  }

  public async addAuditLog(entry: { userId: string; action: string; resource: string; resourceId?: string; details?: Record<string, any>; ipAddress?: string }): Promise<void> {
    const id = genId('aud');
    await this.userRepo.createAuditLog({
      id,
      userId: entry.userId,
      action: entry.action,
      resource: entry.resource,
      resourceId: entry.resourceId,
      detailsJson: entry.details ? JSON.stringify(entry.details) : undefined,
      ipAddress: entry.ipAddress,
    });
  }

  public async getAuditLogs(limit = 100, userId?: string): Promise<AuditLogEntry[]> {
    const logs = await this.userRepo.findAuditLogs(limit, userId);
    return logs.map(toAuditLogEntry);
  }

  public async getUserSettings(userId: string): Promise<UserSettingsType> {
    const settings = await this.userRepo.findSettings(userId);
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
        enabledExchanges: ['BINANCE', 'BYBIT', 'MEXC', 'OKX', 'GATE', 'BITGET', 'KUCOIN', 'HYPERLIQUID', 'ASTERDEX', 'KRAKEN', 'BINGX', 'LIGHTER', 'STOCK_EXCHANGE'],
        soundEnabled: true,
      };
    }
    return toUserSettings(settings);
  }

  public async updateUserSettings(settings: Partial<UserSettingsType>, userId: string): Promise<void> {
    const current = await this.getUserSettings(userId);
    const updated = { ...current, ...settings };
    await this.userRepo.upsertSettings(userId, {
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
    });
  }

  public async createTelegramLinkToken(userId: string, tokenHash: string, ttlMs = 10 * 60 * 1000): Promise<{ id: string; expiresAt: number }> {
    const id = genId('tgl');
    const expiresAt = Date.now() + ttlMs;
    await this.telegramRepo.createToken({ id, userId, tokenHash, expiresAt });
    return { id, expiresAt };
  }

  public async getTelegramLinkTokenByHash(tokenHash: string): Promise<{ id: string; userId: string; tokenHash: string; expiresAt: number; usedAt: number | null; createdAt: number } | null> {
    const token = await this.telegramRepo.findTokenByHash(tokenHash);
    if (!token) return null;
    return {
      id: token.id,
      userId: token.userId,
      tokenHash: token.tokenHash,
      expiresAt: Number(token.expiresAt),
      usedAt: token.usedAt ? Number(token.usedAt) : null,
      createdAt: Number(token.createdAt),
    };
  }

  public async markTelegramLinkTokenUsed(tokenId: string): Promise<void> {
    await this.telegramRepo.markTokenUsed(tokenId);
  }

  public async getUserTelegramLink(userId: string): Promise<UserTelegramLink | null> {
    const link = await this.telegramRepo.findByUser(userId);
    return link ? toTelegramLink(link) : null;
  }

  public async getTelegramLinkByTelegramUserId(telegramUserId: string): Promise<UserTelegramLink | null> {
    const link = await this.telegramRepo.findByTelegramUserId(telegramUserId);
    return link ? toTelegramLink(link) : null;
  }

  public async getTelegramLinkByChatId(chatId: string): Promise<UserTelegramLink | null> {
    const link = await this.telegramRepo.findByChatId(chatId);
    return link ? toTelegramLink(link) : null;
  }

  public async saveUserTelegramLink(link: { userId: string; telegramChatId: string; telegramUserId: string; telegramUsername?: string; enabled?: boolean }): Promise<UserTelegramLink> {
    const result = await this.telegramRepo.upsertLink(link);
    await this.updateUserSettings({ telegramChatId: String(link.telegramChatId) }, link.userId);
    return toTelegramLink(result);
  }

  public async disconnectUserTelegram(userId: string): Promise<void> {
    await this.telegramRepo.delete(userId);
    await UserSettings.update({ telegramChatId: null }, { where: { userId } });
  }

  public async getWatchlists(userId: string): Promise<WatchlistType[]> {
    const wls = await this.watchlistRepo.findByUser(userId);
    if (wls.length === 0) return [];
    const allItems = await this.watchlistRepo.findItemsByWatchlistIds(wls.map((w) => w.id));
    const itemsByWl = new Map<string, any[]>();
    for (const item of allItems) {
      const list = itemsByWl.get(item.watchlistId) || [];
      list.push(item);
      itemsByWl.set(item.watchlistId, list);
    }
    return wls.map((wl) => toWatchlist(wl, itemsByWl.get(wl.id) || []));
  }

  public async getWatchlistById(watchlistId: string, userId: string): Promise<WatchlistType | null> {
    const wl = await this.watchlistRepo.findById(watchlistId, userId);
    if (!wl) return null;
    const items = await this.watchlistRepo.findItems(wl.id);
    return toWatchlist(wl, items);
  }

  public async createWatchlist(name: string, userId: string): Promise<WatchlistType> {
    const id = `wl_${crypto.randomBytes(6).toString('hex')}`;
    const createdAt = Date.now();
    await this.watchlistRepo.create({ id, userId, name });
    return { id, name, items: [], createdAt };
  }

  public async deleteWatchlist(watchlistId: string, userId: string): Promise<boolean> {
    return this.watchlistRepo.delete(watchlistId, userId);
  }

  public async addWatchlistItem(watchlistId: string, item: Omit<WatchlistItemType, 'id' | 'addedAt'>, userId: string): Promise<WatchlistItemType | null> {
    const wl = await this.watchlistRepo.findById(watchlistId, userId);
    if (!wl) return null;
    const id = genId('wli');
    const addedAt = Date.now();
    const created = await this.watchlistRepo.addItem({ id, watchlistId, symbol: item.symbol, exchange: item.exchange, marketType: item.marketType, notes: item.notes });
    return { id: created.id, symbol: created.symbol, exchange: created.exchange as any, marketType: created.marketType as any, notes: created.notes || undefined, addedAt: Number(created.addedAt) };
  }

  public async removeWatchlistItem(watchlistId: string, symbol: string, exchange: string, marketType: string, userId: string): Promise<boolean> {
    const wl = await this.watchlistRepo.findById(watchlistId, userId);
    if (!wl) return false;
    return this.watchlistRepo.removeItemByUnique(watchlistId, symbol, exchange, marketType);
  }

  public async getBlacklist(): Promise<BlacklistEntry[]> {
    const entries = await this.blacklistRepo.findAll();
    return entries.map(toBlacklistEntry);
  }

  public async addBlacklistEntry(entry: Omit<BlacklistEntry, 'id' | 'addedAt'>): Promise<BlacklistEntry> {
    const id = genId('blk');
    const created = await this.blacklistRepo.create({ id, ...entry });
    for (const listener of this.blacklistListeners) listener();
    return { id, ...entry, addedAt: Number(created.addedAt) };
  }

  public async removeBlacklistEntry(id: string): Promise<void> {
    await this.blacklistRepo.delete(id);
    for (const listener of this.blacklistListeners) listener();
  }

  public async getAllAlertRules(): Promise<AlertRule[]> {
    const rules = await this.alertRuleRepo.findAll();
    return rules.map(toAlertRule);
  }

  public async getAlertRules(userId: string): Promise<AlertRule[]> {
    const rules = await this.alertRuleRepo.findByUser(userId);
    return rules.map(toAlertRule);
  }

  public async getAlertRuleById(ruleId: string, userId: string): Promise<AlertRule | null> {
    const rule = await this.alertRuleRepo.findById(ruleId, userId);
    return rule ? toAlertRule(rule) : null;
  }

  public async saveAlertRule(rule: Omit<AlertRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }, userId: string): Promise<AlertRule> {
    const now = Date.now();
    if (rule.id) {
      const existing = await this.alertRuleRepo.findById(rule.id, userId);
      if (!existing) {
        const allRules = await this.alertRuleRepo.findAll();
        const other = allRules.find(r => r.id === rule.id);
        if (other) {
          const error: any = new Error('Unauthorized to modify alert rule');
          error.statusCode = 403;
          throw error;
        }
      }
    }

    const id = rule.id || genId('rl');
    const created = await this.alertRuleRepo.create({
      id,
      userId,
      name: rule.name,
      enabled: rule.enabled ? 1 : 0,
      symbols: JSON.stringify(rule.symbols),
      exchanges: JSON.stringify(rule.exchanges),
      marketTypes: JSON.stringify(rule.marketTypes),
      logic: rule.logic,
      conditionsJson: JSON.stringify(rule.conditions),
      cooldownSeconds: rule.cooldownSeconds,
      notifyChannels: (rule.notifyChannels || ['IN_APP']).join(','),
    });

    return {
      ...rule,
      id,
      notifyChannels: rule.notifyChannels || ['IN_APP'],
      createdAt: now,
      updatedAt: now,
    };
  }

  public async createAlertRule(rule: Omit<AlertRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }, userId: string): Promise<AlertRule> {
    return this.saveAlertRule(rule, userId);
  }

  public async updateAlertRuleLastTriggered(ruleId: string, timestamp: number): Promise<void> {
    await this.alertRuleRepo.updateLastTriggered(ruleId, timestamp);
  }

  public async deleteAlertRule(ruleId: string, userId: string): Promise<boolean> {
    return this.alertRuleRepo.delete(ruleId, userId);
  }

  public async saveAlertTrigger(trigger: Omit<AlertTrigger, 'id'>, userId: string): Promise<AlertTrigger> {
    const id = genId('trg');
    const created = await this.alertTriggerRepo.create({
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
      channel: trigger.channel,
    });
    return { ...trigger, id };
  }

  public async getAlertTriggers(limit: number, userId: string): Promise<AlertTrigger[]> {
    const triggers = await this.alertTriggerRepo.findByUser(userId, limit);
    return triggers.map(toAlertTrigger);
  }

  public async markAlertTriggerRead(triggerId: string | undefined, userId: string): Promise<void> {
    if (triggerId) {
      await this.alertTriggerRepo.markRead(triggerId, userId);
    } else {
      await this.alertTriggerRepo.markAllRead(userId);
    }
  }

  public async clearAlertTriggers(userId: string): Promise<void> {
    await this.alertTriggerRepo.clear(userId);
  }

  public async getFilterPresets(userId: string): Promise<SavedFilterPreset[]> {
    const presets = await this.userRepo.findPresets(userId);
    return presets.map(p => ({
      id: p.id,
      name: p.name || '',
      isDefault: Boolean(p.isDefault),
      filters: JSON.parse(p.filtersJson || '{}'),
      createdAt: Number(p.createdAt),
    }));
  }

  public async saveFilterPreset(preset: Omit<SavedFilterPreset, 'id' | 'createdAt'> & { id?: string }, userId: string): Promise<SavedFilterPreset> {
    const id = preset.id || genId('pst');
    const createdAt = Date.now();

    if (preset.isDefault) {
      const existing = await this.userRepo.findPresets(userId);
      for (const ep of existing) {
        if (ep.isDefault) {
          await this.userRepo.deletePreset(ep.id, userId);
          await this.userRepo.createPreset({ id: ep.id, userId, name: ep.name || undefined, isDefault: 0, filtersJson: ep.filtersJson });
        }
      }
    }

    await this.userRepo.createPreset({ id, userId, name: preset.name, isDefault: preset.isDefault ? 1 : 0, filtersJson: JSON.stringify(preset.filters) });
    return { id, ...preset, createdAt };
  }

  public async deleteFilterPreset(presetId: string, userId: string): Promise<boolean> {
    return this.userRepo.deletePreset(presetId, userId);
  }

  public async saveWallRecord(wall: DetectedWall): Promise<void> {
    await this.detectedWallRepo.upsert(wall as any);
  }

  public async recordWallHistoricalOutcome(wall: DetectedWall, finalState: 'REMOVED' | 'FILLED', fillPercentage = 0): Promise<void> {
    const historyId = `wh_${wall.id}`;
    const now = Date.now();

    await this.wallHistoryRepo.create({
      id: historyId,
      symbol: wall.symbol,
      exchange: wall.exchange,
      marketType: wall.marketType,
      side: wall.side,
      price: wall.price,
      volumeUsd: wall.volumeUsd,
      referencePrice: wall.referencePrice,
      distancePercent: wall.distancePercent,
      firstSeenAt: wall.firstSeenAt,
      lastSeenAt: wall.lastSeenAt,
      durationSeconds: wall.durationSeconds,
      finalState,
      fillPercentage,
      peakVolumeUsd: wall.peakVolumeUsd,
      isAggregated: wall.isAggregated ? 1 : 0,
    } as any);

    await this.updateDailyAggregate(wall, finalState);
  }

  private async updateDailyAggregate(wall: DetectedWall, finalState: 'REMOVED' | 'FILLED'): Promise<void> {
    const dateStr = new Date().toISOString().split('T')[0];
    const exchange = wall.isAggregated ? 'AGGREGATED' : wall.exchange;

    const existing = await this.wallHistoryRepo.findDaily(dateStr, wall.symbol, exchange, wall.marketType);
    if (!existing) {
      await this.wallHistoryRepo.upsertDaily(dateStr, {
        id: `agg_${dateStr}_${wall.symbol}_${exchange}_${wall.marketType}`,
        date: dateStr,
        symbol: wall.symbol,
        exchange,
        marketType: wall.marketType,
        wallCount: 1,
        bidWallCount: wall.side === 'BID' ? 1 : 0,
        askWallCount: wall.side === 'ASK' ? 1 : 0,
        avgVolumeUsd: wall.volumeUsd,
        peakVolumeUsd: wall.peakVolumeUsd,
        avgDurationSeconds: wall.durationSeconds,
        filledCount: finalState === 'FILLED' ? 1 : 0,
        removedCount: finalState === 'REMOVED' ? 1 : 0,
        createdAt: Date.now(),
      } as any);
    } else {
      const currentCount = existing.wallCount;
      const newCount = currentCount + 1;
      const newAvgVol = (existing.avgVolumeUsd * currentCount + wall.volumeUsd) / newCount;
      const newPeak = Math.max(existing.peakVolumeUsd, wall.peakVolumeUsd);
      const newAvgDur = (existing.avgDurationSeconds * currentCount + wall.durationSeconds) / newCount;

      await this.wallHistoryRepo.upsertDaily(dateStr, {
        id: existing.id,
        date: dateStr,
        symbol: wall.symbol,
        exchange,
        marketType: wall.marketType,
        wallCount: newCount,
        bidWallCount: existing.bidWallCount + (wall.side === 'BID' ? 1 : 0),
        askWallCount: existing.askWallCount + (wall.side === 'ASK' ? 1 : 0),
        avgVolumeUsd: newAvgVol,
        peakVolumeUsd: newPeak,
        avgDurationSeconds: newAvgDur,
        filledCount: existing.filledCount + (finalState === 'FILLED' ? 1 : 0),
        removedCount: existing.removedCount + (finalState === 'REMOVED' ? 1 : 0),
      } as any);
    }
  }

  public async getWallHistory(symbol?: string, exchange?: string, limit = 100): Promise<HistoricalWallRecord[]> {
    const records = await this.wallHistoryRepo.findRecent(symbol, exchange, limit);
    return records.map(toHistoricalWall);
  }

  public async getDailyWallAggregates(days = 30): Promise<DailyWallAggregate[]> {
    const aggregates = await this.wallHistoryRepo.findRecentAggregates(days);
    return aggregates.map(toDailyAggregate);
  }

  public async cleanOldWallHistory(retentionDays = 90): Promise<void> {
    await this.wallHistoryRepo.cleanOld(retentionDays);
  }

  public async getUserSubscription(userId: string): Promise<UserSubscription> {
    const sub = await this.subscriptionRepo.findByUser(userId);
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
      await this.subscriptionRepo.upsert(defaultSub as any);
      return defaultSub;
    }
    return toSubscription(sub);
  }

  public async saveUserSubscription(sub: UserSubscription): Promise<void> {
    await this.subscriptionRepo.upsert(sub as any);
  }

  public async updateSubscriptionPlan(userId: string, plan: SubscriptionPlanId, status: SubscriptionStatus = 'active', provider = 'stripe', externalSubId?: string, externalCustId?: string): Promise<UserSubscription> {
    const existing = await this.getUserSubscription(userId);
    const updated: UserSubscription = {
      ...existing,
      plan,
      status,
      billingProvider: provider,
      externalSubscriptionId: externalSubId || existing.externalSubscriptionId,
      externalCustomerId: externalCustId || existing.externalCustomerId,
      updatedAt: Date.now(),
    };
    await this.subscriptionRepo.upsert(updated as any);
    return updated;
  }

  public async updateUserSubscription(userId: string, updates: Partial<UserSubscription>): Promise<UserSubscription> {
    const existing = await this.getUserSubscription(userId);
    const updated: UserSubscription = {
      ...existing,
      ...updates,
      userId,
      updatedAt: Date.now(),
    };
    await this.subscriptionRepo.upsert(updated as any);
    return updated;
  }

  public async recordBillingEvent(event: Omit<BillingEvent, 'id' | 'createdAt'>): Promise<BillingEvent> {
    const id = `bevt_${crypto.randomUUID().substring(0, 12)}`;
    const created = await this.subscriptionRepo.createBillingEvent({
      id,
      userId: event.userId,
      eventType: event.eventType,
      plan: event.plan,
      provider: event.provider,
      details: event.details ? JSON.stringify(event.details) : undefined,
      ipAddress: event.ipAddress,
    });
    return { ...event, id, createdAt: Number(created.createdAt) };
  }

  public async getBillingEvents(userId: string, limit = 50): Promise<BillingEvent[]> {
    const events = await this.subscriptionRepo.findBillingEvents(userId, limit);
    return events.map(toBillingEvent);
  }

  public async isWebhookEventProcessed(eventId: string): Promise<boolean> {
    return this.subscriptionRepo.isWebhookProcessed(eventId);
  }

  public async recordWebhookEvent(eventId: string, provider: string, eventType: string, payloadHash?: string, status = 'PROCESSED'): Promise<void> {
    await this.subscriptionRepo.recordWebhook({ eventId, provider, eventType, payloadHash, status });
  }

  public async createPaymentProof(data: {
    userId: string;
    plan: SubscriptionPlanId;
    interval: 'monthly' | 'yearly';
    amountUsd: number;
    currency?: string;
    imageData: string;
    mimeType: string;
    note?: string;
  }): Promise<PaymentProof> {
    const id = `proof_${crypto.randomUUID().substring(0, 12)}`;
    const created = await this.paymentProofRepo.create({
      id,
      userId: data.userId,
      plan: data.plan,
      interval: data.interval,
      amountUsd: data.amountUsd,
      currency: data.currency || 'USD',
      imageData: data.imageData,
      mimeType: data.mimeType,
      note: data.note || null,
      status: 'pending',
    } as any);
    return toPaymentProof(created);
  }

  public async getPaymentProofsByUser(userId: string, limit = 10): Promise<PaymentProof[]> {
    const proofs = await this.paymentProofRepo.findByUser(userId, limit);
    return proofs.map(toPaymentProof);
  }

  public async getAllPaymentProofs(limit = 200): Promise<PaymentProof[]> {
    const proofs = await this.paymentProofRepo.findAll(limit);
    return proofs.map(toPaymentProof);
  }

  public async getPaymentProofById(id: string): Promise<PaymentProof | null> {
    const proof = await this.paymentProofRepo.findById(id);
    return proof ? toPaymentProof(proof) : null;
  }

  public async updatePaymentProofStatus(id: string, status: 'pending' | 'approved' | 'rejected', reviewedBy?: string, expectedStatus?: 'pending' | 'approved' | 'rejected'): Promise<PaymentProof | null> {
    const updated = await this.paymentProofRepo.updateStatus(id, status, reviewedBy, expectedStatus);
    return updated ? toPaymentProof(updated) : null;
  }

  public async recordNotificationDelivery(delivery: Partial<NotificationDelivery> & { userId: string; channel: any; destination?: string }): Promise<NotificationDelivery> {
    const id = delivery.id || `notif_${crypto.randomUUID().substring(0, 16)}`;
    const now = delivery.createdAt || Date.now();

    const existing = await this.notifRepo.findById(id);
    if (existing) {
      await this.notifRepo.update(id, {
        status: delivery.status || 'pending',
        attempts: delivery.attempts ?? existing.attempts,
        nextAttemptAt: delivery.nextAttemptAt ?? existing.nextAttemptAt,
        lastAttemptAt: delivery.lastAttemptAt ?? existing.lastAttemptAt,
        deliveredAt: delivery.deliveredAt ?? existing.deliveredAt,
        lastError: delivery.lastError ?? existing.lastError,
      } as any);
    } else {
      await this.notifRepo.create({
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
  }

  public async createNotificationDelivery(delivery: Omit<NotificationDelivery, 'id' | 'createdAt' | 'attempts'>): Promise<NotificationDelivery> {
    const id = `notif_${crypto.randomUUID().substring(0, 16)}`;
    const now = Date.now();
    const created = await this.notifRepo.create({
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
    } as any);
    return {
      ...delivery,
      id,
      attempts: 0,
      maxAttempts: delivery.maxAttempts || 4,
      createdAt: now,
    };
  }

  public async getPendingNotificationDeliveries(limit = 25): Promise<NotificationDelivery[]> {
    const deliveries = await this.notifRepo.findPending(limit);
    return deliveries.map(toNotificationDelivery);
  }

  public async updateNotificationDelivery(id: string, updates: Partial<Pick<NotificationDelivery, 'status' | 'attempts' | 'nextAttemptAt' | 'lastAttemptAt' | 'deliveredAt' | 'lastError'>>): Promise<void> {
    await this.notifRepo.update(id, updates as any);
  }

  public async getNotificationDeliveryById(id: string): Promise<NotificationDelivery | null> {
    const n = await this.notifRepo.findById(id);
    return n ? toNotificationDelivery(n) : null;
  }

  public async getNotificationDeliveries(status?: string, limit = 100): Promise<NotificationDelivery[]> {
    const deliveries = status
      ? await this.notifRepo.findByStatus(status, limit)
      : await this.notifRepo.findByStatus('', limit);
    if (!status) {
      return deliveries.map(toNotificationDelivery);
    }
    return deliveries.map(toNotificationDelivery);
  }

  public async getFailedNotificationDeliveries(limit = 100): Promise<NotificationDelivery[]> {
    const deliveries = await this.notifRepo.findFailed(limit);
    return deliveries.map(toNotificationDelivery);
  }

  public async getNotificationDeliveryCount24h(userId: string): Promise<number> {
    return this.notifRepo.countRecentByUser(userId);
  }

  public async getAllUsersWithDetails(): Promise<Array<{ id: string; email: string; name: string; role: UserRole; plan: SubscriptionPlanId; subscriptionStatus: SubscriptionStatus; createdAt: number; activeAlertsCount: number; watchlistItemsCount: number }>> {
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
  }

  public async getAllUsers(): Promise<UserProfile[]> {
    const users = await this.userRepo.findAll();
    return users.map(toUserProfile);
  }

  public async updateUserRole(userId: string, newRole: UserRole): Promise<void> {
    await this.userRepo.updateRole(userId, String(newRole).toLowerCase());
  }

  public async updateUserPassword(userId: string, passwordHash: string, passwordSalt: string): Promise<void> {
    await this.userRepo.update(userId, { passwordHash, passwordSalt });
  }

  public async exportUserData(userId: string): Promise<object> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new Error(`User not found: ${userId}`);

    const settings = await this.userRepo.findSettings(userId);
    const watchlists = await this.getWatchlists(userId);
    const alertRules = await this.getAlertRules(userId);
    const alertTriggers = await this.getAlertTriggers(1000, userId);
    const subscription = await this.getUserSubscription(userId);
    const billingEvents = await this.getBillingEvents(userId, 1000);
    const auditLogs = await this.getAuditLogs(1000, userId);
    const telegramLink = await this.getUserTelegramLink(userId);
    const blacklist = await this.getBlacklist(); // global, not per user, but include if user has entries? Actually blacklist is global, but we can include user-specific items? The blacklist is global so we skip.

    const exchangeAccounts = (await ExchangeAccountModel.findAll({
      where: { userId },
      attributes: ['id', 'exchange', 'label', 'mode', 'status', 'createdAt'],
    })).map(a => ({
      id: a.id,
      exchange: a.exchange,
      label: a.label || undefined,
      mode: a.mode,
      status: a.status,
      createdAt: Number(a.createdAt),
    }));
    const tradingOrders = (await TradingOrderModel.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
      limit: 1000,
    })).map(o => ({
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
  }

  public async isEmailPermanentlyDeleted(email: string): Promise<boolean> {
    try {
      const row = await DeletedAccountModel.findOne({ where: { email: email.toLowerCase().trim() } });
      return Boolean(row);
    } catch {
      return false;
    }
  }

  public async markEmailPermanentlyDeleted(email: string, transaction?: any): Promise<void> {
    const normalized = email.toLowerCase().trim();
    const existing = await DeletedAccountModel.findOne({ where: { email: normalized }, transaction });
    if (existing) return;
    await DeletedAccountModel.create(
      {
        id: genId('del', 8),
        email: normalized,
        deletedAt: Date.now(),
      } as any,
      { transaction }
    );
  }

  public async deleteUserAccount(userId: string): Promise<void> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new Error(`User not found: ${userId}`);

    const transaction = await sequelize.transaction();

    try {
      const watchlists = await this.watchlistRepo.findByUser(userId);
      if (watchlists.length > 0) {
        await WatchlistItem.destroy({ where: { watchlistId: { [Op.in]: watchlists.map((w) => w.id) } }, transaction });
        await Watchlist.destroy({ where: { userId }, transaction });
      }

      const rules = await this.alertRuleRepo.findByUser(userId);
      if (rules.length > 0) {
        await AlertTriggerModel.destroy({ where: { ruleId: { [Op.in]: rules.map((r) => r.id) } }, transaction });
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

      await AuditLogModel.destroy({ where: { userId }, transaction });

      await Session.destroy({ where: { userId }, transaction });

      if (user.email) {
        await this.markEmailPermanentlyDeleted(user.email, transaction);
      }

      await User.destroy({ where: { id: userId }, transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  public async close(): Promise<void> {
    await closeSequelize();
    this.isInitialized = false;
  }
}
