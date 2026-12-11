'use client';

import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchActiveWalls,
  fetchConnectorHealth,
  fetchTickers,
  fetchUserSettings,
  updateUserSettings,
  updateWallConfig,
} from '@/lib/api';
import { WALL_ENGINE_DEFAULTS } from '@/lib/constants';
import type { ActionResult, ConnectorStatus, DetectedWall, ExchangeId, MarketTicker, MarketType, UserSettings } from '@/types/index';

export interface UseMarketDataResult {
  tickers: MarketTicker[];
  tickersLoading: boolean;
  setTickers: React.Dispatch<React.SetStateAction<MarketTicker[]>>;
  activeWalls: DetectedWall[];
  setActiveWalls: React.Dispatch<React.SetStateAction<DetectedWall[]>>;
  settings: UserSettings | null;
  connectors: ConnectorStatus[];
  handleSaveSettings: (patch: Partial<UserSettings>) => Promise<ActionResult>;
  handleRefreshHealth: () => Promise<ActionResult>;
  minVolumeUsd: number;
  maxDistancePercent: number;
  crossExchangeAggregation: boolean;
  handleUpdateMinVolume: (value: number) => Promise<void>;
  handleUpdateMaxDistance: (value: number) => Promise<void>;
  handleToggleAggregation: () => Promise<void>;
}

