import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useRouterState } from '@tanstack/react-router';

import type {
  MarketTicker,
  DetectedWall,
  AlertRule,
  AlertTrigger,
  Watchlist,
  BlacklistEntry,
  SavedFilterPreset,
  ScreenerFilters,
  UserSettings,
  ConnectorStatus,
  ExchangeId,
  MarketType,
  UserProfile,
  TrialInfo,
  SubscriptionStatus,
} from '@/types/index';
import type { PlanDefinition, UserSubscription } from '@/types/index';
import type { ActionResult } from '@/types/index';

import { INITIAL_SCREENER_FILTERS } from '@/lib/constants';

const FILTERS_STORAGE_KEY = 'myscreener.filters.v1';
import { PUBLIC_SCREENER_PREVIEW } from '@/lib/publicPreview';

import { applyThemeClass, useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/hooks/useAuth';
import { useBilling } from '@/hooks/useBilling';
import { useMarketData } from '@/hooks/useMarketData';
import { useAlerts } from '@/hooks/useAlerts';
import { useWatchlists } from '@/hooks/useWatchlists';
import { useBlacklist } from '@/hooks/useBlacklist';
import { usePresets } from '@/hooks/usePresets';
import { useAlertAudio } from '@/hooks/useAlertAudio';
import { useRealtimeAlerts } from '@/hooks/useRealtimeAlerts';

import { AlertToastContainer } from '@/components/AlertToast/AlertToastContainer';

export interface AppContextValue {
  theme: 'dark';
  toggleTheme: () => void;

  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signOut: () => Promise<void>;
  setUser: (user: UserProfile | null) => void;
  trial: TrialInfo | null;
  subscriptionStatus: SubscriptionStatus | null;
  requiresUpgrade: boolean;

  subscription: UserSubscription | null;
  plans: PlanDefinition[];
  openPricing: (highlightPlan?: string, reason?: string) => void;
  refreshSubscription: () => Promise<void>;
  refreshPlans: () => Promise<void>;
  handleStartCheckout: (planId: string, interval: 'monthly' | 'annual') => Promise<ActionResult>;
  handleOpenBillingPortal: () => Promise<void>;

  alertRules: AlertRule[];

  watchlists: Watchlist[];
  isSymbolWatchlisted: (symbol: string, exchange: ExchangeId, marketType: MarketType) => boolean;
  handleToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => Promise<boolean>;
  refreshWatchlists: () => Promise<void>;

  blacklist: BlacklistEntry[];
  handleAddBlacklist: (entry: Omit<BlacklistEntry, 'id' | 'addedAt'>) => Promise<ActionResult>;
  handleRemoveBlacklist: (id: string) => Promise<void>;

  presets: SavedFilterPreset[];
  refreshPresets: () => Promise<void>;
  handleSavePreset: (name: string, filtersOverride?: ScreenerFilters) => Promise<SavedFilterPreset | undefined>;
  handleDeletePreset: (id: string) => Promise<void>;

  filters: ScreenerFilters;
  setFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;

  settings: UserSettings | null;
  connectors: ConnectorStatus[];
  tickersLoading: boolean;
  handleSaveSettings: (patch: Partial<UserSettings>) => Promise<ActionResult>;
  handleRefreshHealth: () => Promise<ActionResult>;

  minVolumeUsd: number;
  maxDistancePercent: number;
  crossExchangeAggregation: boolean;
  handleUpdateMinVolume: (value: number) => Promise<void>;
  handleUpdateMaxDistance: (value: number) => Promise<void>;
  handleToggleAggregation: () => Promise<void>;

  handleSaveAlertRule: (rule: Partial<AlertRule>) => Promise<ActionResult>;
  handleDeleteAlertRule: (id: string) => Promise<void>;
  handleMarkAlertRead: (id: string) => Promise<void>;
  handleClearAlertTriggers: () => Promise<void>;
  handleTestSimulation: (rule: Partial<AlertRule>) => Promise<ActionResult>;

  openSymbolFocus: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
}

export interface RealtimeContextValue {
  tickers: MarketTicker[];
  activeWalls: DetectedWall[];
  alertTriggers: AlertTrigger[];
}

const AppContext = createContext<AppContextValue | null>(null);
const TickersContext = createContext<MarketTicker[] | null>(null);
const WallsContext = createContext<DetectedWall[] | null>(null);
const AlertTriggersContext = createContext<AlertTrigger[] | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  const { user, setUser, isAuthenticated, isLoading, trial, subscriptionStatus, subscriptionPlan, signOut } = useAuth();

  const isAdmin = (user?.role ?? '').toUpperCase() === 'ADMIN';
  const [trialExpiredNow, setTrialExpiredNow] = useState(false);

  useEffect(() => {
    if (trial?.status !== 'active' || !trial.trialEndDate) {
      setTrialExpiredNow(false);
      return;
    }
    const remainingMs = trial.trialEndDate - Date.now();
    if (remainingMs <= 0) {
      setTrialExpiredNow(true);
      return;
    }
    setTrialExpiredNow(false);
    const timer = window.setTimeout(() => setTrialExpiredNow(true), Math.min(remainingMs, 24 * 60 * 60 * 1000));
    return () => window.clearTimeout(timer);
  }, [trial?.status, trial?.trialEndDate]);

  const effectiveTrial: TrialInfo | null =
    trial && trialExpiredNow && trial.status === 'active'
      ? { ...trial, status: 'expired', remainingDays: 0, remainingHours: 0 }
      : trial;

  const isTrialActive = effectiveTrial?.status === 'active';
  const requiresUpgrade =
    !isAdmin &&
    !isTrialActive &&
    (subscriptionPlan === 'FREE' ||
      subscriptionStatus === 'expired' ||
      subscriptionStatus === 'cancelled' ||
      subscriptionStatus === 'past_due');
  const { theme, setTheme, toggleTheme } = useTheme(user);

  const {
    subscription,
    setSubscription,
    plans,
    openPricing,
    refreshSubscription,
    refreshPlans,
    handleStartCheckout,
    handleOpenBillingPortal,
  } = useBilling(isAuthenticated && !requiresUpgrade);

  const marketFeedEnabled = (isAuthenticated && !requiresUpgrade) || (!isAuthenticated && PUBLIC_SCREENER_PREVIEW);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [filters, setFilters] = useState<ScreenerFilters>(INITIAL_SCREENER_FILTERS);

  // Narrow REST catalog + SSE ticker deltas to only the active screener exchange(s) & marketType
  // when on /screener, slashing browser bandwidth and main-thread delta churn (~500 coins vs 28k+).
  // Other views (Arbitrage, Funding/OI, Walls, Watchlists) keep the full multi-exchange stream.
  const { streamExchanges, streamMarketType } = useMemo<{
    streamExchanges: string[] | undefined;
    streamMarketType: 'SPOT' | 'FUTURES' | undefined;
  }>(() => {
    if (pathname !== '/screener') return { streamExchanges: undefined, streamMarketType: undefined };
    let exchanges: string[] | undefined;
    let marketType: 'SPOT' | 'FUTURES' | undefined;
    if (filters.requiredVenues && filters.requiredVenues.length > 0) {
      exchanges = Array.from(new Set(filters.requiredVenues.map((v) => v.exchange))).sort();
      const mts = Array.from(new Set(filters.requiredVenues.map((v) => v.marketType)));
      if (mts.length === 1) marketType = mts[0];
    } else {
      if (filters.exchanges && filters.exchanges.length > 0) {
        exchanges = Array.from(new Set(filters.exchanges)).sort();
      }
      if (filters.marketType === 'SPOT' || filters.marketType === 'FUTURES') {
        marketType = filters.marketType;
      }
    }
    return { streamExchanges: exchanges, streamMarketType: marketType };
  }, [pathname, filters.requiredVenues, filters.exchanges, filters.marketType]);

  const {
    tickers,
    tickersLoading,
    setTickers,
    activeWalls,
    setActiveWalls,
    settings,
    connectors,
    handleSaveSettings,
    handleRefreshHealth,
    minVolumeUsd,
    maxDistancePercent,
    crossExchangeAggregation,
    handleUpdateMinVolume,
    handleUpdateMaxDistance,
    handleToggleAggregation,
  } = useMarketData(marketFeedEnabled, isAuthenticated && !requiresUpgrade, streamExchanges, streamMarketType);

  // Persist screener filters across reloads (hydrated after mount to avoid SSR mismatch;
  // explicit URL params take priority over stored filters).
  const filtersHydratedRef = useRef(false);
  useEffect(() => {
    try {
      const hasUrlFilters = typeof window !== 'undefined' && window.location.search.length > 1;
      const raw = window.localStorage.getItem(FILTERS_STORAGE_KEY);
      if (raw && !hasUrlFilters) {
        const saved = JSON.parse(raw) as Partial<ScreenerFilters>;
        setFilters((prev) => ({
          ...prev,
          ...saved,
          visibleColumns: { ...prev.visibleColumns, ...(saved.visibleColumns ?? {}) },
        }));
      }
    } catch {
      // corrupt or unavailable storage: ignore
    }
    filtersHydratedRef.current = true;
  }, []);

  useEffect(() => {
    if (!filtersHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(filters));
      } catch {
        // quota/private mode: ignore
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [filters]);

  const openPricingForLimit = useCallback(
    (resource: string) => openPricing(subscription?.plan ?? 'PRO', resource),
    [openPricing, subscription?.plan],
  );

  const {
    alertRules,
    alertTriggers,
    addAlertTrigger,
    handleSaveAlertRule,
    handleDeleteAlertRule,
    handleMarkAlertRead,
    handleClearAlertTriggers,
    handleTestSimulation: testSimulation,
  } = useAlerts(isAuthenticated && !requiresUpgrade, openPricingForLimit);

  const { watchlists, isSymbolWatchlisted, handleToggleWatchlist, refreshWatchlists } = useWatchlists(
    isAuthenticated && !requiresUpgrade,
    openPricingForLimit,
  );

  const { blacklist, handleAddBlacklist, handleRemoveBlacklist } = useBlacklist(isAuthenticated && !requiresUpgrade);
  const { presets, refreshPresets, handleSavePreset, handleDeletePreset } = usePresets(isAuthenticated && !requiresUpgrade, filters);

  const playAlertSound = useAlertAudio(settings?.soundEnabled ?? true);

  useEffect(() => {
    applyThemeClass('dark');
    if (settings?.theme && (settings.theme as string) !== 'dark') {
      handleSaveSettings({ theme: 'dark' as any }).catch(() => {});
    }
  }, [settings?.theme, handleSaveSettings]);

  useRealtimeAlerts({
    enabled: marketFeedEnabled,
    exchanges: streamExchanges,
    marketType: streamMarketType,
    onTickers: setTickers,
    setActiveWalls,
    onAlertTrigger: (trigger) => {
      addAlertTrigger(trigger);
      playAlertSound();
    },
    onSubscriptionUpdated: setSubscription,
  });

  const handleTestSimulation = useCallback(
    (rule: Partial<AlertRule>): Promise<ActionResult> => testSimulation(rule, playAlertSound),
    [testSimulation, playAlertSound],
  );

  const openSymbolFocus = useCallback(
    (symbol: string, exchange: ExchangeId, marketType: MarketType) => {
      navigate({
        href: `/focus?sym=${encodeURIComponent(symbol)}&ex=${encodeURIComponent(exchange)}&mt=${encodeURIComponent(marketType)}`,
      });
    },
    [navigate],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      user,
      isAuthenticated,
      isLoading,
      signOut,
      setUser,
      trial: effectiveTrial,
      subscriptionStatus,
      requiresUpgrade,
      subscription,
      plans,
      openPricing,
      refreshSubscription,
      refreshPlans,
      handleStartCheckout,
      handleOpenBillingPortal,
      alertRules,
      watchlists,
      isSymbolWatchlisted,
      handleToggleWatchlist,
      refreshWatchlists,
      blacklist,
      handleAddBlacklist,
      handleRemoveBlacklist,
      presets,
      refreshPresets,
      handleSavePreset,
      handleDeletePreset,
      filters,
      setFilters,
      settings,
      connectors,
      tickersLoading,
      handleSaveSettings,
      handleRefreshHealth,
      minVolumeUsd,
      maxDistancePercent,
      crossExchangeAggregation,
      handleUpdateMinVolume,
      handleUpdateMaxDistance,
      handleToggleAggregation,
      handleSaveAlertRule,
      handleDeleteAlertRule,
      handleMarkAlertRead,
      handleClearAlertTriggers,
      handleTestSimulation,
      openSymbolFocus,
    }),
    [
      theme, toggleTheme, user, isAuthenticated, isLoading, signOut, setUser, trial, subscriptionStatus, requiresUpgrade, subscription, plans,
      openPricing, refreshSubscription, refreshPlans, handleStartCheckout,
      handleOpenBillingPortal, alertRules, watchlists,
      isSymbolWatchlisted, handleToggleWatchlist, refreshWatchlists, blacklist, handleAddBlacklist,
      handleRemoveBlacklist, presets, refreshPresets, handleSavePreset, handleDeletePreset, filters, setFilters,
      settings, connectors, tickersLoading, handleSaveSettings,
      handleRefreshHealth, minVolumeUsd, maxDistancePercent, crossExchangeAggregation,
      handleUpdateMinVolume, handleUpdateMaxDistance, handleToggleAggregation, handleSaveAlertRule,
      handleDeleteAlertRule, handleMarkAlertRead, handleClearAlertTriggers, handleTestSimulation,
      openSymbolFocus,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      <TickersContext.Provider value={tickers}>
        <WallsContext.Provider value={activeWalls}>
          <AlertTriggersContext.Provider value={alertTriggers}>
            {children}
            <AlertToastContainer />
          </AlertTriggersContext.Provider>
        </WallsContext.Provider>
      </TickersContext.Provider>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProviders');
  }
  return ctx;
}

export function useTickers(): MarketTicker[] {
  const ctx = useContext(TickersContext);
  if (ctx === null) {
    throw new Error('useTickers must be used within AppProviders');
  }
  return ctx;
}

export function useActiveWalls(): DetectedWall[] {
  const ctx = useContext(WallsContext);
  if (ctx === null) {
    throw new Error('useActiveWalls must be used within AppProviders');
  }
  return ctx;
}

export function useAlertTriggers(): AlertTrigger[] {
  const ctx = useContext(AlertTriggersContext);
  if (ctx === null) {
    throw new Error('useAlertTriggers must be used within AppProviders');
  }
  return ctx;
}

export function useRealtimeData(): RealtimeContextValue {
  const tickers = useTickers();
  const activeWalls = useActiveWalls();
  const alertTriggers = useAlertTriggers();
  return useMemo(
    () => ({ tickers, activeWalls, alertTriggers }),
    [tickers, activeWalls, alertTriggers],
  );
}
