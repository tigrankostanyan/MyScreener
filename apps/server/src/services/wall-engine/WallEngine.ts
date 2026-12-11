import { 
  DetectedWall, 
  ExchangeId, 
  MarketTicker, 
  MarketType, 
  OrderBookLevel, 
  OrderBookSnapshot, 
  Trade, 
  WallSide, 
  WallState 
} from '../../types/index.js';
import { wallRepo } from '../../repositories/index.js';
import { isDbReady } from '../../utils/db.js';
import { MarketStateService } from '../market-data/MarketStateService.js';
import { SpoofingDetector } from './SpoofingDetector.js';

export interface WallEngineConfig {
  minVolumeUsd: number;               // default $500,000 (used directly when dynamicThreshold=false)
  minDurationSeconds: number;         // default 15s (filters out fleeting MM quotes)
  maxDistancePercent: number;         // default 2.5%
  crossExchangeAggregation: boolean;  // MANDATORY default: FALSE
  orderBookDepthLimit: number;        // default 50
  priceClusterPercent?: number;       // default 0.05% (clusters tight-tick levels like Binance $0.01)
  dynamicThreshold?: boolean;         // default true (scales wall threshold by 24h volume: $75k–$1.5M)
}

export type WallEventListener = (wall: DetectedWall, event: 'FORMING' | 'CONFIRMED' | 'REMOVED' | 'FILLED') => void;

export class WallEngine {
  private static instance: WallEngine;
  private config: WallEngineConfig;
  private marketState: MarketStateService;
  private spoofingDetector: SpoofingDetector;

  private activeWalls = new Map<string, DetectedWall>();
  private listeners: WallEventListener[] = [];
  private scanInterval: NodeJS.Timeout | null = null;

  private lastOrderBookScanAt = new Map<string, number>();
  private readonly OB_SCAN_THROTTLE_MS = 500;
  private isScanning = false;

  private constructor() {
    this.marketState = MarketStateService.getInstance();
    this.spoofingDetector = SpoofingDetector.getInstance();

    this.config = {
      minVolumeUsd: 250000,
      minDurationSeconds: 5,
      maxDistancePercent: 2.5,
      crossExchangeAggregation: false,
      orderBookDepthLimit: 50,
      priceClusterPercent: 0.05,
      dynamicThreshold: true
    };
  }

  public static getInstance(): WallEngine {
    if (!WallEngine.instance) {
      WallEngine.instance = new WallEngine();
      WallEngine.instance.initialize().catch(err => {
        console.error('[WallEngine] Config initialization error:', err.message);
      });
    }
    return WallEngine.instance;
  }

  private async initialize(): Promise<void> {
    this.config = {
      minVolumeUsd: 250000,
      minDurationSeconds: 5,
      maxDistancePercent: 2.5,
      crossExchangeAggregation: false, // Mandatory default false
      orderBookDepthLimit: 50,
      priceClusterPercent: 0.05,
      dynamicThreshold: true
    };

    this.startLifecycleScanner();
  }

  public setConfig(config: Partial<WallEngineConfig>): void {
    const next: WallEngineConfig = { ...this.config, ...config };
    if (config.minVolumeUsd !== undefined && config.dynamicThreshold === undefined) {
      next.dynamicThreshold = false;
    }
    this.config = next;
    console.log(`[WallEngine] Updated config: minVol=$${this.config.minVolumeUsd}, dynamic=${this.config.dynamicThreshold}, cluster=${this.config.priceClusterPercent}%, crossExchange=${this.config.crossExchangeAggregation}`);
  }

  private getEffectiveMinVolumeUsd(ticker: MarketTicker): number {
    if (!this.config.dynamicThreshold || !ticker.volumeUsd || ticker.volumeUsd <= 0) {
      return this.config.minVolumeUsd;
    }
    return Math.round(Math.max(50_000, Math.min(2_000_000, ticker.volumeUsd * 0.001)));
  }

