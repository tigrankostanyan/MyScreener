import {
  DetectedWall,
  ExchangeId,
  MarketTicker,
  MarketType,
  OrderBookLevel,
  OrderBookSnapshot,
  Trade,
  WallHistoricalStats,
  WallQualityBreakdown,
  WallSide,
} from '../../types/index.js';
import { wallRepo } from '../../repositories/index.js';
import { isDbReady } from '../../utils/db.js';
import { MarketStateService } from '../market-data/MarketStateService.js';
import { SpoofingDetector } from './SpoofingDetector.js';
import { formatPriceKey } from './priceKey.js';

export interface WallEngineConfig {
  minVolumeUsd: number;               // default $250,000 (used directly when dynamicThreshold=false)
  minDurationSeconds: number;         // default 5s (filters out fleeting MM quotes)
  maxDistancePercent: number;         // default 2.5%
  crossExchangeAggregation: boolean;  // MANDATORY default: FALSE
  orderBookDepthLimit: number;        // default 1000 (covers full local order book)
  priceClusterPercent?: number;       // default 0.05% (sliding window width)
  dynamicThreshold?: boolean;         // default true (scales wall threshold by 24h volume: $50k–$2M)
  hysteresisExitRatio?: number;       // default 0.75 (active wall stays alive until < 75% of threshold)
}

export type WallEventListener = (wall: DetectedWall, event: 'FORMING' | 'CONFIRMED' | 'REMOVED' | 'FILLED') => void;

interface SlidingCluster {
  startIdx: number;
  endIdx: number;
  totalUsd: number;
  totalAmount: number;
  representativePrice: number;
  maxLevelUsd: number;
  levels: OrderBookLevel[];
}

interface WallTradeAccumulator {
  tradedVolumeUsd: number;
  tradeCount: number;
  priceTouched: boolean;
  priceCrossed: boolean;
}

interface OutcomeCounter {
  total: number;
  held: number;
  filled: number;
  removed: number;
}

export class WallEngine {
  private static instance: WallEngine;
  private config: WallEngineConfig;
  private marketState: MarketStateService;
  private spoofingDetector: SpoofingDetector;

  private activeWalls = new Map<string, DetectedWall>();
  /** Secondary index: `${exchange}:${marketType}:${symbol}` -> Set of active wall keys for O(1) trade matching */
  private activeWallsByBook = new Map<string, Set<string>>();
  /** Effective dynamic threshold used when each active wall was evaluated */
  private wallThresholds = new Map<string, number>();
  /** Incremental trade-volume accumulator per active wall key */
  private wallTradeStats = new Map<string, WallTradeAccumulator>();
  /** Historical outcome stats keyed by `${canonicalSymbol}:${side}` and `__GLOBAL__:${side}` */
  private outcomeStats = new Map<string, OutcomeCounter>();

  private listeners: WallEventListener[] = [];
  private scanInterval: NodeJS.Timeout | null = null;

  private lastOrderBookScanAt = new Map<string, number>();
  private readonly OB_SCAN_THROTTLE_MS = 500;
  private isScanning = false;

