import type { ExchangeId, LiquidationEvent, LiquidationSummary } from '../../types/index.js';
import { parseSymbolPair } from '../../utils/symbolParser.js';

export type LiquidationListener = (event: LiquidationEvent) => void;

const MAX_EVENTS = 1200;
const RETENTION_MS = 60 * 60 * 1000; // 1 hour

export class LiquidationFeedService {
  private static instance: LiquidationFeedService;
  private events: LiquidationEvent[] = [];
  private listeners: LiquidationListener[] = [];
  private seq = 1;

  public static getInstance(): LiquidationFeedService {
    if (!LiquidationFeedService.instance) {
      LiquidationFeedService.instance = new LiquidationFeedService();
    }
    return LiquidationFeedService.instance;
  }

  public onLiquidation(listener: LiquidationListener): void {
    this.listeners.push(listener);
  }

  public record(params: {
    symbol: string;
    exchange: ExchangeId;
    side: 'LONG' | 'SHORT';
    price: number;
    quantity: number;
    usdVolume: number;
    timestamp?: number;
  }): LiquidationEvent | null {
    if (!params.symbol || !Number.isFinite(params.usdVolume) || params.usdVolume <= 0) return null;
    const now = params.timestamp || Date.now();
    const upper = params.symbol.toUpperCase();
    const parsed = parseSymbolPair(upper);
    const ev: LiquidationEvent = {
      id: `${params.exchange}_${upper}_${now}_${this.seq++}`,
      symbol: upper,
      baseAsset: parsed.baseAsset || upper.replace(/USDT$|USDC$|USD$/, ''),
      exchange: params.exchange,
      side: params.side,
      price: params.price,
      quantity: params.quantity,
      usdVolume: Math.round(params.usdVolume * 100) / 100,
      timestamp: now,
    };

    this.events.unshift(ev);
    if (this.events.length > MAX_EVENTS) {
      this.events.length = MAX_EVENTS;
    }

    for (let i = 0; i < this.listeners.length; i++) {
      try {
        this.listeners[i](ev);
      } catch {
      }
    }
    return ev;
  }

  private pruneOld(now: number): void {
    const cutoff = now - RETENTION_MS;
    while (this.events.length > 0 && this.events[this.events.length - 1].timestamp < cutoff) {
      this.events.pop();
    }
  }

  public getFeed(opts?: {
    minUsd?: number;
    side?: 'ALL' | 'LONG' | 'SHORT';
    exchange?: string;
    search?: string;
    limit?: number;
  }): { events: LiquidationEvent[]; summary: LiquidationSummary } {
    const now = Date.now();
    this.pruneOld(now);

    const cutoff5m = now - 5 * 60_000;
    let total5mUsd = 0;
    let long5mUsd = 0;
    let short5mUsd = 0;
    let total1hUsd = 0;
    let long1hUsd = 0;
    let short1hUsd = 0;
    let count5m = 0;
    const count1h = this.events.length;

    const bySym = new Map<
      string,
      { symbol: string; baseAsset: string; totalUsd: number; longUsd: number; shortUsd: number; count: number }
    >();

    for (let i = 0; i < this.events.length; i++) {
      const e = this.events[i];
      total1hUsd += e.usdVolume;
      if (e.side === 'LONG') long1hUsd += e.usdVolume;
      else short1hUsd += e.usdVolume;

      if (e.timestamp >= cutoff5m) {
        count5m++;
        total5mUsd += e.usdVolume;
        if (e.side === 'LONG') long5mUsd += e.usdVolume;
        else short5mUsd += e.usdVolume;
      }

      let bucket = bySym.get(e.baseAsset);
      if (!bucket) {
        bucket = { symbol: e.symbol, baseAsset: e.baseAsset, totalUsd: 0, longUsd: 0, shortUsd: 0, count: 0 };
        bySym.set(e.baseAsset, bucket);
      }
      bucket.totalUsd += e.usdVolume;
      if (e.side === 'LONG') bucket.longUsd += e.usdVolume;
      else bucket.shortUsd += e.usdVolume;
      bucket.count++;
    }

    const topSymbols = Array.from(bySym.values())
      .sort((a, b) => b.totalUsd - a.totalUsd)
      .slice(0, 8)
      .map((s) => ({
        ...s,
        totalUsd: Math.round(s.totalUsd),
        longUsd: Math.round(s.longUsd),
        shortUsd: Math.round(s.shortUsd),
      }));

    const minUsd = opts?.minUsd ?? 0;
    const side = opts?.side && opts.side !== 'ALL' ? opts.side : null;
    const ex = opts?.exchange && opts.exchange !== 'ALL' ? opts.exchange.toUpperCase() : null;
    const search = opts?.search?.trim().toUpperCase() || null;
    const limit = Math.min(300, Math.max(10, opts?.limit ?? 150));

    const filtered: LiquidationEvent[] = [];
    for (let i = 0; i < this.events.length; i++) {
      const e = this.events[i];
      if (e.usdVolume < minUsd) continue;
      if (side && e.side !== side) continue;
      if (ex && e.exchange !== ex) continue;
      if (search && !e.symbol.includes(search) && !e.baseAsset.includes(search)) continue;
      filtered.push(e);
      if (filtered.length >= limit) break;
    }

    return {
      events: filtered,
      summary: {
        total5mUsd: Math.round(total5mUsd),
        long5mUsd: Math.round(long5mUsd),
        short5mUsd: Math.round(short5mUsd),
        total1hUsd: Math.round(total1hUsd),
        long1hUsd: Math.round(long1hUsd),
        short1hUsd: Math.round(short1hUsd),
        count5m,
        count1h,
        topSymbols,
      },
    };
  }
}
