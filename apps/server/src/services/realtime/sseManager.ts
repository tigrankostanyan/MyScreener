import { Response } from 'express';
import { UserProfile, MarketTicker, MarketType, ExchangeId } from '../../types/index.js';
import { MetricsService } from '../observability/MetricsService.js';

export interface TickerIdentity {
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
}

interface SSEClient {
  id: string;
  userId: string;
  res: Response;
  connectedAt: number;
  lastActiveAt: number;
  allowedExchanges?: string[];
  supportsDelta: boolean;
  needsFullSnapshot: boolean;
}

function buildTickerKey(exchange: ExchangeId, marketType: MarketType, symbol: string): string {
  return `${exchange}|${marketType}|${symbol.toUpperCase()}`;
}

export class SSEManager {
  private static instance: SSEManager;
  private clients: Map<string, SSEClient> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private maxConnectionsPerUser = 5;
  private maxTotalConnections = 500;
  private lastSnapshots = new Map<string, Map<string, string>>();
  private metrics = MetricsService.getInstance();

  private constructor() {
    this.startHeartbeat();
  }

  public static getInstance(): SSEManager {
    if (!SSEManager.instance) {
      SSEManager.instance = new SSEManager();
    }
    return SSEManager.instance;
  }

  public addClient(
    clientId: string,
    user: UserProfile,
    res: Response,
    allowedExchanges?: string[],
    supportsDelta = false
  ): boolean {
    if (this.clients.size >= this.maxTotalConnections) {
      res.status(503).json({
        error: 'SERVICE_UNAVAILABLE',
        message: 'Max realtime streaming connections exceeded. Please try again later.'
      });
      return false;
    }

    let userConnectionCount = 0;
    for (const client of this.clients.values()) {
      if (client.userId === user.id) {
        userConnectionCount++;
      }
    }

    if (userConnectionCount >= this.maxConnectionsPerUser) {
      res.status(429).json({
        error: 'TOO_MANY_CONNECTIONS',
        message: `Max concurrent realtime streams reached (${this.maxConnectionsPerUser} max per account).`
      });
      return false;
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });

    res.write(`event: connected\ndata: ${JSON.stringify({ status: 'ok', userId: user.id, time: Date.now() })}\n\n`);

    const client: SSEClient = {
      id: clientId,
      userId: user.id,
      res,
      connectedAt: Date.now(),
      lastActiveAt: Date.now(),
      allowedExchanges,
      supportsDelta,
      needsFullSnapshot: supportsDelta,
    };

    this.clients.set(clientId, client);
    this.metrics.inc('sse_connections_opened_total');

    const cleanup = () => {
      this.removeClient(clientId);
    };

    res.on('close', cleanup);
    res.on('finish', cleanup);
    res.on('error', cleanup);

