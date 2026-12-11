'use client';

import { startTransition, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { useRealtime } from './useRealtime';
import { applyTickersDelta, buildTickerMap, tickerKey, type TickersDelta } from '@/lib/realtime/sse';
import type { AlertTrigger, DetectedWall, MarketTicker } from '@/types/index';
import type { UserSubscription } from '@/types/index';

interface UseRealtimeAlertsOptions {
  enabled: boolean;
  exchanges?: string[];
  marketType?: 'SPOT' | 'FUTURES';
  onTickers: Dispatch<SetStateAction<MarketTicker[]>>;
  setActiveWalls: Dispatch<SetStateAction<DetectedWall[]>>;
  onAlertTrigger: (trigger: AlertTrigger) => void;
  onSubscriptionUpdated: (sub: UserSubscription) => void;
}

export function useRealtimeAlerts({
  enabled,
  exchanges,
  marketType,
  onTickers,
  setActiveWalls,
  onAlertTrigger,
  onSubscriptionUpdated,
}: UseRealtimeAlertsOptions): void {
  const indexByKeyRef = useRef<Map<string, number>>(new Map());
  const indexedArrayRef = useRef<MarketTicker[] | null>(null);
  const pendingWallEventsRef = useRef<Array<{ wall: DetectedWall; eventType: string }>>([]);
  const wallFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (wallFlushTimerRef.current) clearTimeout(wallFlushTimerRef.current);
    };
  }, []);

  useRealtime(enabled, {
    onTickers,
    onTickersDelta: (delta: TickersDelta) => {
      if (delta.updated.length === 0 && delta.removed.length === 0) return;
      onTickers((prev) => {
        if (prev.length === 0 && delta.updated.length === 0) return prev;

        // Fast O(delta) path when no removals occurred and our persistent index matches `prev`.
        if (delta.removed.length === 0) {
          let indexMap = indexByKeyRef.current;
          if (indexedArrayRef.current !== prev || indexMap.size !== prev.length) {
            indexMap = new Map<string, number>();
            for (let i = 0; i < prev.length; i++) {
              indexMap.set(tickerKey(prev[i]), i);
            }
            indexByKeyRef.current = indexMap;
          }

          const next = prev.slice();
          for (let i = 0; i < delta.updated.length; i++) {
            const t = delta.updated[i];
            const k = tickerKey(t);
            const idx = indexMap.get(k);
            if (idx !== undefined) {
              next[idx] = t;
            } else {
              indexMap.set(k, next.length);
              next.push(t);
            }
          }
          indexedArrayRef.current = next;
          return next;
        }

        // Fallback when tickers were removed.
        const map = buildTickerMap(prev);
        applyTickersDelta(map, delta);
        const next = Array.from(map.values());
        const rebuilt = new Map<string, number>();
        for (let i = 0; i < next.length; i++) {
          rebuilt.set(tickerKey(next[i]), i);
        }
        indexByKeyRef.current = rebuilt;
        indexedArrayRef.current = next;
        return next;
      });
    },
    onWallsSnapshot: (walls) => {
      pendingWallEventsRef.current = [];
      startTransition(() => {
        setActiveWalls(walls);
      });
    },
    onWallEvent: (wall, eventType) => {
      // Batch rapid wall_event bursts (20-50/sec) into a single low-priority transition every 400ms
      // so urgent wall updates never starve live ticker delta rendering.
      pendingWallEventsRef.current.push({ wall, eventType });
      if (wallFlushTimerRef.current === null) {
        wallFlushTimerRef.current = setTimeout(() => {
          wallFlushTimerRef.current = null;
          const batch = pendingWallEventsRef.current;
          if (batch.length === 0) return;
          pendingWallEventsRef.current = [];
          startTransition(() => {
            setActiveWalls((prev) => {
              let next = prev;
              for (let i = 0; i < batch.length; i++) {
                const { wall: w, eventType: ev } = batch[i];
                if (ev === 'CONFIRMED' || ev === 'FORMING') {
                  const idx = next.findIndex((x) => x.id === w.id);
                  if (idx >= 0) {
                    if (next === prev) next = prev.slice();
                    next[idx] = w;
                  } else {
                    next = [w, ...next];
                  }
                } else if (ev === 'REMOVED' || ev === 'FILLED') {
                  next = next.filter((x) => x.id !== w.id);
                }
              }
              return next;
            });
          });
        }, 400);
      }
    },
    onAlertTrigger,
    onSubscriptionUpdated,
  }, exchanges, marketType);
}