  private toCanonicalSymbol(symbol: string): string {
    const upper = symbol.toUpperCase().trim();
    const pairMatch = upper.match(/^([A-Z0-9]+)[-_/](USDT|USDC|USD)$/);
    if (pairMatch) return `${pairMatch[1]}${pairMatch[2]}`;
    if (/^[A-Z0-9]{2,5}$/.test(upper) && !/(USDT|USDC|USD)$/.test(upper)) {
      return `${upper}USDT`;
    }
    return upper;
  }

  private toExchangeSymbol(exchange: ExchangeId, canonical: string): string {
    const base = canonical.replace(/USDT$|USDC$|USD$/, '');
    switch (exchange) {
      case 'OKX':
      case 'KUCOIN':
        return `${base}-USDT`;
      case 'GATE':
        return `${base}_USDT`;
      case 'HYPERLIQUID':
        return base;
      default:
        return `${base}USDT`;
    }
  }

  public getConfig(): WallEngineConfig {
    return { ...this.config };
  }

  public onWallEvent(listener: WallEventListener): void {
    this.listeners.push(listener);
  }

  public async processOrderBook(orderBook: OrderBookSnapshot): Promise<void> {
    if (this.config.minDurationSeconds > 0) {
      const scanKey = `${orderBook.exchange}:${orderBook.marketType}:${orderBook.symbol}`;
      const now = Date.now();
      const prev = this.lastOrderBookScanAt.get(scanKey) || 0;
      if (now - prev < this.OB_SCAN_THROTTLE_MS) return;
      this.lastOrderBookScanAt.set(scanKey, now);
    }

    const ticker = await this.marketState.getTicker(orderBook.exchange, orderBook.marketType, orderBook.symbol);
    if (!ticker) return;

    const referencePrice = orderBook.marketType === 'FUTURES' 
      ? (ticker.markPrice || ticker.lastPrice) 
      : ticker.lastPrice;

    if (!referencePrice || referencePrice <= 0) return;

    const effectiveMinUsd = this.getEffectiveMinVolumeUsd(ticker);

    await this.scanLevels(orderBook.symbol, orderBook.exchange, orderBook.marketType, 'BID', orderBook.bids, referencePrice, effectiveMinUsd);
    await this.scanLevels(orderBook.symbol, orderBook.exchange, orderBook.marketType, 'ASK', orderBook.asks, referencePrice, effectiveMinUsd);

    if (this.config.crossExchangeAggregation) {
      await this.scanCrossExchangeWalls(orderBook.symbol, orderBook.marketType, effectiveMinUsd);
    }
  }

