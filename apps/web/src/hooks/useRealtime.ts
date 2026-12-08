'use client';

import { startTransition, useEffect, useRef } from 'react';

import type { MarketTicker, DetectedWall, AlertTrigger } from '@/types/index';
import type { UserSubscription } from '@/types/index';
import { connectRealtime, buildTickerMap, applyTickersDelta, type TickersDelta } from '@/lib/realtime/sse';

export interface RealtimeHandlers {
  onTickers: (tickers: MarketTicker[]) => void;
  onWallsSnapshot?: (walls: DetectedWall[]) => void;
  onWallEvent: (wall: DetectedWall, eventType: string) => void;
  onAlertTrigger: (trigger: AlertTrigger) => void;
  onSubscriptionUpdated: (sub: UserSubscription) => void;
}

export function useRealtime(enabled: boolean, handlers: RealtimeHandlers): void {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const tickersRef = useRef<Map<string, MarketTicker>>(new Map());
  const hasSnapshotRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    tickersRef.current = new Map();
    hasSnapshotRef.current = false;

    let rafId: number | null = null;
    let throttleTimer: ReturnType<typeof setTimeout> | null = null;
    let lastEmitAt = 0;
    let dirtyWhileHidden = false;
    const MIN_TICKER_EMIT_MS = 250;

    const flushTickers = () => {
      rafId = null;
      if (typeof document !== 'undefined' && document.hidden) {
        dirtyWhileHidden = true;
        return;
      }
      dirtyWhileHidden = false;
      lastEmitAt = Date.now();
      const snapshot = Array.from(tickersRef.current.values());
      startTransition(() => {
        handlersRef.current.onTickers(snapshot);
      });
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
      if (typeof document !== 'undefined' && !document.hidden && dirtyWhileHidden && hasSnapshotRef.current) {
        scheduleEmitTickers(true);
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    const sub = connectRealtime({
      onEvent: (event) => {
        switch (event.type) {
          case 'tickers_batch': {
            tickersRef.current = buildTickerMap(event.data as MarketTicker[]);
            hasSnapshotRef.current = true;
            scheduleEmitTickers(true);
            break;
          }
          case 'tickers_delta': {
            if (!hasSnapshotRef.current) break;
            applyTickersDelta(tickersRef.current, event.data as TickersDelta);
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
  }, [enabled]);
}
