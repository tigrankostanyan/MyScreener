import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { LocalOrderBook } from '../connectors/LocalOrderBook.js';
import { formatPriceKey } from './priceKey.js';
import { WallEngine } from './WallEngine.js';
import { SpoofingDetector } from './SpoofingDetector.js';
import { MarketStateService } from '../market-data/MarketStateService.js';
import type { MarketTicker, OrderBookSnapshot, Trade } from '../../types/index.js';

function makeTicker(overrides: Partial<MarketTicker> = {}): MarketTicker {
  return {
    symbol: 'BTCUSDT',
    baseAsset: 'BTC',
    quoteAsset: 'USDT',
    exchange: 'BINANCE',
    marketType: 'FUTURES',
    category: 'CRYPTO',
    lastPrice: 100_000,
    markPrice: 100_000,
    percentageChange: 1.2,
    changesByTimeframe: {},
    volumeUsd: 500_000_000, // dynamic threshold = $500,000
    volume24h: 5000,
    high24h: 101_000,
    low24h: 99_000,
    atr: 500,
    timestamp: Date.now(),
    isLive: true,
    ...overrides,
  };
}

describe('1. LocalOrderBook (deep diff-depth + sequence sync)', () => {
  it('syncs Binance Futures REST snapshot + buffered diffs and covers >2.5% depth', () => {
    const book = new LocalOrderBook('BINANCE', 'FUTURES', 'BTCUSDT', {
      maxDistancePercent: 6,
      maxEmitLevels: 500,
      emitThrottleMs: 0,
    });

    // Buffer a diff before REST snapshot arrives
    const r1 = book.applyBinanceDiff(100, 105, 99, [['98000', '15']], [['102000', '20']], Date.now());
    assert.equal(r1, 'BUFFERED');

    // Apply REST snapshot with lastUpdateId=102 spanning 2.5% away from $100,000
    const restBids: [string, string][] = [];
    const restAsks: [string, string][] = [];
    for (let i = 1; i <= 300; i++) {
      restBids.push([(100_000 - i * 10).toFixed(1), '0.5']); // down to 97,000 (-3%)
      restAsks.push([(100_000 + i * 10).toFixed(1), '0.5']); // up to 103,000 (+3%)
    }
    const ok = book.applyBinanceRestSnapshot(restBids, restAsks, 102, Date.now());
    assert.equal(ok, true);
    assert.equal(book.isSynced(), true);

    // Apply next contiguous diff (pu=105)
    const r2 = book.applyBinanceDiff(106, 110, 105, [['98000', '25'], ['99990', '0']], [['102000', '30']], Date.now());
    assert.equal(r2, 'OK');

    const snap = book.buildSnapshot(true);
    assert.ok(snap);
    assert.ok(snap.bids.length >= 250, `Expected deep bids >= 250, got ${snap.bids.length}`);
    // Verify the wall at 98,000 (-2% from 100k) was updated to 25 BTC
    const bidAt98k = snap.bids.find((l) => l.price === 98_000);
    assert.ok(bidAt98k);
    assert.equal(bidAt98k.amount, 25);
    assert.equal(bidAt98k.usdVolume, 2_450_000);
    // Verify deleted level (qty=0) is gone
    assert.equal(snap.bids.find((l) => l.price === 99_990), undefined);

    // Sequence gap triggers RESYNC_NEEDED
    const r3 = book.applyBinanceDiff(200, 205, 199, [['98000', '1']], [], Date.now());
    assert.equal(r3, 'RESYNC_NEEDED');
    assert.equal(book.isSynced(), false);
  });

  it('applies Bybit/OKX snapshot + incremental delta without wiping book', () => {
    const book = new LocalOrderBook('BYBIT', 'FUTURES', 'ETHUSDT', { emitThrottleMs: 0 });
    book.applySnapshot([['3000', '10'], ['2950', '50']], [['3001', '10'], ['3050', '60']], 1);
    book.applyDelta([['2950', '80'], ['3000', '0']], [['3050', '90']], 2);

    const snap = book.buildSnapshot(true);
    assert.ok(snap);
    assert.equal(snap.bids.length, 1);
    assert.equal(snap.bids[0].price, 2950);
    assert.equal(snap.bids[0].amount, 80);
    assert.equal(snap.asks.length, 2);
    assert.equal(snap.asks[1].amount, 90);
  });
});