  private async scanLevels(
    symbol: string,
    exchange: ExchangeId,
    marketType: MarketType,
    side: WallSide,
    levels: OrderBookLevel[],
    referencePrice: number,
    effectiveMinUsd: number
  ): Promise<void> {
    const now = Date.now();
    const seenWallKeys = new Set<string>();
    const clusterPct = this.config.priceClusterPercent ?? 0.05;
    const step = clusterPct > 0 ? referencePrice * (clusterPct / 100) : 0;

    const buckets = new Map<number, {
      totalUsd: number;
      totalAmount: number;
      representativePrice: number;
      maxLevelUsd: number;
      levels: OrderBookLevel[];
    }>();

    const limit = Math.min(levels.length, this.config.orderBookDepthLimit);
    for (let i = 0; i < limit; i++) {
      const level = levels[i];
      const distancePercent = Math.abs(level.price - referencePrice) / referencePrice * 100;
      if (distancePercent > this.config.maxDistancePercent) continue;

      const bucketKey = step > 0 ? Math.round(level.price / step) * step : level.price;
      const existingBucket = buckets.get(bucketKey);
      if (existingBucket) {
        existingBucket.totalUsd += level.usdVolume;
        existingBucket.totalAmount += level.amount;
        if (level.usdVolume > existingBucket.maxLevelUsd) {
          existingBucket.maxLevelUsd = level.usdVolume;
          existingBucket.representativePrice = level.price;
        }
        existingBucket.levels.push(level);
      } else {
        buckets.set(bucketKey, {
          totalUsd: level.usdVolume,
          totalAmount: level.amount,
          representativePrice: level.price,
          maxLevelUsd: level.usdVolume,
          levels: [level]
        });
      }
    }

    for (const [bucketKey, bucket] of buckets.entries()) {
      if (bucket.totalUsd < effectiveMinUsd) continue;

      for (const lvl of bucket.levels) {
        lvl.wallFlag = true;
      }

      const wallPrice = bucket.representativePrice;
      const distancePercent = Math.abs(wallPrice - referencePrice) / referencePrice * 100;
      const key = this.getWallKey(exchange, marketType, symbol, side, step > 0 ? bucketKey : wallPrice);
      seenWallKeys.add(key);

      const existing = this.activeWalls.get(key);
      if (existing) {
        existing.lastSeenAt = now;
        existing.durationSeconds = Math.floor((now - existing.firstSeenAt) / 1000);
        existing.remainingVolumeUsd = bucket.totalUsd;
        existing.volumeUsd = bucket.totalUsd;
        existing.volumeAmount = bucket.totalAmount;
        existing.peakVolumeUsd = Math.max(existing.peakVolumeUsd, bucket.totalUsd);
        existing.referencePrice = referencePrice;
        existing.distancePercent = +distancePercent.toFixed(2);
        existing.updatedAt = now;

        if (existing.state === 'FORMING' && existing.durationSeconds >= this.config.minDurationSeconds) {
          existing.state = 'CONFIRMED';
          this.emitWallEvent(existing, 'CONFIRMED');
          if (isDbReady()) await wallRepo.saveWall(existing).catch(() => {});
        }
      } else {
        const newWall: DetectedWall = {
          id: `wall_${exchange.toLowerCase()}_${symbol.toLowerCase()}_${side.toLowerCase()}_${wallPrice.toFixed(2)}_${now}`,
          symbol,
          exchange,
          marketType,
          side,
          price: wallPrice,
          volumeAmount: bucket.totalAmount,
          volumeUsd: bucket.totalUsd,
          referencePrice,
          distancePercent: +distancePercent.toFixed(2),
          firstSeenAt: now,
          lastSeenAt: now,
          durationSeconds: 0,
          state: this.config.minDurationSeconds === 0 ? 'CONFIRMED' : 'FORMING',
          initialVolumeUsd: bucket.totalUsd,
          peakVolumeUsd: bucket.totalUsd,
          remainingVolumeUsd: bucket.totalUsd,
          isAggregated: false,
          createdAt: now,
          updatedAt: now
        };

        this.activeWalls.set(key, newWall);
        this.emitWallEvent(newWall, 'FORMING');
        if (newWall.state === 'CONFIRMED' && isDbReady()) {
          await wallRepo.saveWall(newWall).catch(() => {});
        }
      }
    }
  }

  private async scanCrossExchangeWalls(symbol: string, marketType: MarketType, effectiveMinUsd: number): Promise<void> {
    const exchanges: ExchangeId[] = ['BINANCE', 'BYBIT', 'OKX', 'MEXC', 'GATE', 'BITGET', 'KUCOIN', 'HYPERLIQUID', 'ASTERDEX', 'KRAKEN', 'BINGX', 'LIGHTER'];
    const canonical = this.toCanonicalSymbol(symbol);

    let ticker = await this.marketState.getTicker('BINANCE', marketType, canonical);
    if (!ticker) {
      for (const ex of exchanges) {
        ticker = await this.marketState.getTicker(ex, marketType, this.toExchangeSymbol(ex, canonical))
          || await this.marketState.getTicker(ex, marketType, symbol);
        if (ticker) break;
      }
    }
    if (!ticker) return;

    const referencePrice = marketType === 'FUTURES' ? (ticker.markPrice || ticker.lastPrice) : ticker.lastPrice;
    if (!referencePrice) return;

    const allBids: { exchange: ExchangeId; level: OrderBookLevel }[] = [];
    const allAsks: { exchange: ExchangeId; level: OrderBookLevel }[] = [];

    for (const ex of exchanges) {
      const ob = await this.marketState.getOrderBook(ex, marketType, symbol)
        || await this.marketState.getOrderBook(ex, marketType, this.toExchangeSymbol(ex, canonical));
      if (ob) {
        ob.bids.forEach(b => allBids.push({ exchange: ex, level: b }));
        ob.asks.forEach(a => allAsks.push({ exchange: ex, level: a }));
      }
    }

    this.clusterAndEvaluateAggregatedLevels(canonical, marketType, 'BID', allBids, referencePrice, effectiveMinUsd);
    this.clusterAndEvaluateAggregatedLevels(canonical, marketType, 'ASK', allAsks, referencePrice, effectiveMinUsd);
  }

