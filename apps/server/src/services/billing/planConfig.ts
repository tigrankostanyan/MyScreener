import { ExchangeId, PlanDefinition, SubscriptionPlanId } from '../../types/index.js';

export const ALL_SUPPORTED_EXCHANGES: ExchangeId[] = [
  'BINANCE',
  'BYBIT',
  'MEXC',
  'OKX',
  'GATE',
  'BITGET',
  'KUCOIN',
  'HYPERLIQUID',
  'ASTERDEX',
  'KRAKEN',
  'BINGX',
  'LIGHTER',
  'STOCK_EXCHANGE'
];

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlanId, PlanDefinition> = {
  FREE: {
    id: 'FREE',
    name: 'Starter',
    priceMonthlyUsd: 19,
    priceYearlyUsd: 205.2, // $17.10/mo (-10% annual discount)
    description: 'Getting started — core real-time screening across all markets.',
    badge: 'STARTER',
    limits: {
      maxWatchlistItems: 30,
      maxActiveAlerts: 10,
      maxActiveWallRules: 10,
      allowedExchanges: ALL_SUPPORTED_EXCHANGES,
      alertHistoryRetentionDays: 1,
      wallHistoryAccessDays: 1,
      realtimeFeatureAccess: true,
      allowedNotificationChannels: ['IN_APP', 'EMAIL', 'TELEGRAM'],
      advancedFilters: true,
      crossExchangeAggregation: false,
      maxConnectionsPerUser: 2,
      tradingEnabled: false,
      liveTrading: false,
      maxExchangeAccounts: 0,
      maxOrdersPerDay: 0,
      maxOrderNotionalUsd: 0,
      maxDailyNotionalUsd: 0
    },
    features: [
      'All 12 crypto exchanges + US stocks',
      'Up to 30 watchlist items',
      'Up to 10 alert rules',
      'Screener, Focus View & Blacklist',
      'Wall & Spoof Radar (Standard)',
      'Whales, Spikes, Funding & OI',
      'In-app, Telegram & Email alerts',
      '24-hour history'
    ]
  },
  PRO: {
    id: 'PRO',
    name: 'Pro Trader',
    priceMonthlyUsd: 35,
    priceYearlyUsd: 378, // $31.50/mo (-10% annual discount)
    description: 'Active traders — full market access, fast 250ms radar, arbitrage and 30-day history.',
    badge: 'MOST POPULAR',
    popular: true,
    limits: {
      maxWatchlistItems: 100,
      maxActiveAlerts: 40,
      maxActiveWallRules: 40,
      allowedExchanges: ALL_SUPPORTED_EXCHANGES,
      alertHistoryRetentionDays: 30,
      wallHistoryAccessDays: 30,
      realtimeFeatureAccess: true,
      allowedNotificationChannels: ['IN_APP', 'EMAIL', 'TELEGRAM'],
      advancedFilters: true,
      crossExchangeAggregation: false,
      maxConnectionsPerUser: 5,
      tradingEnabled: true,
      liveTrading: true,
      maxExchangeAccounts: 3,
      maxOrdersPerDay: 200,
      maxOrderNotionalUsd: 50000,
      maxDailyNotionalUsd: 500000
    },
    features: [
      'All 12 crypto exchanges + US stocks',
      'Up to 100 watchlist items',
      'Up to 40 alert rules',
      'Screener, Focus View & Blacklist',
      'Wall & Spoof Radar (Fast 250ms)',
      'Whales, Spikes, Funding & OI',
      'In-app, Telegram & Email alerts',
      'Arbitrage & Trading',
      '30-day history'
    ]
  },
  ADVANCED: {
    id: 'ADVANCED',
    name: 'Institutional',
    priceMonthlyUsd: 49,
    priceYearlyUsd: 529.2, // $44.10/mo (-10% annual discount)
    description: 'Desks and teams — automation, combined wall view, 90-day history and multi-device access.',
    badge: 'INSTITUTIONAL',
    limits: {
      maxWatchlistItems: 250,
      maxActiveAlerts: 100,
      maxActiveWallRules: 50,
      allowedExchanges: ALL_SUPPORTED_EXCHANGES,
      alertHistoryRetentionDays: 90,
      wallHistoryAccessDays: 90,
      realtimeFeatureAccess: true,
      allowedNotificationChannels: ['IN_APP', 'EMAIL', 'TELEGRAM', 'WEBHOOK'],
      advancedFilters: true,
      crossExchangeAggregation: true,
      maxConnectionsPerUser: 15,
      tradingEnabled: true,
      liveTrading: true,
      maxExchangeAccounts: 10,
      maxOrdersPerDay: 1000,
      maxOrderNotionalUsd: 250000,
      maxDailyNotionalUsd: 5000000
    },
    features: [
      'All 12 crypto exchanges + US stocks',
      'Up to 250 watchlist items',
      'Up to 100 alert rules',
      'Screener, Focus View & Blacklist',
      'Wall & Spoof Radar (Fast 250ms)',
      'Whales, Spikes, Funding & OI',
      'In-app, Telegram, Email & Webhook alerts',
      'Arbitrage & Trading',
      'Combined wall view',
      '90-day history'
    ]
  }
};

export function getPlanDefinition(planId: SubscriptionPlanId = 'FREE'): PlanDefinition {
  return SUBSCRIPTION_PLANS[planId] || SUBSCRIPTION_PLANS.FREE;
}
