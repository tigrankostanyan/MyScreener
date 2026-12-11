import type { MarketTicker, DetectedWall, AlertTrigger } from '@/types/index';
import type { UserSubscription } from '@/types/index';
import { apiUrl } from '@/lib/api-core';

export interface TickerIdentity {
  symbol: string;
  exchange: string;
  marketType: string;
}

export interface TickersDelta {
  updated: MarketTicker[];
  removed: TickerIdentity[];
}

export type RealtimeEvent =
  | { type: 'tickers_batch'; data: MarketTicker[] }
  | { type: 'tickers_delta'; data: TickersDelta }
  | { type: 'walls_snapshot'; data: DetectedWall[] }
  | { type: 'wall_event'; data: { wall: DetectedWall; eventType: string } }
  | { type: 'alert_trigger'; data: AlertTrigger }
  | { type: 'subscription_updated'; data: UserSubscription }
  | { type: string; data: unknown };

export interface RealtimeOptions {
  onEvent?: (event: RealtimeEvent) => void;
  onStatusChange?: (status: 'connecting' | 'open' | 'closed') => void;
  autoReconnect?: boolean;
  reconnectIntervalMs?: number;
  exchanges?: string[];
  marketType?: 'SPOT' | 'FUTURES';
}

export interface RealtimeSubscription {
  close: () => void;
  getStatus: () => 'connecting' | 'open' | 'closed';
}

export function tickerKey(t: { exchange: string; marketType: string; symbol: string }): string {
  return `${t.exchange}|${t.marketType}|${t.symbol.toUpperCase()}`;
}

export function buildTickerMap(tickers: MarketTicker[]): Map<string, MarketTicker> {
  const map = new Map<string, MarketTicker>();
  for (const t of tickers) map.set(tickerKey(t), t);
  return map;
}

export function applyTickersDelta(map: Map<string, MarketTicker>, delta: TickersDelta): Map<string, MarketTicker> {
  for (const t of delta.updated) map.set(tickerKey(t), t);
  for (const r of delta.removed) map.delete(tickerKey(r));
  return map;
}

export function connectRealtime(options: RealtimeOptions = {}): RealtimeSubscription {
  let source: EventSource | null = null;
  let status: 'connecting' | 'open' | 'closed' = 'connecting';
  let closedByUser = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const {
    onEvent,
    onStatusChange,
    autoReconnect = true,
    reconnectIntervalMs = 3000,
    exchanges,
    marketType,
  } = options;

  const setStatus = (next: 'connecting' | 'open' | 'closed') => {
    status = next;
    onStatusChange?.(next);
  };

  const connect = () => {
    if (closedByUser) return;
    setStatus('connecting');

    const exchangesParam =
      exchanges && exchanges.length > 0
        ? `&exchanges=${encodeURIComponent(Array.from(new Set(exchanges)).sort().join(','))}`
        : '';
    const marketTypeParam = marketType ? `&marketType=${encodeURIComponent(marketType)}` : '';
    const url = apiUrl(`/api/realtime/stream?delta=1&skipSnapshot=1${exchangesParam}${marketTypeParam}`);

    try {
      source = new EventSource(url, { withCredentials: true });
    } catch {
      if (autoReconnect) scheduleReconnect();
      return;
    }

    source.onopen = () => {
      setStatus('open');
    };

    source.addEventListener('tickers_batch', (event) => {
      try {
        onEvent?.({ type: 'tickers_batch', data: JSON.parse((event as MessageEvent).data) as MarketTicker[] });
      } catch {
      }
    });

    source.addEventListener('tickers_delta', (event) => {
      try {
        onEvent?.({ type: 'tickers_delta', data: JSON.parse((event as MessageEvent).data) as TickersDelta });
      } catch {
      }
    });

    source.addEventListener('walls_snapshot', (event) => {
      try {
        onEvent?.({ type: 'walls_snapshot', data: JSON.parse((event as MessageEvent).data) as DetectedWall[] });
      } catch {
      }
    });

    source.addEventListener('wall_event', (event) => {
      try {
        onEvent?.({ type: 'wall_event', data: JSON.parse((event as MessageEvent).data) as { wall: DetectedWall; eventType: string } });
      } catch {
      }
    });

    source.addEventListener('alert_trigger', (event) => {
      try {
        onEvent?.({ type: 'alert_trigger', data: JSON.parse((event as MessageEvent).data) as AlertTrigger });
      } catch {
      }
    });

    source.addEventListener('subscription_updated', (event) => {
      try {
        onEvent?.({ type: 'subscription_updated', data: JSON.parse((event as MessageEvent).data) as UserSubscription });
      } catch {
      }
    });

    source.onerror = () => {
      source?.close();
      source = null;
      setStatus('closed');
      if (autoReconnect) scheduleReconnect();
    };
  };

  const scheduleReconnect = () => {
    if (closedByUser || reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, reconnectIntervalMs);
  };

  connect();

  return {
    close: () => {
      closedByUser = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      source?.close();
      source = null;
      setStatus('closed');
    },
    getStatus: () => status,
  };
}