  private clusterAndEvaluateAggregatedLevels(
    symbol: string,
    marketType: MarketType,
    side: WallSide,
    items: { exchange: ExchangeId; level: OrderBookLevel }[],
    referencePrice: number,
    effectiveMinUsd: number
  ): void {
    const now = Date.now();
    const clusterMap = new Map<number, { totalUsd: number; totalAmount: number; exchanges: Set<ExchangeId>; representativePrice: number }>();

    for (const item of items) {
      const distance = Math.abs(item.level.price - referencePrice) / referencePrice * 100;
      if (distance > this.config.maxDistancePercent) continue;

      const clusterKey = Math.round(item.level.price / (referencePrice * 0.0005)) * (referencePrice * 0.0005);
      const existing = clusterMap.get(clusterKey) || {
        totalUsd: 0,
        totalAmount: 0,
        exchanges: new Set<ExchangeId>(),
        representativePrice: item.level.price
      };

      existing.totalUsd += item.level.usdVolume;
      existing.totalAmount += item.level.amount;
      existing.exchanges.add(item.exchange);
      clusterMap.set(clusterKey, existing);
    }

    for (const cluster of clusterMap.values()) {
      if (cluster.totalUsd >= effectiveMinUsd && cluster.exchanges.size > 1) {
        const key = `AGGREGATED:${marketType}:${symbol}:${side}:${cluster.representativePrice.toFixed(2)}`;
        const dist = Math.abs(cluster.representativePrice - referencePrice) / referencePrice * 100;
        const existing = this.activeWalls.get(key);

        if (existing) {
          existing.lastSeenAt = now;
          existing.durationSeconds = Math.floor((now - existing.firstSeenAt) / 1000);
          existing.remainingVolumeUsd = cluster.totalUsd;
          existing.peakVolumeUsd = Math.max(existing.peakVolumeUsd, cluster.totalUsd);
          if (existing.state === 'FORMING' && existing.durationSeconds >= this.config.minDurationSeconds) {
            existing.state = 'CONFIRMED';
            this.emitWallEvent(existing, 'CONFIRMED');
          }
        } else {
          const newAggWall: DetectedWall = {
            id: `wall_agg_${symbol.toLowerCase()}_${side.toLowerCase()}_${cluster.representativePrice.toFixed(2)}_${now}`,
            symbol,
            exchange: 'BINANCE', // Primary anchor
            marketType,
            side,
            price: cluster.representativePrice,
            volumeAmount: cluster.totalAmount,
            volumeUsd: cluster.totalUsd,
            referencePrice,
            distancePercent: +dist.toFixed(2),
            firstSeenAt: now,
            lastSeenAt: now,
            durationSeconds: 0,
            state: this.config.minDurationSeconds === 0 ? 'CONFIRMED' : 'FORMING',
            initialVolumeUsd: cluster.totalUsd,
            peakVolumeUsd: cluster.totalUsd,
            remainingVolumeUsd: cluster.totalUsd,
            isAggregated: true,
            contributingExchanges: Array.from(cluster.exchanges),
            createdAt: now,
            updatedAt: now
          };
          this.activeWalls.set(key, newAggWall);
          this.emitWallEvent(newAggWall, 'FORMING');
        }
      }
    }
  }

