import { DetectedWall, ExchangeId, MarketType, WallSide, OrderBookLevel } from '../../types/index.js';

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
  minVolumeUsd: number;          // Default 500000
  maxWallAgeSec: number;          // Default 5
  cancelThreshold: number;        // Default 3 (cancellations within window)
  reappearThreshold: number;      // Default 2 (reappearances within window)
  detectionWindowMs: number;      // Default 60000 (1 minute)
  minConfidence: number;          // Default 60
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
  wasSpoofed: boolean;
}

export class SpoofingDetector {
  private static instance: SpoofingDetector;
  private config: SpoofingDetectorConfig;
  private wallHistory = new Map<string, WallHistoryEntry>();
  private spoofAlerts: SpoofingAlert[] = [];
  private listeners: ((alert: SpoofingAlert) => void)[] = [];

  private constructor() {
    this.config = {
      minVolumeUsd: 500000,
      maxWallAgeSec: 5,
      cancelThreshold: 3,
      reappearThreshold: 2,
      detectionWindowMs: 60000,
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

  public onSpoofAlert(listener: (alert: SpoofingAlert) => void): void {
    this.listeners.push(listener);
  }

  public processWallEvent(
    wall: DetectedWall,
    event: 'FORMING' | 'CONFIRMED' | 'REMOVED' | 'FILLED'
  ): void {
    const key = this.getWallKey(wall);

    if (wall.volumeUsd < this.config.minVolumeUsd) return;

    if (event === 'FORMING') {
      const existing = this.wallHistory.get(key);
      if (existing) {
        existing.appearances++;
        existing.lastSeenAt = Date.now();
        this.checkReappearingPattern(existing);
      } else {
        this.wallHistory.set(key, {
          wallId: wall.id,
          symbol: wall.symbol,
          exchange: wall.exchange,
          marketType: wall.marketType,
          side: wall.side,
          price: wall.price,
          volumeUsd: wall.volumeUsd,
          firstSeenAt: Date.now(),
          lastSeenAt: Date.now(),
          appearances: 1,
          cancellations: 0,
          wasSpoofed: false,
        });
      }
    }

    if (event === 'REMOVED') {
      const existing = this.wallHistory.get(key);
      if (existing) {
        const ageMs = Date.now() - existing.firstSeenAt;
        if (ageMs < this.config.maxWallAgeSec * 1000) {
          existing.cancellations++;
          this.checkRapidCancelPattern(existing, ageMs);
        }
        existing.lastSeenAt = Date.now();
      }
    }

    if (event === 'FILLED') {
      const existing = this.wallHistory.get(key);
      if (existing) {
        this.cleanupOldEntries();
      }
    }

    this.cleanupOldEntries();
  }

  private getWallKey(wall: DetectedWall): string {
    return `${wall.exchange}:${wall.marketType}:${wall.symbol}:${wall.side}:${wall.price.toFixed(4)}`;
  }

  private checkRapidCancelPattern(entry: WallHistoryEntry, ageMs: number): void {
    if (entry.wasSpoofed) return;

    const ageSec = ageMs / 1000;
    if (ageSec < this.config.maxWallAgeSec && entry.cancellations >= this.config.cancelThreshold) {
      const confidence = Math.min(85, 50 + (entry.cancellations * 10));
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
          timestamp: Date.now(),
          details: `Wall canceled ${entry.cancellations} times within ${ageSec.toFixed(1)}s — strong spoofing indicator`,
        };
        this.emitAlert(alert);
        entry.wasSpoofed = true;
      }
    }
  }

  private checkReappearingPattern(entry: WallHistoryEntry): void {
    if (entry.wasSpoofed) return;

    const now = Date.now();
    const windowMs = this.config.detectionWindowMs;

    if (entry.appearances >= this.config.reappearThreshold) {
      const firstAppearance = entry.firstSeenAt;
      if (now - firstAppearance < windowMs) {
        const confidence = Math.min(80, 40 + (entry.appearances * 15));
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
          entry.wasSpoofed = true;
        }
      }
    }
  }

  public checkLayerStacking(
    walls: DetectedWall[],
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string
  ): void {
    const targetWalls = walls.filter(
      w => w.exchange === exchange && w.marketType === marketType && w.symbol === symbol
    );

    if (targetWalls.length < 3) return;

    const sorted = [...targetWalls].sort((a, b) => a.price - b.price);

    const distances: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      distances.push(sorted[i].price - sorted[i-1].price);
    }

    const avgDist = distances.reduce((a, b) => a + b, 0) / distances.length;
    const isUniform = distances.every(d => Math.abs(d - avgDist) / avgDist < 0.1);

    if (isUniform && targetWalls.length >= 3) {
      const totalVol = targetWalls.reduce((sum, w) => sum + w.volumeUsd, 0);
      if (totalVol >= this.config.minVolumeUsd * 2) {
        const alert: SpoofingAlert = {
          wallId: `layer_${exchange}_${symbol}_${Date.now()}`,
          symbol,
          exchange,
          marketType,
          side: 'BID', // Could be BID or ASK
          price: sorted[0].price,
          volumeUsd: totalVol,
          pattern: 'LAYER_STACK',
          confidence: 65,
          timestamp: Date.now(),
          details: `Detected ${targetWalls.length} uniformly spaced walls — possible layering spoof`,
        };
        this.emitAlert(alert);
      }
    }
  }

  private emitAlert(alert: SpoofingAlert): void {
    const duplicate = this.spoofAlerts.some(
      a => a.wallId === alert.wallId && (Date.now() - a.timestamp) < 5 * 60 * 1000
    );
    if (duplicate) return;

    this.spoofAlerts.push(alert);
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

  private cleanupOldEntries(): void {
    const cutoff = Date.now() - this.config.detectionWindowMs;
    for (const [key, entry] of this.wallHistory.entries()) {
      if (entry.lastSeenAt < cutoff) {
        this.wallHistory.delete(key);
      }
    }
  }
}