describe('2. Low-priced coin wall keys (PEPE)', () => {
  beforeEach(() => {
    WallEngine.getInstance().reset();
    SpoofingDetector.getInstance().reset();
  });

  it('keeps two distinct walls on PEPE (0.00001230 vs 0.00001250) separate', async () => {
    assert.notEqual(formatPriceKey(0.0000123), formatPriceKey(0.0000125));
    assert.notEqual(formatPriceKey(0.00001230), formatPriceKey(0.00001235));

    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    wallEngine.setConfig({ minVolumeUsd: 100_000, minDurationSeconds: 0, dynamicThreshold: false, priceClusterPercent: 0.05 });

    await marketState.updateTicker(
      makeTicker({
        symbol: 'PEPEUSDT',
        baseAsset: 'PEPE',
        lastPrice: 0.0000126,
        markPrice: 0.0000126,
        volumeUsd: 50_000_000,
      })
    );

    const ob: OrderBookSnapshot = {
      symbol: 'PEPEUSDT',
      exchange: 'BINANCE',
      marketType: 'FUTURES',
      bids: [
        { price: 0.0000125, amount: 20_000_000_000, usdVolume: 250_000 },
        { price: 0.0000123, amount: 20_000_000_000, usdVolume: 246_000 },
      ],
      asks: [],
      spread: 0,
      spreadPercent: 0,
      timestamp: Date.now(),
    };

    await wallEngine.processOrderBook(ob);
    const walls = wallEngine.getActiveWalls('PEPEUSDT', 'FUTURES');
    assert.equal(walls.length, 2, `Expected 2 distinct PEPE walls, got ${walls.length}`);
  });
});

describe('3. Sliding window clustering (no cluster boundary splits)', () => {
  beforeEach(() => {
    WallEngine.getInstance().reset();
    SpoofingDetector.getInstance().reset();
  });

  it('detects a $300k wall split $150k + $150k across any cluster boundary', async () => {
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    wallEngine.setConfig({
      minVolumeUsd: 250_000,
      minDurationSeconds: 0,
      dynamicThreshold: false,
      priceClusterPercent: 0.05, // $0.05 window at $100
    });

    await marketState.updateTicker(
      makeTicker({
        symbol: 'SOLUSDT',
        baseAsset: 'SOL',
        lastPrice: 100.0,
        markPrice: 100.0,
      })
    );

    // 99.974 and 99.976 straddle the fixed-grid 99.975 boundary (0.002% apart, well inside 0.05%)
    const ob: OrderBookSnapshot = {
      symbol: 'SOLUSDT',
      exchange: 'BINANCE',
      marketType: 'FUTURES',
      bids: [
        { price: 99.976, amount: 1500.36, usdVolume: 150_000 },
        { price: 99.974, amount: 1500.39, usdVolume: 150_000 },
      ],
      asks: [],
      spread: 0.01,
      spreadPercent: 0.01,
      timestamp: Date.now(),
    };

    await wallEngine.processOrderBook(ob);
    const walls = wallEngine.getActiveWalls('SOLUSDT', 'FUTURES');
    assert.equal(walls.length, 1, 'Split $150k + $150k wall should be detected as 1 $300k wall');
    assert.equal(walls[0].volumeUsd, 300_000);
  });

  it('applies hysteresis so an active wall dipping slightly below entry threshold does not flicker', async () => {
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    wallEngine.setConfig({
      minVolumeUsd: 250_000,
      minDurationSeconds: 0,
      dynamicThreshold: false,
      hysteresisExitRatio: 0.75, // stays alive down to $187.5k
    });

    await marketState.updateTicker(makeTicker({ symbol: 'ETHUSDT', baseAsset: 'ETH', lastPrice: 3000, markPrice: 3000 }));

    await wallEngine.processOrderBook({
      symbol: 'ETHUSDT',
      exchange: 'BINANCE',
      marketType: 'FUTURES',
      bids: [{ price: 2990, amount: 90, usdVolume: 269_100 }],
      asks: [],
      spread: 0.1,
      spreadPercent: 0.003,
      timestamp: Date.now(),
    });

    let walls = wallEngine.getActiveWalls('ETHUSDT', 'FUTURES');
    assert.equal(walls.length, 1);
    const firstSeen = walls[0].firstSeenAt;

    // Dip to $210k (< $250k entry, > $187.5k exit) -> must remain alive with same firstSeenAt
    await wallEngine.processOrderBook({
      symbol: 'ETHUSDT',
      exchange: 'BINANCE',
      marketType: 'FUTURES',
      bids: [{ price: 2990, amount: 70.23, usdVolume: 210_000 }],
      asks: [],
      spread: 0.1,
      spreadPercent: 0.003,
      timestamp: Date.now(),
    });

    walls = wallEngine.getActiveWalls('ETHUSDT', 'FUTURES');
    assert.equal(walls.length, 1);
    assert.equal(walls[0].firstSeenAt, firstSeen);
    assert.equal(walls[0].volumeUsd, 210_000);
  });
});

