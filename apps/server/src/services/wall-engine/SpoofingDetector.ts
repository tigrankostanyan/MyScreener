import { DetectedWall, ExchangeId, MarketType, WallSide } from '../../types/index.js';
import { formatPriceKey } from './priceKey.js';

export interface SpoofingAlert {
  wallId: string;
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  side: WallSide;
  price: number;
  volumeUsd: number;
  pattern: 'RAPID_CANCEL' | 'REAPPEARING' | 'WASH_TRADING' | 'LAYER_STACK';
  confidence: number; // 0-100
  timestamp: number;
  details: string;
}

export interface SpoofingDetectorConfig {
  minVolumeUsd: number;          // Upper cap / fallback when WallEngine dynamic threshold is not provided (default 50000)
  maxWallAgeSec: number;         // Active wall lifetime threshold for RAPID_CANCEL (default 5s)
  cancelThreshold: number;       // Rapid cancellations within detection window (default 3)
  reappearThreshold: number;     // Reappearances within detection window (default 2)
  detectionWindowMs: number;     // Sliding window in ms (default 60000 = 1 minute)
  minConfidence: number;         // Minimum confidence to emit alert (default 60)
}

interface WallHistoryEntry {
  wallId: string;
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  side: WallSide;
  price: number;
  volumeUsd: number;
  firstSeenAt: number;
  lastSeenAt: number;
  appearances: number;
  cancellations: number;
  rapidCancelTimestamps: number[];
  appearanceTimestamps: number[];
  wasRapidCancelAlerted: boolean;
  wasReappearingAlerted: boolean;
}

export class SpoofingDetector {
  private static instance: SpoofingDetector;
  private config: SpoofingDetectorConfig;
  private wallHistory = new Map<string, WallHistoryEntry>();
  private spoofAlerts: SpoofingAlert[] = [];
  private listeners: ((alert: SpoofingAlert) => void)[] = [];

  private constructor() {
    this.config = {
      minVolumeUsd: 50_000,
      maxWallAgeSec: 5,
      cancelThreshold: 3,
      reappearThreshold: 2,
      detectionWindowMs: 60_000,
      minConfidence: 60,
    };
  }

  public static getInstance(): SpoofingDetector {
    if (!SpoofingDetector.instance) {
      SpoofingDetector.instance = new SpoofingDetector();
    }
    return SpoofingDetector.instance;
  }

  public setConfig(config: Partial<SpoofingDetectorConfig>): void {
    this.config = { ...this.config, ...config };
  }

  public getConfig(): SpoofingDetectorConfig {
    return { ...this.config };
  }

  public reset(): void {
    this.wallHistory.clear();
    this.spoofAlerts = [];
  }

  public onSpoofAlert(listener: (alert: SpoofingAlert) => void): void {
    this.listeners.push(listener);
  }

