import { 
  AlertCondition, 
  AlertRule, 
  EntitlementCheckResult, 
  ExchangeId, 
  NotificationChannelType, 
  SubscriptionPlanId 
} from '../../types/index.js';
import { DatabaseService } from '../../db/database.js';
import { getPlanDefinition } from './planConfig.js';
import { UsageService } from './UsageService.js';
import { TradingService } from '../trading/TradingService.js';
import { TradingRiskService } from '../trading/TradingRiskService.js';
import { TradingMode } from '../../types/trading.js';

export class EntitlementService {
  private static instance: EntitlementService;
  private db: DatabaseService;
  private usageService: UsageService;

  private constructor() {
    this.db = DatabaseService.getInstance();
    this.usageService = UsageService.getInstance();
  }

  public static getInstance(): EntitlementService {
    if (!EntitlementService.instance) {
      EntitlementService.instance = new EntitlementService();
    }
    return EntitlementService.instance;
  }

  private async isAdminUser(userId: string): Promise<boolean> {
    const user = await this.db.getUserById(userId);
    return (user?.role ?? '').toUpperCase() === 'ADMIN';
  }

  public async canCreateAlert(userId: string, rule: Partial<AlertRule>): Promise<EntitlementCheckResult> {
    if (await this.isAdminUser(userId)) return { allowed: true };

    const sub = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(sub.plan);
    const usage = await this.usageService.getUsage(userId);

    if (usage.activeAlertsCount >= plan.limits.maxActiveAlerts) {
      return {
        allowed: false,
        code: 'PLAN_LIMIT_REACHED',
        reason: `Your ${plan.name} plan limit of ${plan.limits.maxActiveAlerts} active alerts has been reached. Upgrade your plan to create more alerts.`,
        limit: plan.limits.maxActiveAlerts,
        currentUsage: usage.activeAlertsCount
      };
    }

    const isWallRule = rule.conditions?.some(c => c.type === 'WALL_DETECTED');
    if (isWallRule && usage.wallRulesCount >= plan.limits.maxActiveWallRules) {
      return {
        allowed: false,
        code: 'PLAN_LIMIT_REACHED',
        reason: `Your ${plan.name} plan allows up to ${plan.limits.maxActiveWallRules} active wall detection rules. Please upgrade to add more.`,
        limit: plan.limits.maxActiveWallRules,
        currentUsage: usage.wallRulesCount
      };
    }

    if (rule.notifyChannels && rule.notifyChannels.length > 0) {
      for (const ch of rule.notifyChannels) {
        if (!plan.limits.allowedNotificationChannels.includes(ch)) {
          return {
            allowed: false,
            code: 'CHANNEL_NOT_ALLOWED',
            reason: `Notification channel '${ch}' is not available on ${plan.name}. ${ch === 'TELEGRAM' ? 'Upgrade to PRO to unlock Telegram alerts.' : 'Upgrade to ADVANCED to unlock custom Webhook alerts.'}`
          };
        }
      }
    }

    if (rule.exchanges && rule.exchanges.length > 0) {
      for (const ex of rule.exchanges) {
        if (!plan.limits.allowedExchanges.includes(ex)) {
          return {
            allowed: false,
            code: 'EXCHANGE_NOT_ALLOWED',
            reason: `Exchange '${ex}' is not available on ${plan.name}. Upgrade to PRO to monitor all global crypto exchanges and stock feeds.`
          };
        }
      }
    }

    const advancedTypes = ['RSI_OVERBOUGHT', 'RSI_OVERSOLD', 'FUNDING_RATE_ANOMALY', 'VOLUME_SPIKE'];
    const hasAdvancedCondition = rule.conditions?.some(c => advancedTypes.includes(c.type));
    if (hasAdvancedCondition && !plan.limits.advancedFilters) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_AVAILABLE',
        reason: `Technical indicator alerts (RSI, Funding Rate Anomaly) require a PRO or ADVANCED subscription.`
      };
    }

    return { allowed: true };
  }

  public async canAddWatchlistItem(userId: string, exchange?: ExchangeId): Promise<EntitlementCheckResult> {
    if (await this.isAdminUser(userId)) return { allowed: true };

    const sub = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(sub.plan);
    const usage = await this.usageService.getUsage(userId);

    if (usage.watchlistItemsCount >= plan.limits.maxWatchlistItems) {
      return {
        allowed: false,
        code: 'PLAN_LIMIT_REACHED',
        reason: `Watchlist limit reached (${usage.watchlistItemsCount}/${plan.limits.maxWatchlistItems} items on ${plan.name}). Upgrade to add more items.`,
        limit: plan.limits.maxWatchlistItems,
        currentUsage: usage.watchlistItemsCount
      };
    }

    if (exchange && !plan.limits.allowedExchanges.includes(exchange)) {
      return {
        allowed: false,
        code: 'EXCHANGE_NOT_ALLOWED',
        reason: `Exchange '${exchange}' is not accessible on ${plan.name}. Upgrade to PRO for multi-exchange monitoring.`
      };
    }

    return { allowed: true };
  }

  public async canUseCrossExchangeAggregation(userId: string): Promise<EntitlementCheckResult> {
    if (await this.isAdminUser(userId)) return { allowed: true };

    const sub = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(sub.plan);

    if (!plan.limits.crossExchangeAggregation) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_AVAILABLE',
        reason: `Cross-exchange wall aggregation requires an ADVANCED Institutional plan.`
      };
    }

    return { allowed: true };
  }

  public async canUseAdvancedFilters(userId: string): Promise<EntitlementCheckResult> {
    if (await this.isAdminUser(userId)) return { allowed: true };

    const sub = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(sub.plan);

    if (!plan.limits.advancedFilters) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_AVAILABLE',
        reason: `Advanced quantitative indicators and filters are unlocked on PRO and ADVANCED plans.`
      };
    }

    return { allowed: true };
  }

  public async canAccessHistory(userId: string, requestedDays: number): Promise<EntitlementCheckResult> {
    if (await this.isAdminUser(userId)) return { allowed: true };

    const sub = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(sub.plan);

    if (requestedDays > plan.limits.wallHistoryAccessDays) {
      return {
        allowed: false,
        code: 'PLAN_LIMIT_REACHED',
        reason: `${plan.name} allows up to ${plan.limits.wallHistoryAccessDays} days of historical wall analysis. Upgrade to access up to 90 days.`,
        limit: plan.limits.wallHistoryAccessDays
      };
    }

    return { allowed: true };
  }

  public async canUseChannel(userId: string, channel: NotificationChannelType): Promise<EntitlementCheckResult> {
    if (await this.isAdminUser(userId)) return { allowed: true };

    const sub = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(sub.plan);

    if (!plan.limits.allowedNotificationChannels.includes(channel)) {
      return {
        allowed: false,
        code: 'CHANNEL_NOT_ALLOWED',
        reason: `Channel '${channel}' requires a ${channel === 'WEBHOOK' ? 'ADVANCED' : 'PRO'} subscription.`
      };
    }

    return { allowed: true };
  }

  public async canTrade(userId: string, exchange: ExchangeId, mode: TradingMode, kind: 'ACCOUNT' | 'ORDER' = 'ORDER'): Promise<EntitlementCheckResult> {
    if (await this.isAdminUser(userId)) return { allowed: true };

    const sub = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(sub.plan);

    if (!plan.limits.tradingEnabled) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_AVAILABLE',
        reason: `Trading is not available on ${plan.name}.`
      };
    }

    if (mode === 'LIVE' && !plan.limits.liveTrading) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_AVAILABLE',
        reason: `Live trading requires a PRO or ADVANCED subscription. Paper trading is available on ${plan.name}.`
      };
    }

    if (!plan.limits.allowedExchanges.includes(exchange)) {
      return {
        allowed: false,
        code: 'EXCHANGE_NOT_ALLOWED',
        reason: `Trading on '${exchange}' is not accessible on ${plan.name}. Upgrade to PRO for multi-exchange trading.`
      };
    }

    const tradingService = TradingService.getInstance();

    if (kind === 'ACCOUNT') {
      const accountsCount = await tradingService.countAccounts(userId);
      if (accountsCount >= plan.limits.maxExchangeAccounts) {
        return {
          allowed: false,
          code: 'PLAN_LIMIT_REACHED',
          reason: `Your ${plan.name} plan allows up to ${plan.limits.maxExchangeAccounts} exchange account(s). Upgrade to connect more.`,
          limit: plan.limits.maxExchangeAccounts,
          currentUsage: accountsCount
        };
      }
      return { allowed: true };
    }

    const ordersTodayCount = await tradingService.countOrdersToday(userId);
    if (ordersTodayCount >= plan.limits.maxOrdersPerDay) {
      return {
        allowed: false,
        code: 'PLAN_LIMIT_REACHED',
        reason: `Daily order limit reached (${ordersTodayCount}/${plan.limits.maxOrdersPerDay} on ${plan.name}). Upgrade for a higher daily quota.`,
        limit: plan.limits.maxOrdersPerDay,
        currentUsage: ordersTodayCount
      };
    }

    return { allowed: true };
  }

  public async canPlaceNotional(userId: string, notionalUsd: number): Promise<EntitlementCheckResult> {
    if (await this.isAdminUser(userId)) return { allowed: true };

    if (TradingRiskService.getInstance().isHalted()) {
      return {
        allowed: false,
        code: 'TRADING_HALTED',
        reason: 'Trading is temporarily halted by the operator.'
      };
    }

    const sub = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(sub.plan);

    if (notionalUsd > plan.limits.maxOrderNotionalUsd) {
      return {
        allowed: false,
        code: 'PLAN_LIMIT_REACHED',
        reason: `Order notional $${Math.round(notionalUsd).toLocaleString()} exceeds your ${plan.name} per-order limit of $${plan.limits.maxOrderNotionalUsd.toLocaleString()}.`,
        limit: plan.limits.maxOrderNotionalUsd,
        currentUsage: Math.round(notionalUsd)
      };
    }

    const usedNotional = await TradingRiskService.getInstance().sumTodayNotional(userId);
    if (usedNotional + notionalUsd > plan.limits.maxDailyNotionalUsd) {
      return {
        allowed: false,
        code: 'PLAN_LIMIT_REACHED',
        reason: `Daily notional limit reached ($${Math.round(usedNotional).toLocaleString()} / $${plan.limits.maxDailyNotionalUsd.toLocaleString()} on ${plan.name}).`,
        limit: plan.limits.maxDailyNotionalUsd,
        currentUsage: Math.round(usedNotional)
      };
    }

    return { allowed: true };
  }
}