describe('4. SpoofingDetector RAPID_CANCEL & dynamic threshold alignment', () => {
  beforeEach(() => {
    WallEngine.getInstance().reset();
    SpoofingDetector.getInstance().reset();
  });

  it('triggers RAPID_CANCEL after 3 rapid pulls even with 4s expiry delay and $120k dynamic wall', () => {
    const detector = SpoofingDetector.getInstance();
    const alerts: string[] = [];
    detector.onSpoofAlert((a) => alerts.push(a.pattern));

    const now = Date.now();
    for (let i = 0; i < 3; i++) {
      // Wall lived only 1.2s (lastSeenAt - firstSeenAt = 1200ms),
      // even though REMOVED is emitted 4s later at `now`!
      const wall = {
        id: `w_${i}`,
        symbol: 'AVAXUSDT',
        exchange: 'BINANCE' as const,
        marketType: 'FUTURES' as const,
        side: 'BID' as const,
        price: 35.5,
        volumeAmount: 3380,
        volumeUsd: 120_000, // below old hardcoded $500k cap!
        referencePrice: 35.6,
        distancePercent: 0.28,
        firstSeenAt: now - 5200,
        lastSeenAt: now - 4000, // active lifetime = 1.2s < 5s!
        durationSeconds: 1,
        state: 'FORMING' as const,
        initialVolumeUsd: 120_000,
        peakVolumeUsd: 120_000,
        remainingVolumeUsd: 120_000,
        isAggregated: false,
        createdAt: now - 5200,
        updatedAt: now,
      };
      detector.processWallEvent(wall, 'FORMING', 100_000);
      detector.processWallEvent({ ...wall, state: 'REMOVED' }, 'REMOVED', 100_000);
    }

    assert.ok(alerts.includes('RAPID_CANCEL'), `Expected RAPID_CANCEL in [${alerts.join(', ')}]`);
    assert.ok(alerts.includes('REAPPEARING'), `Expected REAPPEARING in [${alerts.join(', ')}]`);
  });
});