  /**
   * Process wall lifecycle events.
   *
   * @param wall The detected wall snapshot.
   * @param event Lifecycle transition.
   * @param effectiveMinUsd Optional dynamic threshold from WallEngine so smaller-cap
   *                        walls ($50k–$499k) are evaluated consistently.
   */
  public processWallEvent(
    wall: DetectedWall,
    event: 'FORMING' | 'CONFIRMED' | 'REMOVED' | 'FILLED',
    effectiveMinUsd?: number
  ): void {
    const threshold = effectiveMinUsd !== undefined
      ? Math.min(this.config.minVolumeUsd, effectiveMinUsd)
      : this.config.minVolumeUsd;

    const peakOrCurrentVol = Math.max(wall.volumeUsd, wall.peakVolumeUsd || 0);
    if (peakOrCurrentVol < threshold) return;

    const now = Date.now();
    const key = this.getWallKey(wall);
    const windowCutoff = now - this.config.detectionWindowMs;

    if (event === 'FORMING') {
      const existing = this.wallHistory.get(key);
      if (existing) {
        existing.wallId = wall.id;
        existing.volumeUsd = Math.max(existing.volumeUsd, peakOrCurrentVol);
        existing.appearanceTimestamps = existing.appearanceTimestamps.filter(t => t >= windowCutoff);
        existing.appearanceTimestamps.push(now);
        existing.appearances = existing.appearanceTimestamps.length;
        existing.lastSeenAt = now;
        this.checkReappearingPattern(existing, now);
      } else {
        this.wallHistory.set(key, {
          wallId: wall.id,
          symbol: wall.symbol,
          exchange: wall.exchange,
          marketType: wall.marketType,
          side: wall.side,
          price: wall.price,
          volumeUsd: peakOrCurrentVol,
          firstSeenAt: now,
          lastSeenAt: now,
          appearances: 1,
          cancellations: 0,
          rapidCancelTimestamps: [],
          appearanceTimestamps: [now],
          wasRapidCancelAlerted: false,
          wasReappearingAlerted: false,
        });
      }
    }

    if (event === 'REMOVED') {
      let existing = this.wallHistory.get(key);
      if (!existing) {
        existing = {
          wallId: wall.id,
          symbol: wall.symbol,
          exchange: wall.exchange,
          marketType: wall.marketType,
          side: wall.side,
          price: wall.price,
          volumeUsd: peakOrCurrentVol,
          firstSeenAt: wall.firstSeenAt || now,
          lastSeenAt: now,
          appearances: 1,
          cancellations: 0,
          rapidCancelTimestamps: [],
          appearanceTimestamps: [wall.firstSeenAt || now],
          wasRapidCancelAlerted: false,
          wasReappearingAlerted: false,
        };
        this.wallHistory.set(key, existing);
      }

      // Measure the wall's ACTUAL active lifetime before disappearing,
      // NOT (now - firstSeenAt) which includes the 4s expiry grace window.
      const activeLifetimeMs = Math.max(0, (wall.lastSeenAt || now) - (wall.firstSeenAt || now));
      if (activeLifetimeMs < this.config.maxWallAgeSec * 1000) {
        existing.rapidCancelTimestamps = existing.rapidCancelTimestamps.filter(t => t >= windowCutoff);
        existing.rapidCancelTimestamps.push(now);
        existing.cancellations = existing.rapidCancelTimestamps.length;
        existing.wallId = wall.id;
        existing.volumeUsd = Math.max(existing.volumeUsd, peakOrCurrentVol);
        this.checkRapidCancelPattern(existing, activeLifetimeMs, now);
      }
      existing.lastSeenAt = now;
    }

    if (event === 'FILLED') {
      // A legitimately filled wall resets its rapid-cancel streak
      const existing = this.wallHistory.get(key);
      if (existing) {
        existing.rapidCancelTimestamps = [];
        existing.cancellations = 0;
        existing.lastSeenAt = now;
      }
    }

    this.cleanupOldEntries(now);
  }

  /**
   * Evaluate the current spoof risk for an active wall (used by WallEngine quality scoring).
   */
  public getSpoofRisk(wall: DetectedWall): 'LOW' | 'MEDIUM' | 'HIGH' {
    const key = this.getWallKey(wall);
    const entry = this.wallHistory.get(key);
    if (!entry) return 'LOW';

    const now = Date.now();
    const cutoff = now - this.config.detectionWindowMs;
    const recentCancels = entry.rapidCancelTimestamps.filter(t => t >= cutoff).length;
    const recentAppearances = entry.appearanceTimestamps.filter(t => t >= cutoff).length;

    if (entry.wasRapidCancelAlerted || recentCancels >= this.config.cancelThreshold) {
      return 'HIGH';
    }
    if (entry.wasReappearingAlerted || recentCancels >= 2 || recentAppearances >= this.config.reappearThreshold + 1) {
      return 'MEDIUM';
    }
    return 'LOW';
  }

  private getWallKey(wall: DetectedWall): string {
    return `${wall.exchange}:${wall.marketType}:${wall.symbol.toUpperCase()}:${wall.side}:${formatPriceKey(wall.price)}`;
  }

  private checkRapidCancelPattern(entry: WallHistoryEntry, activeLifetimeMs: number, now: number): void {
    if (entry.wasRapidCancelAlerted) return;

    const ageSec = activeLifetimeMs / 1000;
    if (ageSec < this.config.maxWallAgeSec && entry.cancellations >= this.config.cancelThreshold) {
      const confidence = Math.min(95, 55 + entry.cancellations * 10);
      if (confidence >= this.config.minConfidence) {
        const alert: SpoofingAlert = {
          wallId: entry.wallId,
          symbol: entry.symbol,
          exchange: entry.exchange,
          marketType: entry.marketType,
          side: entry.side,
          price: entry.price,
          volumeUsd: entry.volumeUsd,
          pattern: 'RAPID_CANCEL',
          confidence,
          timestamp: now,
          details: `Wall pulled ${entry.cancellations}x rapidly (last lived ${ageSec.toFixed(1)}s) — strong spoofing indicator`,
        };
        this.emitAlert(alert);
        entry.wasRapidCancelAlerted = true;
      }
    }
  }

