'use client';

import { startTransition, useEffect, useRef } from 'react';

import type { MarketTicker, DetectedWall, AlertTrigger } from '@/types/index';
import type { UserSubscription } from '@/types/index';
import { connectRealtime, buildTickerMap, applyTickersDelta, type TickersDelta } from '@/lib/realtime/sse';

export interface RealtimeHandlers {
  onTickers: (tickers: MarketTicker[]) => void;
  onTickersDelta?: (delta: TickersDelta) => void;
  onWallsSnapshot?: (walls: DetectedWall[]) => void;
  onWallEvent: (wall: DetectedWall, eventType: string) => void;
  onAlertTrigger: (trigger: AlertTrigger) => void;
  onSubscriptionUpdated: (sub: UserSubscription) => void;
}

export function useRealtime(
  enabled: boolean,
  handlers: RealtimeHandlers,
  exchanges?: string[],
  marketType?: 'SPOT' | 'FUTURES',
): void {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const exchangesKey =
    exchanges && exchanges.length > 0 ? Array.from(new Set(exchanges)).sort().join(',') : '';

  const tickersRef = useRef<Map<string, MarketTicker>>(new Map());
  const hasSnapshotRef = useRef(false);
  const pendingUpdatedRef = useRef<Map<string, MarketTicker>>(new Map());
  const pendingRemovedRef = useRef<Map<string, TickersDelta['removed'][number]>>(new Map());

  useEffect(() => {
    if (!enabled) return;

    tickersRef.current = new Map();
    hasSnapshotRef.current = false;
    pendingUpdatedRef.current = new Map();
    pendingRemovedRef.current = new Map();

    let rafId: number | null = null;
    let throttleTimer: ReturnType<typeof setTimeout> | null = null;
    let lastEmitAt = 0;
    let dirtyWhileHidden = false;
    let snapshotDirty = false;
    const MIN_TICKER_EMIT_MS = 120;

    const flushTickers = () => {
      rafId = null;
      if (typeof document !== 'undefined' && document.hidden) {
        dirtyWhileHidden = true;
        return;
      }
      dirtyWhileHidden = false;
      lastEmitAt = Date.now();

      if (snapshotDirty) {
        snapshotDirty = false;
        const snapshot = Array.from(tickersRef.current.values());
        startTransition(() => {
          handlersRef.current.onTickers(snapshot);
        });
        return;
      }

      if (
        handlersRef.current.onTickersDelta &&
        (pendingUpdatedRef.current.size > 0 || pendingRemovedRef.current.size > 0)
      ) {
        const delta: TickersDelta = {
          updated: Array.from(pendingUpdatedRef.current.values()),
          removed: Array.from(pendingRemovedRef.current.values()),
        };
        pendingUpdatedRef.current.clear();
        pendingRemovedRef.current.clear();
        // Apply O(delta) updates inside startTransition so user interactions (clicks, filters,
        // scrolling, navigation) always stay instant and never lag behind live ticker streams.
        startTransition(() => {
          handlersRef.current.onTickersDelta?.(delta);
        });
        return;
      }

      if (hasSnapshotRef.current) {
        const snapshot = Array.from(tickersRef.current.values());
        startTransition(() => {
          handlersRef.current.onTickers(snapshot);
        });
      }
    };

    const scheduleEmitTickers = (immediate = false) => {
      if (typeof document !== 'undefined' && document.hidden) {
        dirtyWhileHidden = true;
        return;
      }
      if (rafId !== null) return;
      const elapsed = Date.now() - lastEmitAt;
      if (!immediate && lastEmitAt > 0 && elapsed < MIN_TICKER_EMIT_MS) {
        if (throttleTimer === null) {
          throttleTimer = setTimeout(() => {
            throttleTimer = null;
            scheduleEmitTickers(true);
          }, MIN_TICKER_EMIT_MS - elapsed);
        }
        return;
      }
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(flushTickers);
      } else {
        flushTickers();
      }
    };

    const handleVisibilityChange = () => {
      if (
        typeof document !== 'undefined' &&
        !document.hidden &&
        dirtyWhileHidden &&
        (hasSnapshotRef.current || pendingUpdatedRef.current.size > 0 || pendingRemovedRef.current.size > 0)
      ) {
        scheduleEmitTickers(true);
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    const sub = connectRealtime({
      exchanges: exchangesKey ? exchangesKey.split(',') : undefined,
      marketType,
      onEvent: (event) => {
        switch (event.type) {
          case 'tickers_batch': {
            const batch = event.data as MarketTicker[];
            if (batch.length === 0 && tickersRef.current.size > 0) break;
            tickersRef.current = buildTickerMap(batch);
            hasSnapshotRef.current = true;
            snapshotDirty = true;
            pendingUpdatedRef.current.clear();
            pendingRemovedRef.current.clear();
            scheduleEmitTickers(true);
            break;
          }
          case 'tickers_delta': {
            const delta = event.data as TickersDelta;
            if (hasSnapshotRef.current) {
              applyTickersDelta(tickersRef.current, delta);
            }
            if (handlersRef.current.onTickersDelta) {
              for (const t of delta.updated) {
                const k = `${t.exchange}|${t.marketType}|${t.symbol.toUpperCase()}`;
                pendingRemovedRef.current.delete(k);
                pendingUpdatedRef.current.set(k, t);
              }
              for (const r of delta.removed) {
                const k = `${r.exchange}|${r.marketType}|${r.symbol.toUpperCase()}`;
                pendingUpdatedRef.current.delete(k);
                pendingRemovedRef.current.set(k, r);
              }
            }
            scheduleEmitTickers();
            break;
          }
          case 'walls_snapshot': {
            handlersRef.current.onWallsSnapshot?.(event.data as DetectedWall[]);
            break;
          }
          case 'wall_event': {
            const { wall, eventType } = event.data as { wall: DetectedWall; eventType: string };
            handlersRef.current.onWallEvent(wall, eventType);
            break;
          }
          case 'alert_trigger':
            handlersRef.current.onAlertTrigger(event.data as AlertTrigger);
            break;
          case 'subscription_updated':
            handlersRef.current.onSubscriptionUpdated(event.data as UserSubscription);
            break;
          default:
            break;
        }
      },
    });

    return () => {
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      if (throttleTimer !== null) {
        clearTimeout(throttleTimer);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      sub.close();
    };
  }, [enabled, exchangesKey, marketType]);
}
