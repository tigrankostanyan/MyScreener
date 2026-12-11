import { ExchangeId, MarketType, OrderBookLevel, OrderBookSnapshot } from '../../types/index.js';

export type RawBookLevel = [string | number, string | number];

export interface LocalOrderBookOptions {
  /** Maximum price distance (%) from mid-price to retain in the local book. Default 6%. */
  maxDistancePercent?: number;
  /** Maximum levels per side to emit in snapshots. Default 500. */
  maxEmitLevels?: number;
  /** Minimum interval (ms) between emitted snapshots per symbol. Default 200ms. */
  emitThrottleMs?: number;
}

interface BufferedBinanceDiff {
  U: number;
  u: number;
  pu?: number;
  bids: RawBookLevel[];
  asks: RawBookLevel[];
  eventTime: number;
}

/**
 * Maintains an in-memory local L2 order book per (exchange, marketType, symbol)
 * supporting both full snapshots and incremental diff-depth updates.
 *
 * Designed for high-throughput feeds (Binance @depth@100ms, Bybit orderbook.200,
 * OKX books, Bitget books, MEXC increase.depth) while keeping memory bounded
 * around the active price band (+/- 6% of mid-price).
 */
export class LocalOrderBook {
  public readonly exchange: ExchangeId;
  public readonly marketType: MarketType;
  public readonly symbol: string;

  private bids = new Map<number, number>();
  private asks = new Map<number, number>();

  private lastUpdateId = 0;
  private synced = false;
  private syncing = false;
  private binanceBuffer: BufferedBinanceDiff[] = [];

  private maxDistancePercent: number;
  private maxEmitLevels: number;
  private emitThrottleMs: number;
  private lastEmitAt = 0;
  private lastEventTime = 0;
  private pruneCounter = 0;

  constructor(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    options: LocalOrderBookOptions = {}
  ) {
    this.exchange = exchange;
    this.marketType = marketType;
    this.symbol = symbol.toUpperCase();
    this.maxDistancePercent = options.maxDistancePercent ?? 6.0;
    this.maxEmitLevels = options.maxEmitLevels ?? 500;
    this.emitThrottleMs = options.emitThrottleMs ?? 200;
  }

  public isSynced(): boolean {
    return this.synced;
  }

  public isSyncing(): boolean {
    return this.syncing;
  }

  public setSyncing(val: boolean): void {
    this.syncing = val;
  }

  public getLastUpdateId(): number {
    return this.lastUpdateId;
  }

  public getDepthCounts(): { bids: number; asks: number } {
    return { bids: this.bids.size, asks: this.asks.size };
  }

  /**
   * Reset book state (e.g. on WS reconnect or sequence gap).
   */
  public reset(): void {
    this.bids.clear();
    this.asks.clear();
    this.lastUpdateId = 0;
    this.synced = false;
    this.syncing = false;
    this.binanceBuffer = [];
  }

  /**
   * Apply a full snapshot (replaces existing bids & asks).
   * Used by REST snapshots (Binance/MEXC) and WS initial snapshots (Bybit/OKX/Bitget).
   */
  public applySnapshot(
    rawBids: RawBookLevel[],
    rawAsks: RawBookLevel[],
    lastUpdateId = 0,
    timestamp = Date.now()
  ): void {
    this.bids.clear();
    this.asks.clear();

    for (let i = 0; i < rawBids.length; i++) {
      const price = typeof rawBids[i][0] === 'number' ? (rawBids[i][0] as number) : parseFloat(rawBids[i][0] as string);
      const qty = typeof rawBids[i][1] === 'number' ? (rawBids[i][1] as number) : parseFloat(rawBids[i][1] as string);
      if (price > 0 && qty > 0) {
        this.bids.set(price, qty);
      }
    }

    for (let i = 0; i < rawAsks.length; i++) {
      const price = typeof rawAsks[i][0] === 'number' ? (rawAsks[i][0] as number) : parseFloat(rawAsks[i][0] as string);
      const qty = typeof rawAsks[i][1] === 'number' ? (rawAsks[i][1] as number) : parseFloat(rawAsks[i][1] as string);
      if (price > 0 && qty > 0) {
        this.asks.set(price, qty);
      }
    }

    this.lastUpdateId = lastUpdateId;
    this.lastEventTime = timestamp;
    this.synced = true;
    this.syncing = false;
    this.pruneOutOfRange();
  }

