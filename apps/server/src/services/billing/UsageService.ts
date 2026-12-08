import { UsageStats } from '../../types/index.js';
import { DatabaseService } from '../../db/database.js';
import { getPlanDefinition } from './planConfig.js';
import { TradingService } from '../trading/TradingService.js';
import { TradingRiskService } from '../trading/TradingRiskService.js';

export class UsageService {
  private static instance: UsageService;
  private db: DatabaseService;

  private constructor() {
    this.db = DatabaseService.getInstance();
  }

  public static getInstance(): UsageService {
    if (!UsageService.instance) {
      UsageService.instance = new UsageService();
    }
    return UsageService.instance;
  }

  public async getUsage(userId: string): Promise<UsageStats> {
    const subscription = await this.db.getUserSubscription(userId);
    const planDef = getPlanDefinition(subscription.plan);

    const rules = await this.db.getAlertRules(userId);
    const activeAlertsCount = rules.filter(r => r.enabled).length;

    const watchlists = await this.db.getWatchlists(userId);
    let watchlistItemsCount = 0;
    for (const wl of watchlists) {
      watchlistItemsCount += wl.items.length;
    }

    const wallRulesCount = rules.filter(r => 
      r.enabled && r.conditions.some(c => c.type === 'WALL_DETECTED')
    ).length;

    const notificationDeliveries24h = await this.db.getNotificationDeliveryCount24h(userId);

    const tradingService = TradingService.getInstance();
    const exchangeAccountsCount = await tradingService.countAccounts(userId);
    const ordersTodayCount = await tradingService.countOrdersToday(userId);

    const tradingRisk = TradingRiskService.getInstance();
    const dailyNotionalUsd = await tradingRisk.sumTodayNotional(userId);

    return {
      userId,
      plan: subscription.plan,
      status: subscription.status,
      activeAlertsCount,
      maxActiveAlerts: planDef.limits.maxActiveAlerts,
      watchlistItemsCount,
      maxWatchlistItems: planDef.limits.maxWatchlistItems,
      wallRulesCount,
      maxWallRules: planDef.limits.maxActiveWallRules,
      notificationDeliveries24h,
      allowedExchanges: planDef.limits.allowedExchanges,
      allowedChannels: planDef.limits.allowedNotificationChannels,
      crossExchangeAggregation: planDef.limits.crossExchangeAggregation,
      advancedFilters: planDef.limits.advancedFilters,
      wallHistoryAccessDays: planDef.limits.wallHistoryAccessDays,
      tradingEnabled: planDef.limits.tradingEnabled,
      liveTrading: planDef.limits.liveTrading,
      exchangeAccountsCount,
      maxExchangeAccounts: planDef.limits.maxExchangeAccounts,
      ordersTodayCount,
      maxOrdersPerDay: planDef.limits.maxOrdersPerDay,
      maxOrderNotionalUsd: planDef.limits.maxOrderNotionalUsd,
      maxDailyNotionalUsd: planDef.limits.maxDailyNotionalUsd,
      dailyNotionalUsd: Math.round(dailyNotionalUsd * 100) / 100,
      tradingHalted: tradingRisk.isHalted()
    };
  }
}
