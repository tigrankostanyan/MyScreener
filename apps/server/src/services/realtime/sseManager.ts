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
  marketType?: MarketType;
  supportsDelta: boolean;
  needsFullSnapshot: boolean;
}

function buildTickerKey(exchange: ExchangeId, marketType: MarketType, symbol: string): string {
  return `${exchange}|${marketType}|${symbol.toUpperCase()}`;
}

function buildTickerFingerprint(t: MarketTicker): string {
  const c = t.changesByTimeframe;
  const volBucket = t.volumeUsd > 0 ? Math.round(t.volumeUsd / Math.max(5000, t.volumeUsd * 0.02)) : 0;
  const pct = Math.round((t.percentageChange || 0) * 100);
  const ch5s = c?.['5s'] !== undefined ? Math.round(c['5s'] * 100) : '';
  const ch30s = c?.['30s'] !== undefined ? Math.round(c['30s'] * 100) : '';
  const ch1m = c?.['1m'] !== undefined ? Math.round(c['1m'] * 100) : '';
  const ch5m = c?.['5m'] !== undefined ? Math.round(c['5m'] * 100) : '';
  const ch15m = c?.['15m'] !== undefined ? Math.round(c['15m'] * 100) : '';
  const ch1h = c?.['1h'] !== undefined ? Math.round(c['1h'] * 100) : '';
  const fr = t.fundingRate !== undefined ? Math.round(t.fundingRate * 100000) : '';
  // Fields used by screener filters must be part of the fingerprint, otherwise delta updates skip them.
  const ch15s = c?.['15s'] !== undefined ? Math.round(c['15s'] * 100) : '';
  const ch30m = c?.['30m'] !== undefined ? Math.round(c['30m'] * 100) : '';
  const ch4h = c?.['4h'] !== undefined ? Math.round(c['4h'] * 100) : '';
  const v = t.volumesByTimeframe;
  const vol5m = v?.['5m'] !== undefined ? Math.round(v['5m'] / 1000) : '';
  const vol1h = v?.['1h'] !== undefined ? Math.round(v['1h'] / 1000) : '';
  const oi = t.oiChangesByTimeframe;
  const oi1h = oi?.['1h'] !== undefined ? Math.round(oi['1h'] * 100) : '';
  const spread = t.spreadPercent !== undefined ? Math.round(t.spreadPercent * 1000) : '';
  const natr = t.natr !== undefined ? Math.round(t.natr * 100) : '';
  const btcCorr = t.btcCorrelation !== undefined ? Math.round(t.btcCorrelation * 100) : '';
  const liq5m = t.liquidationVol5mUsd ? Math.round(t.liquidationVol5mUsd / 1000) : '';
  const whale = t.whaleActivity ? `${t.whaleActivity.dominantSide}:${Math.round(t.whaleActivity.maxTradeUsd / 1000)}` : '';
  return `${t.lastPrice}|${pct}|${volBucket}|${fr}|${ch5s}|${ch15s}|${ch30s}|${ch1m}|${ch5m}|${ch15m}|${ch30m}|${ch1h}|${ch4h}|${vol5m}|${vol1h}|${oi1h}|${spread}|${natr}|${btcCorr}|${liq5m}|${whale}|${t.dataFreshness ?? ''}`;
}