  /**
   * Apply generic incremental delta updates (qty === 0 deletes the price level).
   * Used by Bybit, OKX, Bitget, MEXC, AsterDEX.
   */
  public applyDelta(
    rawBids: RawBookLevel[],
    rawAsks: RawBookLevel[],
    updateId?: number,
    timestamp = Date.now()
  ): boolean {
    if (!this.synced) return false;

    this.applySideUpdates(this.bids, rawBids);
    this.applySideUpdates(this.asks, rawAsks);

    if (updateId !== undefined && updateId > 0) {
      this.lastUpdateId = updateId;
    }
    this.lastEventTime = timestamp;

    this.pruneCounter++;
    if (this.pruneCounter >= 50) {
      this.pruneCounter = 0;
      this.pruneOutOfRange();
    }

    return true;
  }

  /**
   * Binance-specific diff-depth ingestion with official sequence synchronization:
   * - Buffers diffs while waiting for REST snapshot.
   * - Validates continuity (Spot: U <= lastUpdateId + 1 <= u; Futures: pu === lastUpdateId).
   * - Returns 'OK' if applied, 'BUFFERED' if awaiting snapshot, or 'RESYNC_NEEDED' on sequence gap.
   */
  public applyBinanceDiff(
    U: number,
    u: number,
    pu: number | undefined,
    rawBids: RawBookLevel[],
    rawAsks: RawBookLevel[],
    eventTime = Date.now()
  ): 'OK' | 'BUFFERED' | 'RESYNC_NEEDED' {
    if (!this.synced) {
      // Cap buffer to prevent unbounded growth during prolonged REST outages
      if (this.binanceBuffer.length < 500) {
        this.binanceBuffer.push({ U, u, pu, bids: rawBids, asks: rawAsks, eventTime });
      }
      return 'BUFFERED';
    }

    // Drop stale events that predate our snapshot
    if (u <= this.lastUpdateId) {
      return 'OK';
    }

    // Check sequence continuity
    if (this.marketType === 'FUTURES' && pu !== undefined) {
      // Futures: pu must match previous u (or on first event after snapshot: U <= lastUpdateId && u >= lastUpdateId)
      if (pu !== this.lastUpdateId && !(U <= this.lastUpdateId && u >= this.lastUpdateId)) {
        this.synced = false;
        this.binanceBuffer = [{ U, u, pu, bids: rawBids, asks: rawAsks, eventTime }];
        return 'RESYNC_NEEDED';
      }
    } else {
      // Spot: U must be <= lastUpdateId + 1
      if (U > this.lastUpdateId + 1) {
        this.synced = false;
        this.binanceBuffer = [{ U, u, pu, bids: rawBids, asks: rawAsks, eventTime }];
        return 'RESYNC_NEEDED';
      }
    }

    this.applySideUpdates(this.bids, rawBids);
    this.applySideUpdates(this.asks, rawAsks);
    this.lastUpdateId = u;
    this.lastEventTime = eventTime;

    this.pruneCounter++;
    if (this.pruneCounter >= 50) {
      this.pruneCounter = 0;
      this.pruneOutOfRange();
    }

    return 'OK';
  }

  /**
   * Apply a Binance REST snapshot and replay any buffered WS diff events.
   * Returns true if snapshot + buffer aligned cleanly, false if another snapshot is needed.
   */
  public applyBinanceRestSnapshot(
    rawBids: RawBookLevel[],
    rawAsks: RawBookLevel[],
    snapshotLastUpdateId: number,
    timestamp = Date.now()
  ): boolean {
    this.applySnapshot(rawBids, rawAsks, snapshotLastUpdateId, timestamp);

    const buffered = this.binanceBuffer;
    this.binanceBuffer = [];

    if (buffered.length === 0) {
      return true;
    }

    let firstValidApplied = false;
    for (const evt of buffered) {
      if (evt.u <= this.lastUpdateId) continue;

      if (!firstValidApplied) {
        // First event after snapshot must bridge lastUpdateId
        const bridges =
          this.marketType === 'FUTURES'
            ? evt.U <= this.lastUpdateId && evt.u >= this.lastUpdateId
            : evt.U <= this.lastUpdateId + 1 && evt.u >= this.lastUpdateId + 1;

        if (!bridges && evt.U > this.lastUpdateId + 1) {
          // Snapshot is too old relative to buffered diffs — need a fresher snapshot
          this.synced = false;
          return false;
        }
        firstValidApplied = true;
      }

      this.applySideUpdates(this.bids, evt.bids);
      this.applySideUpdates(this.asks, evt.asks);
      this.lastUpdateId = evt.u;
      this.lastEventTime = evt.eventTime;
    }

    this.pruneOutOfRange();
    return true;
  }