    return true;
  }

  public removeClient(clientId: string): void {
    const client = this.clients.get(clientId);
    if (client) {
      try {
        client.res.end();
      } catch {
      }
      this.clients.delete(clientId);
      if (this.clients.size === 0) {
        this.lastSnapshots.clear();
      }
    }
  }

  public sendToClient(clientId: string, event: string, data: any): void {
    const client = this.clients.get(clientId);
    if (!client) return;
    try {
      const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
      if (client.res.writableEnded || client.res.destroyed) {
        this.removeClient(clientId);
        return;
      }
      client.res.write(payload);
      client.lastActiveAt = Date.now();
      this.metrics.inc('sse_frames_sent_total');
    } catch {
      this.removeClient(clientId);
    }
  }

  public broadcastAll(event: string, data: any): void {
    if (this.clients.size === 0) return;
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    const toRemove: string[] = [];

    for (const [id, client] of this.clients.entries()) {
      try {
        if (client.res.writableEnded || client.res.destroyed) {
          toRemove.push(id);
          continue;
        }
        client.res.write(payload);
        client.lastActiveAt = Date.now();
        this.metrics.inc('sse_frames_sent_total');

        if (client.res.writableLength > 4 * 1024 * 1024) {
          this.metrics.inc('sse_clients_dropped_total');
          toRemove.push(id);
        }
      } catch (err) {
        toRemove.push(id);
      }
    }

    for (const id of toRemove) {
      this.removeClient(id);
    }
  }

  public broadcastTickers(allTickers: MarketTicker[], grouped: Map<string, MarketTicker[]>): void {
    const fullCache = new Map<string, string>();
    const deltaCache = new Map<string, string | null>();
    const toRemove: string[] = [];

    for (const [id, client] of this.clients.entries()) {
      try {
        const groupKey = client.allowedExchanges ? [...client.allowedExchanges].sort().join(',') : '__ALL__';

        if (!client.supportsDelta) {
          let payload = fullCache.get(groupKey);
          if (!payload) {
            const data = client.allowedExchanges ? client.allowedExchanges.flatMap((ex) => grouped.get(ex) ?? []) : allTickers;
            payload = `event: tickers_batch\ndata: ${JSON.stringify(data)}\n\n`;
            fullCache.set(groupKey, payload);
          }
          this.writeOrDrop(client, payload, toRemove);
          continue;
        }

        let payload: string | null = null;
        if (client.needsFullSnapshot) {
          let full = fullCache.get(groupKey);
          if (!full) {
            const data = client.allowedExchanges ? client.allowedExchanges.flatMap((ex) => grouped.get(ex) ?? []) : allTickers;
            full = `event: tickers_batch\ndata: ${JSON.stringify(data)}\n\n`;
            fullCache.set(groupKey, full);
          }
          payload = full;
          client.needsFullSnapshot = false;
          if (!this.lastSnapshots.has(groupKey)) {
            const data = client.allowedExchanges ? client.allowedExchanges.flatMap((ex) => grouped.get(ex) ?? []) : allTickers;
            this.lastSnapshots.set(groupKey, this.serializeTickerMap(data));
          }
        } else {
          if (!deltaCache.has(groupKey)) {
            deltaCache.set(groupKey, this.computeDelta(groupKey, client.allowedExchanges, allTickers, grouped));
          }
          payload = deltaCache.get(groupKey) ?? null;
        }

        if (payload) {
          this.writeOrDrop(client, payload, toRemove);
        } else {
          client.lastActiveAt = Date.now();
        }
      } catch (err) {
        toRemove.push(id);
      }
    }

    for (const id of toRemove) {
      this.removeClient(id);
    }
  }

  private serializeTickerMap(tickers: MarketTicker[]): Map<string, string> {
    const map = new Map<string, string>();
    for (const t of tickers) {
      map.set(buildTickerKey(t.exchange, t.marketType, t.symbol), JSON.stringify(t));
    }
    return map;
  }

  private computeDelta(
    groupKey: string,
    allowedExchanges: string[] | undefined,
    allTickers: MarketTicker[],
    grouped: Map<string, MarketTicker[]>,
  ): string | null {
    const tickers = allowedExchanges ? allowedExchanges.flatMap((ex) => grouped.get(ex) ?? []) : allTickers;

    const prev = this.lastSnapshots.get(groupKey);
    const next = this.serializeTickerMap(tickers);
    const updated: MarketTicker[] = [];
    const removed: TickerIdentity[] = [];

    for (const t of tickers) {
      const key = buildTickerKey(t.exchange, t.marketType, t.symbol);
      if (!prev || prev.get(key) !== next.get(key)) {
        updated.push(t);
      }
    }

    if (prev) {
      for (const [key] of prev) {
        if (!next.has(key)) {
          const [exchange, marketType, symbol] = key.split('|');
          removed.push({ symbol, exchange: exchange as ExchangeId, marketType: marketType as MarketType });
        }
      }
    }

    this.lastSnapshots.set(groupKey, next);

    if (updated.length === 0 && removed.length === 0) return null;
    return `event: tickers_delta\ndata: ${JSON.stringify({ updated, removed })}\n\n`;
  }

  private writeOrDrop(client: SSEClient, payload: string, toRemove: string[]): void {
    if (client.res.writableEnded || client.res.destroyed) {
      toRemove.push(client.id);
      return;
    }
    client.res.write(payload);
    client.lastActiveAt = Date.now();
    this.metrics.inc('sse_frames_sent_total');

    if (client.res.writableLength > 4 * 1024 * 1024) {
      this.metrics.inc('sse_clients_dropped_total');
      toRemove.push(client.id);
    }
  }

  public broadcastUser(userId: string, event: string, data: any): void {
    if (this.clients.size === 0) return;
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    const toRemove: string[] = [];

    for (const [id, client] of this.clients.entries()) {
      if (client.userId === userId) {
        try {
          if (client.res.writableEnded || client.res.destroyed) {
            toRemove.push(id);
            continue;
          }
          client.res.write(payload);
          client.lastActiveAt = Date.now();
          this.metrics.inc('sse_frames_sent_total');

          if (client.res.writableLength > 4 * 1024 * 1024) {
            this.metrics.inc('sse_clients_dropped_total');
            toRemove.push(id);
          }
        } catch (err) {
          toRemove.push(id);
        }
      }
    }

    for (const id of toRemove) {
      this.removeClient(id);
    }
  }

  public getActiveClientCount(): number {
    return this.clients.size;
  }

  public getActiveUserIds(): Set<string> {
    const ids = new Set<string>();
    for (const client of this.clients.values()) {
      ids.add(client.userId);
    }
    return ids;
  }

  public getUserConnectionCount(userId: string): number {
    let count = 0;
    for (const client of this.clients.values()) {
      if (client.userId === userId) count++;
    }
    return count;
  }

  public disconnectUser(userId: string): number {
    const toRemove: string[] = [];
    for (const [id, client] of this.clients.entries()) {
      if (client.userId === userId) toRemove.push(id);
    }
    for (const id of toRemove) {
      this.removeClient(id);
    }
    return toRemove.length;
  }

  private startHeartbeat(): void {
    if (this.heartbeatInterval) return;

    this.heartbeatInterval = setInterval(() => {
      const now = Date.now();
      const toRemove: string[] = [];

      for (const [id, client] of this.clients.entries()) {
        try {
          client.res.write(': ping\n\n');
          client.lastActiveAt = now;
        } catch (e) {
          toRemove.push(id);
        }
      }

      for (const id of toRemove) {
        this.removeClient(id);
      }
    }, 15000);
  }
}