export function useMarketData(
  enabled: boolean,
  fetchSettings = enabled,
  scopedExchanges?: string[],
  scopedMarketType?: 'SPOT' | 'FUTURES',
): UseMarketDataResult {
  const [tickers, setTickersState] = useState<MarketTicker[]>([]);
  const [tickersLoading, setTickersLoading] = useState<boolean>(true);
  const [activeWalls, setActiveWalls] = useState<DetectedWall[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [connectors, setConnectors] = useState<ConnectorStatus[]>([]);
  const [minVolumeUsd, setMinVolumeUsd] = useState<number>(WALL_ENGINE_DEFAULTS.minVolumeUsd);
  const [maxDistancePercent, setMaxDistancePercent] = useState<number>(WALL_ENGINE_DEFAULTS.maxDistancePercent);
  const [crossExchangeAggregation, setCrossExchangeAggregation] = useState<boolean>(
    WALL_ENGINE_DEFAULTS.crossExchangeAggregation,
  );

  const tickerCountRef = useRef<number>(0);
  const lastTickerSyncAtRef = useRef<number>(0);

  const setTickers: React.Dispatch<React.SetStateAction<MarketTicker[]>> = useCallback((action) => {
    setTickersState((prev) => {
      const next = typeof action === 'function' ? action(prev) : action;
      if (next.length > 0) {
        tickerCountRef.current = next.length;
        lastTickerSyncAtRef.current = Date.now();
        setTickersLoading(false);
        return next;
      }
      return prev.length > 0 ? prev : next;
    });
  }, []);

  const scopedExchangesKey =
    scopedExchanges && scopedExchanges.length > 0 ? Array.from(new Set(scopedExchanges)).sort().join(',') : '';

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    let fullTickersLoaded = false;

    const loadFullTickers = () =>
      fetchTickers(
        scopedExchangesKey
          ? {
              exchanges: scopedExchangesKey.split(',') as ExchangeId[],
              ...(scopedMarketType ? { marketType: scopedMarketType } : {}),
            }
          : scopedMarketType
            ? { marketType: scopedMarketType }
            : undefined,
      )
        .then((all) => {
          if (cancelled) return;
          if (all.length > 0) {
            fullTickersLoaded = true;
            startTransition(() => {
              setTickers(all);
              setTickersLoading(false);
            });
          } else if (tickerCountRef.current === 0) {
            setTickersLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled && tickerCountRef.current === 0) setTickersLoading(false);
        });

    // Stage 1: Fetch the active URL venue slice (e.g. ?venues=GATE:FUTURES) or default Binance Futures
    // (~500 tickers, <30ms) for instant first paint before upgrading to the full 28k+ catalog.
    let fastFilter: { exchanges?: ExchangeId[]; marketType?: MarketType; requiredVenues?: Array<{ exchange: ExchangeId; marketType: MarketType }> } = {
      exchanges: ['BINANCE'],
      marketType: 'FUTURES',
    };
    if (typeof window !== 'undefined') {
      const venuesParam = new URLSearchParams(window.location.search).get('venues');
      if (venuesParam && venuesParam !== 'all') {
        const parsedVenues = venuesParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((entry) => {
            const [ex, mt] = entry.split(':');
            if (!ex || (mt !== 'SPOT' && mt !== 'FUTURES')) return null;
            return { exchange: ex.toUpperCase() as ExchangeId, marketType: mt as MarketType };
          })
          .filter((v): v is { exchange: ExchangeId; marketType: MarketType } => v !== null);
        if (parsedVenues.length > 0) {
          fastFilter = { requiredVenues: parsedVenues };
        }
      }
    }

    const fastTickersTask = fetchTickers(fastFilter)
      .then((fast) => {
        if (cancelled || fullTickersLoaded) return;
        if (fast.length > 0) {
          setTickers((prev) => (prev.length === 0 ? fast : prev));
          setTickersLoading(false);
        }
      })
      .catch(() => {});

    // Stage 2: Only fetch Stage 2 catalog if it adds venues beyond Stage 1 (avoid duplicate fetch
    // when Stage 1 already loaded the exact scoped exchange + marketType slice, e.g. BINANCE:FUTURES).
    const stage1CoversScope = Boolean(
      scopedExchangesKey &&
        scopedMarketType &&
        fastFilter.exchanges?.length === 1 &&
        fastFilter.exchanges[0] === scopedExchangesKey &&
        fastFilter.marketType === scopedMarketType,
    );
    const fullTickersTask = stage1CoversScope
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          window.setTimeout(() => {
            if (cancelled) {
              resolve();
              return;
            }
            void loadFullTickers().finally(resolve);
          }, 120);
        });

    const tasks: Promise<unknown>[] = [
      fastTickersTask,
      fullTickersTask,
      fetchActiveWalls().then((d) => !cancelled && d.length > 0 && setActiveWalls(d)),
      fetchConnectorHealth().then((d) => !cancelled && setConnectors(d)),
    ];
    if (fetchSettings) {
      tasks.push(
        fetchUserSettings().then((d) => {
          if (cancelled) return;
          setSettings(d);
          setMinVolumeUsd(d.wallMinVolumeDefaultUsd);
          setMaxDistancePercent(d.wallDistanceDefaultPercent);
          setCrossExchangeAggregation(d.defaultCrossExchangeAggregation);
        }),
      );
    }
    Promise.allSettled(tasks);

    // Resilient fallback sync: retry quickly while catalog is empty, or refresh if SSE is silent >45s.
    const fallbackSyncTimer = setInterval(() => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const staleMs = Date.now() - lastTickerSyncAtRef.current;
      if (tickerCountRef.current === 0 || staleMs > 45_000) {
        void loadFullTickers();
        fetchActiveWalls()
          .then((d) => {
            if (!cancelled) setActiveWalls(d);
          })
          .catch(() => {});
      }
    }, 1_500);

    const healthTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchConnectorHealth().then((d) => !cancelled && setConnectors(d)).catch(() => {});
    }, 20_000);

    return () => {
      cancelled = true;
      clearInterval(fallbackSyncTimer);
      clearInterval(healthTimer);
    };
  }, [enabled, fetchSettings, scopedExchangesKey, scopedMarketType, setTickers]);

  const handleSaveSettings = useCallback(async (patch: Partial<UserSettings>): Promise<ActionResult> => {
    try {
      const updated = await updateUserSettings(patch);
      setSettings(updated);
      if (typeof patch.wallMinVolumeDefaultUsd === 'number') setMinVolumeUsd(patch.wallMinVolumeDefaultUsd);
      if (typeof patch.wallDistanceDefaultPercent === 'number') setMaxDistancePercent(patch.wallDistanceDefaultPercent);
      if (typeof patch.defaultCrossExchangeAggregation === 'boolean')
        setCrossExchangeAggregation(patch.defaultCrossExchangeAggregation);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to save settings' };
    }
  }, []);

  const handleRefreshHealth = useCallback(async (): Promise<ActionResult> => {
    try {
      setConnectors(await fetchConnectorHealth());
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to refresh health' };
    }
  }, []);

  const handleUpdateMinVolume = useCallback(async (value: number): Promise<void> => {
    setMinVolumeUsd(value);
    if (!fetchSettings) return;
    try {
      await updateWallConfig({ minVolumeUsd: value });
    } catch (err) {
      console.error('Wall config update failed:', err);
    }
  }, [fetchSettings]);

  const handleUpdateMaxDistance = useCallback(async (value: number): Promise<void> => {
    setMaxDistancePercent(value);
    if (!fetchSettings) return;
    try {
      await updateWallConfig({ maxDistancePercent: value });
    } catch (err) {
      console.error('Wall config update failed:', err);
    }
  }, [fetchSettings]);

  const handleToggleAggregation = useCallback(async (): Promise<void> => {
    setCrossExchangeAggregation((prev) => {
      const next = !prev;
      if (fetchSettings) {
        updateWallConfig({ crossExchangeAggregation: next }).catch(() => {});
      }
      return next;
    });
  }, [fetchSettings]);

  return {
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
  };
}