  /**
   * Build a sorted OrderBookSnapshot if the emit throttle window has elapsed (or force=true).
   */
  public buildSnapshot(force = false): OrderBookSnapshot | null {
    if (!this.synced || (this.bids.size === 0 && this.asks.size === 0)) {
      return null;
    }

    const now = Date.now();
    if (!force && now - this.lastEmitAt < this.emitThrottleMs) {
      return null;
    }
    this.lastEmitAt = now;

    const bids: OrderBookLevel[] = [];
    for (const [price, amount] of this.bids.entries()) {
      if (amount > 0 && price > 0) {
        bids.push({ price, amount, usdVolume: price * amount });
      }
    }
    bids.sort((a, b) => b.price - a.price);
    if (bids.length > this.maxEmitLevels) {
      bids.length = this.maxEmitLevels;
    }

    const asks: OrderBookLevel[] = [];
    for (const [price, amount] of this.asks.entries()) {
      if (amount > 0 && price > 0) {
        asks.push({ price, amount, usdVolume: price * amount });
      }
    }
    asks.sort((a, b) => a.price - b.price);
    if (asks.length > this.maxEmitLevels) {
      asks.length = this.maxEmitLevels;
    }

    // Guard against crossed book artifacts from transient race conditions
    if (bids.length > 0 && asks.length > 0 && bids[0].price >= asks[0].price) {
      // Remove crossed levels on the thinner side or trim crossed best levels
      const mid = (bids[0].price + asks[0].price) / 2;
      while (bids.length > 0 && asks.length > 0 && bids[0].price >= asks[0].price) {
        if (Math.abs(bids[0].price - mid) >= Math.abs(asks[0].price - mid)) {
          this.bids.delete(bids[0].price);
          bids.shift();
        } else {
          this.asks.delete(asks[0].price);
          asks.shift();
        }
      }
    }

    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? Math.max(0, bestAsk - bestBid) : 0;
    const spreadPercent = bestBid > 0 ? +((spread / bestBid) * 100).toFixed(4) : 0;

    return {
      symbol: this.symbol,
      exchange: this.exchange,
      marketType: this.marketType,
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: this.lastEventTime || now,
      lastUpdateId: this.lastUpdateId || undefined,
    };
  }

  private applySideUpdates(sideMap: Map<number, number>, updates: RawBookLevel[]): void {
    for (let i = 0; i < updates.length; i++) {
      const price = typeof updates[i][0] === 'number' ? (updates[i][0] as number) : parseFloat(updates[i][0] as string);
      const qty = typeof updates[i][1] === 'number' ? (updates[i][1] as number) : parseFloat(updates[i][1] as string);
      if (!Number.isFinite(price) || price <= 0) continue;
      if (!Number.isFinite(qty) || qty <= 0) {
        sideMap.delete(price);
      } else {
        sideMap.set(price, qty);
      }
    }
  }

  /**
   * Prune levels outside +/- maxDistancePercent of mid-price so local books stay compact
   * while always covering far beyond WallEngine's 2.5% scan window.
   */
  private pruneOutOfRange(): void {
    if (this.bids.size === 0 || this.asks.size === 0) return;

    let bestBid = 0;
    for (const p of this.bids.keys()) {
      if (p > bestBid) bestBid = p;
    }
    let bestAsk = Infinity;
    for (const p of this.asks.keys()) {
      if (p < bestAsk) bestAsk = p;
    }

    if (bestBid <= 0 || !Number.isFinite(bestAsk)) return;
    const mid = (bestBid + bestAsk) / 2;
    const minBid = mid * (1 - this.maxDistancePercent / 100);
    const maxAsk = mid * (1 + this.maxDistancePercent / 100);

    for (const p of this.bids.keys()) {
      if (p < minBid) this.bids.delete(p);
    }
    for (const p of this.asks.keys()) {
      if (p > maxAsk) this.asks.delete(p);
    }
  }
}

/**
 * Convenience registry managing LocalOrderBook instances keyed by `MARKETTYPE:SYMBOL`.
 */
export class OrderBookManager {
  private books = new Map<string, LocalOrderBook>();
  private exchange: ExchangeId;
  private options: LocalOrderBookOptions;

  constructor(exchange: ExchangeId, options: LocalOrderBookOptions = {}) {
    this.exchange = exchange;
    this.options = options;
  }

  public getOrCreate(marketType: MarketType, symbol: string): LocalOrderBook {
    const key = `${marketType}:${symbol.toUpperCase()}`;
    let book = this.books.get(key);
    if (!book) {
      book = new LocalOrderBook(this.exchange, marketType, symbol, this.options);
      this.books.set(key, book);
    }
    return book;
  }

  public get(marketType: MarketType, symbol: string): LocalOrderBook | undefined {
    return this.books.get(`${marketType}:${symbol.toUpperCase()}`);
  }

  public resetAll(marketType?: MarketType): void {
    for (const [key, book] of this.books.entries()) {
      if (!marketType || key.startsWith(`${marketType}:`)) {
        book.reset();
      }
    }
  }

  public delete(marketType: MarketType, symbol: string): void {
    this.books.delete(`${marketType}:${symbol.toUpperCase()}`);
  }
}