const MAX_SSE_BUFFER_BYTES = 16 * 1024 * 1024;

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
    supportsDelta = false,
    skipSnapshot = false,
    marketType?: MarketType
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
      marketType,
      supportsDelta,
      needsFullSnapshot: supportsDelta && !skipSnapshot,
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

        if (client.res.writableLength > MAX_SSE_BUFFER_BYTES) {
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

  public hasClientsNeedingFullSnapshot(): boolean {
    for (const client of this.clients.values()) {
      if (!client.supportsDelta || client.needsFullSnapshot) return true;
    }
    return false;
  }

  /**
   * Fast O(dirty) delta broadcast — only inspects tickers that changed since the last flush.
   * Avoids scanning and cloning all 29k+ tickers on every 100ms tick.
   */
  public broadcastDirtyTickers(dirtyTickers: MarketTicker[]): void {
    if (this.clients.size === 0 || dirtyTickers.length === 0) return;

    const groupedDirty = new Map<string, MarketTicker[]>();
    for (let i = 0; i < dirtyTickers.length; i++) {
      const t = dirtyTickers[i];
      let bucket = groupedDirty.get(t.exchange);
      if (!bucket) {
        bucket = [];
        groupedDirty.set(t.exchange, bucket);
      }
      bucket.push(t);
    }

    const deltaCache = new Map<string, string | null>();
    const toRemove: string[] = [];

    for (const [id, client] of this.clients.entries()) {
      if (!client.supportsDelta || client.needsFullSnapshot) continue;
      try {
        const exKey = client.allowedExchanges ? [...client.allowedExchanges].sort().join(',') : '__ALL__';
        const groupKey = client.marketType ? `${exKey}|${client.marketType}` : exKey;
        if (!deltaCache.has(groupKey)) {
          let candidates = client.allowedExchanges
            ? client.allowedExchanges.flatMap((ex) => groupedDirty.get(ex) ?? [])
            : dirtyTickers;
          if (client.marketType) {
            const mt = client.marketType;
            candidates = candidates.filter((t) => t.marketType === mt);
          }
          if (candidates.length === 0) {
            deltaCache.set(groupKey, null);
          } else {
            let prev = this.lastSnapshots.get(groupKey);
            if (!prev) {
              prev = new Map<string, string>();
              this.lastSnapshots.set(groupKey, prev);
            }
            const updated: MarketTicker[] = [];
            for (let i = 0; i < candidates.length; i++) {
              const t = candidates[i];
              const key = buildTickerKey(t.exchange, t.marketType, t.symbol);
              const fp = buildTickerFingerprint(t);
              if (prev.get(key) !== fp) {
                prev.set(key, fp);
                updated.push(t);
              }
            }
            deltaCache.set(
              groupKey,
              updated.length > 0 ? `event: tickers_delta\ndata: ${JSON.stringify({ updated, removed: [] })}\n\n` : null,
            );
          }
        }

        const payload = deltaCache.get(groupKey) ?? null;
        if (payload) {
          this.writeOrDrop(client, payload, toRemove);
        } else {
          client.lastActiveAt = Date.now();
        }
      } catch {
        toRemove.push(id);
      }
    }

    for (const id of toRemove) {
      this.removeClient(id);
    }
  }

  /**
   * Scoped walls_snapshot broadcast: filters walls per client's exchange & marketType scope
   * so clients on BINANCE:FUTURES receive ~30-60 walls instead of 1,200+ (~1MB uncompressed).
   */
  public broadcastWallsSnapshot(allWalls: Array<{ exchange: string; marketType: string }>): void {
    if (this.clients.size === 0) return;
    const payloadCache = new Map<string, string>();
    const toRemove: string[] = [];

    for (const [id, client] of this.clients.entries()) {
      try {
        const exKey = client.allowedExchanges ? [...client.allowedExchanges].sort().join(',') : '__ALL__';
        const groupKey = client.marketType ? `${exKey}|${client.marketType}` : exKey;
        let payload = payloadCache.get(groupKey);
        if (!payload) {
          let filtered = allWalls;
          if (client.allowedExchanges) {
            const exSet = new Set(client.allowedExchanges);
            filtered = filtered.filter((w) => exSet.has(w.exchange));
          }
          if (client.marketType) {
            const mt = client.marketType;
            filtered = filtered.filter((w) => w.marketType === mt);
          }
          payload = `event: walls_snapshot\ndata: ${JSON.stringify(filtered)}\n\n`;
          payloadCache.set(groupKey, payload);
        }
        this.writeOrDrop(client, payload, toRemove);
      } catch {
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
          const data = client.allowedExchanges ? client.allowedExchanges.flatMap((ex) => grouped.get(ex) ?? []) : allTickers;
          if (data.length === 0) continue;
          let full = fullCache.get(groupKey);
          if (!full) {
            full = `event: tickers_batch\ndata: ${JSON.stringify(data)}\n\n`;
            fullCache.set(groupKey, full);
          }
          payload = full;
          client.needsFullSnapshot = false;
          if (!this.lastSnapshots.has(groupKey)) {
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
      map.set(buildTickerKey(t.exchange, t.marketType, t.symbol), buildTickerFingerprint(t));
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

    if (client.res.writableLength > MAX_SSE_BUFFER_BYTES) {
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