  private checkReappearingPattern(entry: WallHistoryEntry, now: number): void {
    if (entry.wasReappearingAlerted) return;

    const windowMs = this.config.detectionWindowMs;
    if (entry.appearances >= this.config.reappearThreshold) {
      const confidence = Math.min(85, 40 + entry.appearances * 15);
      if (confidence >= this.config.minConfidence) {
        const alert: SpoofingAlert = {
          wallId: entry.wallId,
          symbol: entry.symbol,
          exchange: entry.exchange,
          marketType: entry.marketType,
          side: entry.side,
          price: entry.price,
          volumeUsd: entry.volumeUsd,
          pattern: 'REAPPEARING',
          confidence,
          timestamp: now,
          details: `Wall reappeared ${entry.appearances} times within ${(windowMs / 1000).toFixed(0)}s — potential spoofing`,
        };
        this.emitAlert(alert);
        entry.wasReappearingAlerted = true;
      }
    }
  }

  public checkLayerStacking(
    walls: DetectedWall[],
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string
  ): void {
    for (const side of ['BID', 'ASK'] as const) {
      const targetWalls = walls.filter(
        w => w.exchange === exchange && w.marketType === marketType && w.symbol === symbol && w.side === side
      );
      if (targetWalls.length < 3) continue;

      const sorted = [...targetWalls].sort((a, b) => a.price - b.price);
      const distances: number[] = [];
      for (let i = 1; i < sorted.length; i++) {
        distances.push(sorted[i].price - sorted[i - 1].price);
      }

      const avgDist = distances.reduce((a, b) => a + b, 0) / distances.length;
      if (avgDist <= 0) continue;
      const isUniform = distances.every(d => Math.abs(d - avgDist) / avgDist < 0.1);

      if (isUniform) {
        const totalVol = targetWalls.reduce((sum, w) => sum + w.volumeUsd, 0);
        if (totalVol >= this.config.minVolumeUsd * 2) {
          const alert: SpoofingAlert = {
            wallId: `layer_${exchange}_${symbol}_${side}_${Date.now()}`,
            symbol,
            exchange,
            marketType,
            side,
            price: sorted[0].price,
            volumeUsd: totalVol,
            pattern: 'LAYER_STACK',
            confidence: 65,
            timestamp: Date.now(),
            details: `Detected ${targetWalls.length} uniformly spaced ${side} walls — possible layering spoof`,
          };
          this.emitAlert(alert);
        }
      }
    }
  }

  private emitAlert(alert: SpoofingAlert): void {
    const duplicate = this.spoofAlerts.some(
      a =>
        a.symbol === alert.symbol &&
        a.exchange === alert.exchange &&
        a.side === alert.side &&
        a.pattern === alert.pattern &&
        formatPriceKey(a.price) === formatPriceKey(alert.price) &&
        Date.now() - a.timestamp < 60_000
    );
    if (duplicate) return;

    this.spoofAlerts.push(alert);
    if (this.spoofAlerts.length > 2000) {
      this.spoofAlerts.splice(0, this.spoofAlerts.length - 1000);
    }
    this.listeners.forEach(l => l(alert));
  }

  public getSpoofAlerts(limit = 100): SpoofingAlert[] {
    return [...this.spoofAlerts]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  public clearOldAlerts(olderThanMs = 24 * 60 * 60 * 1000): void {
    const cutoff = Date.now() - olderThanMs;
    this.spoofAlerts = this.spoofAlerts.filter(a => a.timestamp >= cutoff);
  }

  private cleanupOldEntries(now = Date.now()): void {
    const cutoff = now - this.config.detectionWindowMs;
    for (const [key, entry] of this.wallHistory.entries()) {
      if (entry.lastSeenAt < cutoff) {
        this.wallHistory.delete(key);
      }
    }
  }
}