describe('5. FILLED vs REMOVED classification under high-frequency BTC trade flow', () => {
  beforeEach(() => {
    WallEngine.getInstance().reset();
    SpoofingDetector.getInstance().reset();
  });

  it('classifies wall as FILLED even after 1,000+ subsequent trades roll past old 300-trade cap', async () => {
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    wallEngine.setConfig({ minVolumeUsd: 250_000, minDurationSeconds: 0, dynamicThreshold: false });

    await marketState.updateTicker(makeTicker({ symbol: 'BTCUSDT', lastPrice: 100_000, markPrice: 100_000 }));

    await wallEngine.processOrderBook({
      symbol: 'BTCUSDT',
      exchange: 'BINANCE',
      marketType: 'FUTURES',
      bids: [{ price: 99_900, amount: 3, usdVolume: 299_700 }],
      asks: [],
      spread: 0.1,
      spreadPercent: 0.0001,
      timestamp: Date.now(),
    });

    const events: string[] = [];
    wallEngine.onWallEvent((w, ev) => {
      if (w.symbol === 'BTCUSDT') events.push(ev);
    });

    // Execute trades eating the $300k wall at 99,900
    const tradeTs = Date.now();
    const eatTrade: Trade = {
      id: 't_eat',
      symbol: 'BTCUSDT',
      exchange: 'BINANCE',
      marketType: 'FUTURES',
      price: 99_900,
      amount: 2.5,
      usdVolume: 249_750,
      side: 'SELL',
      timestamp: tradeTs,
    };
    wallEngine.processTrade(eatTrade);
    await marketState.addTrade(eatTrade);

    // Flood 1,000 unrelated trades at another price (would have evicted eatTrade from old 300-item buffer)
    for (let i = 0; i < 1000; i++) {
      const noise: Trade = {
        id: `t_noise_${i}`,
        symbol: 'BTCUSDT',
        exchange: 'BINANCE',
        marketType: 'FUTURES',
        price: 100_050,
        amount: 0.01,
        usdVolume: 1000.5,
        side: 'BUY',
        timestamp: tradeTs + i + 1,
      };
      wallEngine.processTrade(noise);
      await marketState.addTrade(noise);
    }

    // Expire the wall (maxAgeMs=0 forces immediate expiry check)
    await wallEngine.scanExpiredWalls(0);

    assert.ok(events.includes('FILLED'), `Expected wall to be classified as FILLED, got [${events.join(', ')}]`);
  });

  it('computes Wall Quality Score and boosts score on cross-venue confirmation', async () => {
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    wallEngine.setConfig({ minVolumeUsd: 250_000, minDurationSeconds: 0, dynamicThreshold: false });

    await marketState.updateTicker(makeTicker({ exchange: 'BINANCE', symbol: 'BTCUSDT', lastPrice: 100_000, markPrice: 100_000 }));
    await marketState.updateTicker(makeTicker({ exchange: 'BYBIT', symbol: 'BTCUSDT', lastPrice: 100_000, markPrice: 100_000 }));

    await wallEngine.processOrderBook({
      symbol: 'BTCUSDT',
      exchange: 'BINANCE',
      marketType: 'FUTURES',
      bids: [{ price: 99_800, amount: 5, usdVolume: 499_000 }],
      asks: [],
      spread: 0.1,
      spreadPercent: 0.0001,
      timestamp: Date.now(),
    });

    const singleVenueScore = wallEngine.getActiveWalls('BTCUSDT', 'FUTURES')[0].qualityScore!;
    assert.ok(singleVenueScore > 0 && singleVenueScore <= 100);

    // Now BYBIT also has a bid wall at 99,810 (within 0.3%)
    await wallEngine.processOrderBook({
      symbol: 'BTCUSDT',
      exchange: 'BYBIT',
      marketType: 'FUTURES',
      bids: [{ price: 99_810, amount: 5, usdVolume: 499_050 }],
      asks: [],
      spread: 0.1,
      spreadPercent: 0.0001,
      timestamp: Date.now(),
    });

    const bybitWall = wallEngine.getActiveWalls('BTCUSDT', 'FUTURES').find((w) => w.exchange === 'BYBIT')!;
    assert.equal(bybitWall.crossVenueCount, 1);
    assert.ok(bybitWall.qualityScore! > singleVenueScore, 'Cross-venue confirmation should increase qualityScore');
  });
});