  private constructor() {
    this.marketState = MarketStateService.getInstance();
    this.spoofingDetector = SpoofingDetector.getInstance();

    this.config = {
      minVolumeUsd: 250_000,
      minDurationSeconds: 5,
      maxDistancePercent: 2.5,
      crossExchangeAggregation: false,
      orderBookDepthLimit: 1000,
      priceClusterPercent: 0.05,
      dynamicThreshold: true,
      hysteresisExitRatio: 0.75,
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
    this.startLifecycleScanner();
  }

  public reset(): void {
    this.activeWalls.clear();
    this.activeWallsByBook.clear();
    this.wallThresholds.clear();
    this.wallTradeStats.clear();
    this.lastOrderBookScanAt.clear();
    this.outcomeStats.clear();
  }

  public setConfig(config: Partial<WallEngineConfig>): void {
    const next: WallEngineConfig = { ...this.config, ...config };
    if (config.minVolumeUsd !== undefined && config.dynamicThreshold === undefined) {
      next.dynamicThreshold = false;
    }
    this.config = next;
    console.log(
      `[WallEngine] Updated config: minVol=$${this.config.minVolumeUsd}, dynamic=${this.config.dynamicThreshold}, cluster=${this.config.priceClusterPercent}%, hysteresis=${this.config.hysteresisExitRatio}, crossExchange=${this.config.crossExchangeAggregation}`
    );
  }

  public getEffectiveMinVolumeUsd(ticker: MarketTicker): number {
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

  /**
   * Incrementally accumulate executed trade volume against active walls on the same book.
   * This prevents high-frequency pairs like BTC from misclassifying FILLED walls as REMOVED
   * when trades roll out of a fixed-size buffer.
   */
  public processTrade(trade: Trade): void {
    const bookKey = this.getBookKey(trade.exchange, trade.marketType, trade.symbol);
    const wallKeys = this.activeWallsByBook.get(bookKey);
    if (!wallKeys || wallKeys.size === 0) return;

    const clusterPct = this.config.priceClusterPercent ?? 0.05;
    const priceTolerance = Math.max(0.001, (clusterPct / 100) * 1.5);
    const tradeUsd = trade.usdVolume || trade.price * trade.amount;

    for (const wallKey of wallKeys) {
      const wall = this.activeWalls.get(wallKey);
      if (!wall || trade.timestamp < wall.firstSeenAt) continue;

      let stats = this.wallTradeStats.get(wallKey);
      if (!stats) {
        stats = { tradedVolumeUsd: 0, tradeCount: 0, priceTouched: false, priceCrossed: false };
        this.wallTradeStats.set(wallKey, stats);
      }

      const relDiff = Math.abs(trade.price - wall.price) / Math.max(wall.price, 1e-12);
      if (relDiff <= priceTolerance) {
        stats.tradedVolumeUsd += tradeUsd;
        stats.tradeCount++;
        stats.priceTouched = true;
      }

      if (wall.side === 'BID' && trade.price < wall.price * (1 - priceTolerance * 0.5)) {
        stats.priceCrossed = true;
      } else if (wall.side === 'ASK' && trade.price > wall.price * (1 + priceTolerance * 0.5)) {
        stats.priceCrossed = true;
      }

      wall.tradedVolumeUsd = Math.round(stats.tradedVolumeUsd);
      wall.fillPercentage = Math.min(
        100,
        Math.round((stats.tradedVolumeUsd / Math.max(wall.peakVolumeUsd, 1)) * 100)
      );
    }
  }

  public async processOrderBook(orderBook: OrderBookSnapshot): Promise<void> {
    if (this.config.minDurationSeconds > 0) {
      const scanKey = this.getBookKey(orderBook.exchange, orderBook.marketType, orderBook.symbol);
      const now = Date.now();
      const prev = this.lastOrderBookScanAt.get(scanKey) || 0;
      if (now - prev < this.OB_SCAN_THROTTLE_MS) return;
      this.lastOrderBookScanAt.set(scanKey, now);
    }

    const ticker = await this.marketState.getTicker(orderBook.exchange, orderBook.marketType, orderBook.symbol);
    if (!ticker) return;

    const referencePrice =
      orderBook.marketType === 'FUTURES'
        ? ticker.markPrice || ticker.lastPrice
        : ticker.lastPrice;

    if (!referencePrice || referencePrice <= 0) return;

    const effectiveMinUsd = this.getEffectiveMinVolumeUsd(ticker);

    await this.scanLevels(
      orderBook.symbol,
      orderBook.exchange,
      orderBook.marketType,
      'BID',
      orderBook.bids,
      referencePrice,
      effectiveMinUsd,
      ticker
    );
    await this.scanLevels(
      orderBook.symbol,
      orderBook.exchange,
      orderBook.marketType,
      'ASK',
      orderBook.asks,
      referencePrice,
      effectiveMinUsd,
      ticker
    );

    if (this.config.crossExchangeAggregation) {
      await this.scanCrossExchangeWalls(orderBook.symbol, orderBook.marketType, effectiveMinUsd);
    }
  }

  /**
   * Sliding-window density clustering with non-maximum suppression.
   * Eliminates boundary-splitting bugs where a wall divided across two fixed grid buckets
   * fails to meet the volume threshold.
   */
  private findSlidingWindowClusters(
    levels: OrderBookLevel[],
    referencePrice: number,
    minCandidateUsd: number
  ): SlidingCluster[] {
    const limit = Math.min(levels.length, this.config.orderBookDepthLimit);
    const inRange: OrderBookLevel[] = [];

    for (let i = 0; i < limit; i++) {
      const lvl = levels[i];
      if (!lvl || lvl.price <= 0 || lvl.usdVolume <= 0) continue;
      const distPct = (Math.abs(lvl.price - referencePrice) / referencePrice) * 100;
      if (distPct <= this.config.maxDistancePercent) {
        inRange.push(lvl);
      }
    }

    if (inRange.length === 0) return [];

    const clusterPct = this.config.priceClusterPercent ?? 0.05;
    if (clusterPct <= 0) {
      return inRange
        .filter(l => l.usdVolume >= minCandidateUsd)
        .map((l, idx) => ({
          startIdx: idx,
          endIdx: idx,
          totalUsd: l.usdVolume,
          totalAmount: l.amount,
          representativePrice: l.price,
          maxLevelUsd: l.usdVolume,
          levels: [l],
        }));
    }

    // Sort ascending by price for two-pointer sliding window
    inRange.sort((a, b) => a.price - b.price);
    const windowWidth = referencePrice * (clusterPct / 100);

    const candidates: SlidingCluster[] = [];
    let left = 0;
    let runningUsd = 0;
    let runningAmount = 0;

    for (let right = 0; right < inRange.length; right++) {
      runningUsd += inRange[right].usdVolume;
      runningAmount += inRange[right].amount;

      while (left < right && inRange[right].price - inRange[left].price > windowWidth) {
        runningUsd -= inRange[left].usdVolume;
        runningAmount -= inRange[left].amount;
        left++;
      }

      if (runningUsd >= minCandidateUsd) {
        let repPrice = inRange[left].price;
        let maxLvlUsd = -1;
        for (let k = left; k <= right; k++) {
          if (inRange[k].usdVolume > maxLvlUsd) {
            maxLvlUsd = inRange[k].usdVolume;
            repPrice = inRange[k].price;
          }
        }
        candidates.push({
          startIdx: left,
          endIdx: right,
          totalUsd: runningUsd,
          totalAmount: runningAmount,
          representativePrice: repPrice,
          maxLevelUsd: maxLvlUsd,
          levels: inRange.slice(left, right + 1),
        });
      }
    }

    if (candidates.length === 0) return [];

    // Greedy non-maximum suppression: pick strongest non-overlapping windows first
    candidates.sort((a, b) => b.totalUsd - a.totalUsd);
    const usedIndices = new Set<number>();
    const accepted: SlidingCluster[] = [];

    for (const cand of candidates) {
      let remainingUsd = 0;
      let remainingAmount = 0;
      let maxLvlUsd = -1;
      let repPrice = cand.representativePrice;
      const unusedLevels: OrderBookLevel[] = [];

      for (let idx = cand.startIdx; idx <= cand.endIdx; idx++) {
        if (usedIndices.has(idx)) continue;
        const lvl = inRange[idx];
        unusedLevels.push(lvl);
        remainingUsd += lvl.usdVolume;
        remainingAmount += lvl.amount;
        if (lvl.usdVolume > maxLvlUsd) {
          maxLvlUsd = lvl.usdVolume;
          repPrice = lvl.price;
        }
      }

      if (remainingUsd >= minCandidateUsd && unusedLevels.length > 0) {
        for (let idx = cand.startIdx; idx <= cand.endIdx; idx++) {
          usedIndices.add(idx);
        }
        accepted.push({
          startIdx: cand.startIdx,
          endIdx: cand.endIdx,
          totalUsd: remainingUsd,
          totalAmount: remainingAmount,
          representativePrice: repPrice,
          maxLevelUsd: maxLvlUsd,
          levels: unusedLevels,
        });
      }
    }

    return accepted;
  }

  private async scanLevels(
    symbol: string,
    exchange: ExchangeId,
    marketType: MarketType,
    side: WallSide,
    levels: OrderBookLevel[],
    referencePrice: number,
    effectiveMinUsd: number,
    ticker: MarketTicker
  ): Promise<void> {
    const now = Date.now();
    const hysteresisRatio = this.config.hysteresisExitRatio ?? 0.75;
    const exitMinUsd = effectiveMinUsd * hysteresisRatio;
    const clusterPct = this.config.priceClusterPercent ?? 0.05;
    const matchTolerance = Math.max(referencePrice * (clusterPct / 100), referencePrice * 0.0002);

    const clusters = this.findSlidingWindowClusters(levels, referencePrice, exitMinUsd);
    const bookKey = this.getBookKey(exchange, marketType, symbol);
    const bookWallKeys = this.activeWallsByBook.get(bookKey);
    const matchedExistingKeys = new Set<string>();

    for (const cluster of clusters) {
      const wallPrice = cluster.representativePrice;
      const exactKey = this.getWallKey(exchange, marketType, symbol, side, wallPrice);

      // Match existing wall by exact key OR within cluster tolerance (prevents key drift)
      let existingKey: string | undefined;
      let existing: DetectedWall | undefined;

      if (this.activeWalls.has(exactKey) && !matchedExistingKeys.has(exactKey)) {
        existingKey = exactKey;
        existing = this.activeWalls.get(exactKey);
      } else if (bookWallKeys && bookWallKeys.size > 0) {
        let bestDist = Infinity;
        for (const candidateKey of bookWallKeys) {
          if (matchedExistingKeys.has(candidateKey)) continue;
          const candidate = this.activeWalls.get(candidateKey);
          if (!candidate || candidate.side !== side || candidate.isAggregated) continue;
          const dist = Math.abs(candidate.price - wallPrice);
          if (dist <= matchTolerance && dist < bestDist) {
            bestDist = dist;
            existingKey = candidateKey;
            existing = candidate;
          }
        }
      }

      if (existing && existingKey) {
        // Hysteresis: existing wall stays alive as long as totalUsd >= exitMinUsd
        matchedExistingKeys.add(existingKey);
        for (const lvl of cluster.levels) {
          lvl.wallFlag = true;
        }

        const distancePercent = (Math.abs(wallPrice - referencePrice) / referencePrice) * 100;
        existing.lastSeenAt = now;
        existing.durationSeconds = Math.floor((now - existing.firstSeenAt) / 1000);
        existing.remainingVolumeUsd = cluster.totalUsd;
        existing.volumeUsd = cluster.totalUsd;
        existing.volumeAmount = cluster.totalAmount;
        existing.peakVolumeUsd = Math.max(existing.peakVolumeUsd, cluster.totalUsd);
        existing.referencePrice = referencePrice;
        existing.distancePercent = +distancePercent.toFixed(2);
        existing.updatedAt = now;

        this.wallThresholds.set(existingKey, effectiveMinUsd);
        this.enrichWallQuality(existing, effectiveMinUsd, ticker);

        if (existing.state === 'FORMING' && existing.durationSeconds >= this.config.minDurationSeconds) {
          existing.state = 'CONFIRMED';
          this.emitWallEvent(existing, 'CONFIRMED', effectiveMinUsd);
          if (isDbReady()) {
            await wallRepo.saveWall(existing).catch((err) => {
              console.warn('[WallEngine] Failed to save confirmed wall:', err?.message || err);
            });
          }
        }
      } else {
        // New wall requires full entry threshold (>= effectiveMinUsd)
        if (cluster.totalUsd < effectiveMinUsd) continue;

        for (const lvl of cluster.levels) {
          lvl.wallFlag = true;
        }

        const distancePercent = (Math.abs(wallPrice - referencePrice) / referencePrice) * 100;
        const priceTag = formatPriceKey(wallPrice);
        const newWall: DetectedWall = {
          id: `wall_${exchange.toLowerCase()}_${symbol.toLowerCase()}_${side.toLowerCase()}_${priceTag}_${now}`,
          symbol,
          exchange,
          marketType,
          side,
          price: wallPrice,
          volumeAmount: cluster.totalAmount,
          volumeUsd: cluster.totalUsd,
          referencePrice,
          distancePercent: +distancePercent.toFixed(2),
          firstSeenAt: now,
          lastSeenAt: now,
          durationSeconds: 0,
          state: this.config.minDurationSeconds === 0 ? 'CONFIRMED' : 'FORMING',
          initialVolumeUsd: cluster.totalUsd,
          peakVolumeUsd: cluster.totalUsd,
          remainingVolumeUsd: cluster.totalUsd,
          tradedVolumeUsd: 0,
          fillPercentage: 0,
          isAggregated: false,
          createdAt: now,
          updatedAt: now,
        };

        this.enrichWallQuality(newWall, effectiveMinUsd, ticker);
        this.registerActiveWall(exactKey, newWall, effectiveMinUsd);
        matchedExistingKeys.add(exactKey);

        this.emitWallEvent(newWall, 'FORMING', effectiveMinUsd);
        if (newWall.state === 'CONFIRMED' && isDbReady()) {
          await wallRepo.saveWall(newWall).catch((err) => {
            console.warn('[WallEngine] Failed to save new confirmed wall:', err?.message || err);
          });
        }
      }
    }
  }

  /**
   * Computes composite Wall Quality Score (0–100), spoof risk, cross-venue count,
   * ATR-normalized distance, and historical hold-rate statistics.
   */
  private enrichWallQuality(wall: DetectedWall, effectiveMinUsd: number, ticker?: MarketTicker): void {
    // 0. Wall Eat-Time / Corrosion (minutes of average 1m USD volume needed to chew through this wall)
    if (ticker) {
      const vol5m = ticker.volumesByTimeframe?.['5m'];
      const vol1m = ticker.volumesByTimeframe?.['1m'];
      const avg1mUsd =
        vol5m && vol5m > 0
          ? vol5m / 5
          : vol1m && vol1m > 0
            ? vol1m
            : ticker.volumeUsd > 0
              ? ticker.volumeUsd / 1440
              : 0;
      if (avg1mUsd > 0) {
        wall.eatTimeMinutes = +(wall.volumeUsd / avg1mUsd).toFixed(1);
      }
    }

    // 1. Size score (0-30): log-scaled multiple of effective threshold
    const sizeMultiple = wall.volumeUsd / Math.max(effectiveMinUsd, 1);
    const sizeScore = Math.round(Math.min(30, Math.max(6, 12 + Math.log2(Math.max(1, sizeMultiple)) * 8)));

    // 2. Age / persistence score (0-20)
    const dur = wall.durationSeconds;
    let ageScore = 2;
    if (dur >= 300) ageScore = 20;
    else if (dur >= 120) ageScore = 17;
    else if (dur >= 60) ageScore = 14;
    else if (dur >= 20) ageScore = 10;
    else if (dur >= 5) ageScore = 6;

    // 3. Distance score (0-20), ATR-normalized when available
    let distanceScore = 8;
    const absDist = Math.abs(wall.price - wall.referencePrice);
    if (ticker?.atr && ticker.atr > 0) {
      const distAtr = +(absDist / ticker.atr).toFixed(2);
      wall.distanceAtr = distAtr;
      if (distAtr <= 0.5) distanceScore = 20;
      else if (distAtr <= 1.0) distanceScore = 16;
      else if (distAtr <= 2.0) distanceScore = 12;
      else if (distAtr <= 3.5) distanceScore = 8;
      else distanceScore = 4;
    } else {
      const dPct = wall.distancePercent;
      if (dPct <= 0.3) distanceScore = 20;
      else if (dPct <= 0.8) distanceScore = 16;
      else if (dPct <= 1.5) distanceScore = 12;
      else if (dPct <= 2.5) distanceScore = 8;
      else distanceScore = 4;
    }

    // 4. Stability score (0-15): remaining vs peak volume
    const stabilityRatio = wall.remainingVolumeUsd / Math.max(wall.peakVolumeUsd, 1);
    const stabilityScore = Math.round(Math.min(15, Math.max(2, stabilityRatio * 15)));

    // 5. Cross-venue confirmation (0-15): count other exchanges with a wall on same canonical symbol & side within 0.3%
    const canonical = this.toCanonicalSymbol(wall.symbol);
    const confirmingVenues = new Set<ExchangeId>();
    for (const other of this.activeWalls.values()) {
      if (other.isAggregated || other.exchange === wall.exchange || other.side !== wall.side) continue;
      if (this.toCanonicalSymbol(other.symbol) !== canonical) continue;
      const relPriceDiff = Math.abs(other.price - wall.price) / Math.max(wall.price, 1e-12);
      if (relPriceDiff <= 0.003) {
        confirmingVenues.add(other.exchange);
      }
    }
    const crossVenueCount = confirmingVenues.size;
    wall.crossVenueCount = crossVenueCount;
    const crossVenueScore = crossVenueCount >= 2 ? 15 : crossVenueCount === 1 ? 9 : 0;

    // 6. Spoof penalty (0 to -35)
    const spoofRisk = this.spoofingDetector.getSpoofRisk(wall);
    wall.spoofRisk = spoofRisk;
    const spoofPenalty = spoofRisk === 'HIGH' ? -35 : spoofRisk === 'MEDIUM' ? -15 : 0;

    const breakdown: WallQualityBreakdown = {
      sizeScore,
      ageScore,
      distanceScore,
      stabilityScore,
      crossVenueScore,
      spoofPenalty,
    };

    const rawScore = sizeScore + ageScore + distanceScore + stabilityScore + crossVenueScore + spoofPenalty;
    wall.qualityScore = Math.max(0, Math.min(100, rawScore));
    wall.qualityBreakdown = breakdown;

    // Attach historical hold-rate statistics if available
    const stats = this.getHistoricalStats(wall.symbol, wall.side);
    if (stats) {
      wall.historicalStats = stats;
    }
  }

  public getHistoricalStats(symbol: string, side: WallSide): WallHistoricalStats | undefined {
    const canonical = this.toCanonicalSymbol(symbol);
    const specific = this.outcomeStats.get(`${canonical}:${side}`);
    const counter = specific && specific.total >= 5 ? specific : this.outcomeStats.get(`__GLOBAL__:${side}`);
    if (!counter || counter.total === 0) return undefined;
    return {
      sampleSize: counter.total,
      holdRate: Math.round((counter.held / counter.total) * 100),
      fillRate: Math.round((counter.filled / counter.total) * 100),
      removedRate: Math.round((counter.removed / counter.total) * 100),
    };
  }

  private recordInMemoryOutcome(wall: DetectedWall, finalState: 'REMOVED' | 'FILLED', priceCrossed: boolean): void {
    const canonical = this.toCanonicalSymbol(wall.symbol);
    const held = finalState === 'FILLED' ? !priceCrossed : wall.durationSeconds >= 15 && !priceCrossed;

    for (const statKey of [`${canonical}:${wall.side}`, `__GLOBAL__:${wall.side}`]) {
      let c = this.outcomeStats.get(statKey);
      if (!c) {
        c = { total: 0, held: 0, filled: 0, removed: 0 };
        this.outcomeStats.set(statKey, c);
      }
      c.total++;
      if (held) c.held++;
      if (finalState === 'FILLED') c.filled++;
      else c.removed++;
    }
  }

  private async scanCrossExchangeWalls(symbol: string, marketType: MarketType, effectiveMinUsd: number): Promise<void> {
    const exchanges: ExchangeId[] = ['BINANCE', 'BYBIT', 'OKX', 'MEXC', 'GATE', 'BITGET', 'KUCOIN', 'HYPERLIQUID', 'ASTERDEX', 'KRAKEN', 'BINGX', 'LIGHTER'];
    const canonical = this.toCanonicalSymbol(symbol);

    let ticker = await this.marketState.getTicker('BINANCE', marketType, canonical);
    if (!ticker) {
      for (const ex of exchanges) {
        ticker =
          (await this.marketState.getTicker(ex, marketType, this.toExchangeSymbol(ex, canonical))) ||
          (await this.marketState.getTicker(ex, marketType, symbol));
        if (ticker) break;
      }
    }
    if (!ticker) return;

    const referencePrice = marketType === 'FUTURES' ? ticker.markPrice || ticker.lastPrice : ticker.lastPrice;
    if (!referencePrice) return;

    const allBids: { exchange: ExchangeId; level: OrderBookLevel }[] = [];
    const allAsks: { exchange: ExchangeId; level: OrderBookLevel }[] = [];

    for (const ex of exchanges) {
      const ob =
        (await this.marketState.getOrderBook(ex, marketType, symbol)) ||
        (await this.marketState.getOrderBook(ex, marketType, this.toExchangeSymbol(ex, canonical)));
      if (ob) {
        ob.bids.forEach(b => allBids.push({ exchange: ex, level: b }));
        ob.asks.forEach(a => allAsks.push({ exchange: ex, level: a }));
      }
    }

    this.clusterAndEvaluateAggregatedLevels(canonical, marketType, 'BID', allBids, referencePrice, effectiveMinUsd, ticker);
    this.clusterAndEvaluateAggregatedLevels(canonical, marketType, 'ASK', allAsks, referencePrice, effectiveMinUsd, ticker);
  }

  private clusterAndEvaluateAggregatedLevels(
    symbol: string,
    marketType: MarketType,
    side: WallSide,
    items: { exchange: ExchangeId; level: OrderBookLevel }[],
    referencePrice: number,
    effectiveMinUsd: number,
    ticker: MarketTicker
  ): void {
    const now = Date.now();
    const inRange = items.filter(
      item =>
        item.level.price > 0 &&
        item.level.usdVolume > 0 &&
        (Math.abs(item.level.price - referencePrice) / referencePrice) * 100 <= this.config.maxDistancePercent
    );
    if (inRange.length === 0) return;

    inRange.sort((a, b) => a.level.price - b.level.price);
    const windowWidth = referencePrice * ((this.config.priceClusterPercent ?? 0.05) / 100);

    // Sliding window across cross-exchange levels
    let left = 0;
    let runningUsd = 0;
    let runningAmount = 0;
    const candidates: Array<{
      startIdx: number;
      endIdx: number;
      totalUsd: number;
      totalAmount: number;
      exchanges: Set<ExchangeId>;
      representativePrice: number;
    }> = [];

    for (let right = 0; right < inRange.length; right++) {
      runningUsd += inRange[right].level.usdVolume;
      runningAmount += inRange[right].level.amount;
      while (left < right && inRange[right].level.price - inRange[left].level.price > windowWidth) {
        runningUsd -= inRange[left].level.usdVolume;
        runningAmount -= inRange[left].level.amount;
        left++;
      }
      if (runningUsd >= effectiveMinUsd) {
        const exSet = new Set<ExchangeId>();
        let repPrice = inRange[left].level.price;
        let maxUsd = -1;
        for (let k = left; k <= right; k++) {
          exSet.add(inRange[k].exchange);
          if (inRange[k].level.usdVolume > maxUsd) {
            maxUsd = inRange[k].level.usdVolume;
            repPrice = inRange[k].level.price;
          }
        }
        if (exSet.size > 1) {
          candidates.push({
            startIdx: left,
            endIdx: right,
            totalUsd: runningUsd,
            totalAmount: runningAmount,
            exchanges: exSet,
            representativePrice: repPrice,
          });
        }
      }
    }

    candidates.sort((a, b) => b.totalUsd - a.totalUsd);
    const used = new Set<number>();

    for (const cluster of candidates) {
      let overlaps = false;
      for (let i = cluster.startIdx; i <= cluster.endIdx; i++) {
        if (used.has(i)) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;
      for (let i = cluster.startIdx; i <= cluster.endIdx; i++) used.add(i);

      const priceKey = formatPriceKey(cluster.representativePrice);
      const key = `AGGREGATED:${marketType}:${symbol}:${side}:${priceKey}`;
      const dist = (Math.abs(cluster.representativePrice - referencePrice) / referencePrice) * 100;
      const existing = this.activeWalls.get(key);

      if (existing) {
        existing.lastSeenAt = now;
        existing.durationSeconds = Math.floor((now - existing.firstSeenAt) / 1000);
        existing.remainingVolumeUsd = cluster.totalUsd;
        existing.volumeUsd = cluster.totalUsd;
        existing.peakVolumeUsd = Math.max(existing.peakVolumeUsd, cluster.totalUsd);
        existing.contributingExchanges = Array.from(cluster.exchanges);
        this.enrichWallQuality(existing, effectiveMinUsd, ticker);
        if (existing.state === 'FORMING' && existing.durationSeconds >= this.config.minDurationSeconds) {
          existing.state = 'CONFIRMED';
          this.emitWallEvent(existing, 'CONFIRMED', effectiveMinUsd);
        }
      } else {
        const newAggWall: DetectedWall = {
          id: `wall_agg_${symbol.toLowerCase()}_${side.toLowerCase()}_${priceKey}_${now}`,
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
          updatedAt: now,
        };
        this.enrichWallQuality(newAggWall, effectiveMinUsd, ticker);
        this.registerActiveWall(key, newAggWall, effectiveMinUsd);
        this.emitWallEvent(newAggWall, 'FORMING', effectiveMinUsd);
      }
    }
  }

  public async scanExpiredWalls(maxAgeMs = 4000): Promise<void> {
    if (this.isScanning) return;
    this.isScanning = true;
    try {
      const now = Date.now();
      const clusterPct = this.config.priceClusterPercent ?? 0.05;
      const priceTolerance = Math.max(0.001, (clusterPct / 100) * 1.5);

      for (const [key, wall] of this.activeWalls.entries()) {
        if (now - wall.lastSeenAt >= maxAgeMs) {
          const acc = this.wallTradeStats.get(key);
          let tradedVolumeUsd = acc ? acc.tradedVolumeUsd : 0;
          let priceCrossed = acc ? acc.priceCrossed : false;

          // Fallback to MarketStateService ring buffer (e.g. if trades arrived before processTrade wiring)
          if (tradedVolumeUsd === 0) {
            const trades = await this.marketState.getTrades(
              wall.exchange,
              wall.marketType,
              wall.symbol,
              5000,
              wall.firstSeenAt
            );
            let bufferUsd = 0;
            for (const t of trades) {
              if (t.timestamp < wall.firstSeenAt) continue;
              const relDiff = Math.abs(t.price - wall.price) / Math.max(wall.price, 1e-12);
              if (relDiff <= priceTolerance) {
                bufferUsd += t.usdVolume || t.price * t.amount;
              }
              if (wall.side === 'BID' && t.price < wall.price * (1 - priceTolerance * 0.5)) {
                priceCrossed = true;
              } else if (wall.side === 'ASK' && t.price > wall.price * (1 + priceTolerance * 0.5)) {
                priceCrossed = true;
              }
            }
            tradedVolumeUsd = Math.max(tradedVolumeUsd, bufferUsd);
          }

          const fillPercent =
            tradedVolumeUsd > 0
              ? Math.min(100, Math.max(1, Math.round((tradedVolumeUsd / Math.max(wall.peakVolumeUsd, 1)) * 100)))
              : 0;

          // Classify FILLED only when meaningful volume executed (>= 25% of peak) OR price crossed through with trades
          const isFilled = fillPercent >= 25 || (priceCrossed && tradedVolumeUsd > 0);
          const finalState: 'REMOVED' | 'FILLED' = isFilled ? 'FILLED' : 'REMOVED';

          const wasConfirmed = wall.state === 'CONFIRMED';
          const effectiveMinUsd = this.wallThresholds.get(key);

          wall.state = finalState;
          wall.tradedVolumeUsd = Math.round(tradedVolumeUsd);
          wall.fillPercentage = fillPercent;
          wall.updatedAt = now;

          this.recordInMemoryOutcome(wall, finalState, priceCrossed);
          this.emitWallEvent(wall, finalState, effectiveMinUsd);

          if ((wasConfirmed || this.config.minDurationSeconds === 0) && isDbReady()) {
            await wallRepo.recordHistoricalOutcome(wall, finalState, fillPercent).catch((err) => {
              console.warn('[WallEngine] Failed to record historical outcome:', err?.message || err);
            });
          }

          this.unregisterActiveWall(key, wall);
        }
      }
    } finally {
      this.isScanning = false;
    }
  }

  private registerActiveWall(key: string, wall: DetectedWall, effectiveMinUsd: number): void {
    this.activeWalls.set(key, wall);
    this.wallThresholds.set(key, effectiveMinUsd);
    const bookKey = this.getBookKey(wall.exchange, wall.marketType, wall.symbol);
    let set = this.activeWallsByBook.get(bookKey);
    if (!set) {
      set = new Set<string>();
      this.activeWallsByBook.set(bookKey, set);
    }
    set.add(key);
  }

  private unregisterActiveWall(key: string, wall: DetectedWall): void {
    this.activeWalls.delete(key);
    this.wallThresholds.delete(key);
    this.wallTradeStats.delete(key);
    const bookKey = this.getBookKey(wall.exchange, wall.marketType, wall.symbol);
    const set = this.activeWallsByBook.get(bookKey);
    if (set) {
      set.delete(key);
      if (set.size === 0) this.activeWallsByBook.delete(bookKey);
    }
  }

  private startLifecycleScanner(): void {
    if (this.scanInterval) clearInterval(this.scanInterval);
    this.scanInterval = setInterval(() => {
      void this.scanExpiredWalls(4000);
    }, 2000);
    if (this.scanInterval && typeof this.scanInterval.unref === 'function') {
      this.scanInterval.unref();
    }
  }

  private getBookKey(exchange: ExchangeId, marketType: MarketType, symbol: string): string {
    return `${exchange}:${marketType}:${symbol.toUpperCase()}`;
  }

  public getWallKey(exchange: ExchangeId, marketType: MarketType, symbol: string, side: WallSide, price: number): string {
    return `${exchange}:${marketType}:${symbol.toUpperCase()}:${side}:${formatPriceKey(price)}`;
  }

  private emitWallEvent(
    wall: DetectedWall,
    event: 'FORMING' | 'CONFIRMED' | 'REMOVED' | 'FILLED',
    effectiveMinUsd?: number
  ): void {
    try {
      this.spoofingDetector.processWallEvent(wall, event, effectiveMinUsd);
    } catch (err: any) {
      console.warn('[WallEngine] SpoofingDetector error:', err?.message || err);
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
    return list.sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0) || b.volumeUsd - a.volumeUsd);
  }

  public getSpoofAlerts(limit = 100): any[] {
    return this.spoofingDetector.getSpoofAlerts(limit);
  }

  public scanLayerStacking(): void {
    const groups = new Map<string, DetectedWall[]>();
    for (const wall of this.activeWalls.values()) {
      if (wall.isAggregated) continue;
      const key = this.getBookKey(wall.exchange, wall.marketType, wall.symbol);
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