  public async scanExpiredWalls(maxAgeMs = 4000): Promise<void> {
    if (this.isScanning) return;
    this.isScanning = true;
    try {
      const now = Date.now();
      for (const [key, wall] of this.activeWalls.entries()) {
        if (now - wall.lastSeenAt >= maxAgeMs) {
          const trades = await this.marketState.getTrades(wall.exchange, wall.marketType, wall.symbol);
          let tradedVolumeUsd = 0;
          for (const t of trades) {
            const priceDiff = Math.abs(t.price - wall.price) / wall.price;
            if (priceDiff < 0.0005 && t.timestamp >= wall.firstSeenAt) {
              tradedVolumeUsd += t.usdVolume || (t.price * t.amount);
            }
          }
          const wasTradedAtLevel = tradedVolumeUsd > 0;
          const fillPercent = wasTradedAtLevel
            ? Math.min(100, Math.max(1, Math.round((tradedVolumeUsd / Math.max(wall.peakVolumeUsd, 1)) * 100)))
            : 0;

          const wasConfirmed = wall.state === 'CONFIRMED';
          const finalState: 'REMOVED' | 'FILLED' = wasTradedAtLevel ? 'FILLED' : 'REMOVED';
          wall.state = finalState;
          wall.updatedAt = now;

          this.emitWallEvent(wall, finalState);
          if ((wasConfirmed || this.config.minDurationSeconds === 0) && isDbReady()) {
            await wallRepo.recordHistoricalOutcome(wall, finalState, fillPercent).catch(() => {});
          }
          this.activeWalls.delete(key);
        }
      }
    } finally {
      this.isScanning = false;
    }
  }

  private startLifecycleScanner(): void {
    if (this.scanInterval) clearInterval(this.scanInterval);
    this.scanInterval = setInterval(() => {
      this.scanExpiredWalls(4000);
    }, 2000);
    if (this.scanInterval && typeof this.scanInterval.unref === 'function') {
      this.scanInterval.unref();
    }
  }

  private getWallKey(exchange: ExchangeId, marketType: MarketType, symbol: string, side: WallSide, price: number): string {
    return `${exchange}:${marketType}:${symbol.toUpperCase()}:${side}:${price.toFixed(4)}`;
  }

  private emitWallEvent(wall: DetectedWall, event: 'FORMING' | 'CONFIRMED' | 'REMOVED' | 'FILLED'): void {
    try {
      this.spoofingDetector.processWallEvent(wall, event);
    } catch {
    }
    this.listeners.forEach(l => l(wall, event));
  }

  public getActiveWalls(symbol?: string, marketType?: MarketType): DetectedWall[] {
    let list = Array.from(this.activeWalls.values());
    if (symbol) {
      const symUpper = symbol.toUpperCase();
      const symCanonical = this.toCanonicalSymbol(symUpper);
      list = list.filter(w => w.symbol === symUpper || this.toCanonicalSymbol(w.symbol) === symCanonical);
    }
    if (marketType) {
      list = list.filter(w => w.marketType === marketType);
    }
    return list.sort((a, b) => b.volumeUsd - a.volumeUsd);
  }

  public getSpoofAlerts(limit = 100): any[] {
    return this.spoofingDetector.getSpoofAlerts(limit);
  }

  public scanLayerStacking(): void {
    const groups = new Map<string, DetectedWall[]>();
    for (const wall of this.activeWalls.values()) {
      if (wall.isAggregated) continue;
      const key = `${wall.exchange}:${wall.marketType}:${wall.symbol}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(wall);
    }

    for (const [key, walls] of groups.entries()) {
      const [exchange, marketType, symbol] = key.split(':');
      this.spoofingDetector.checkLayerStacking(
        walls,
        exchange as ExchangeId,
        marketType as MarketType,
        symbol
      );
    }
  }
}
