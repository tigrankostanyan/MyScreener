import { describe, expect, it } from 'vitest';
import type { MarketTicker } from '@/types/index';
import { parseNormalizedAssetAndMultiplier } from './ArbitrageView';
import {
  buildDivergingSpreadSeries,
  buildTradingViewRatioUrl,
  computeArbOpportunities,
  isBreakoutFromZeroSeries,
} from './arbitrageUtils';

describe('parseNormalizedAssetAndMultiplier', () => {
  it('parses standard spot and perp symbols', () => {
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: 'BTC', symbol: 'BTCUSDT' })).toEqual({
      base: 'BTC',
      multiplier: 1,
    });
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: '', symbol: 'ETH-USDT-SWAP' })).toEqual({
      base: 'ETH',
      multiplier: 1,
    });
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: 'XBT', symbol: 'XBTUSDT' })).toEqual({
      base: 'BTC',
      multiplier: 1,
    });
  });

  it('parses numeric and 1M multiplier prefixes', () => {
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: '1000PEPE', symbol: '1000PEPEUSDT' })).toEqual({
      base: 'PEPE',
      multiplier: 1000,
    });
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: '1000000MOG', symbol: '1000000MOGUSDT' })).toEqual({
      base: 'MOG',
      multiplier: 1_000_000,
    });
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: '1MBABYDOGE', symbol: '1MBABYDOGEUSDT' })).toEqual({
      base: 'BABYDOGE',
      multiplier: 1_000_000,
    });
  });

  it('parses Hyperliquid lowercase k-prefixed 1000x assets without breaking uppercase K coins', () => {
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: 'kPEPE', symbol: 'kPEPE' })).toEqual({
      base: 'PEPE',
      multiplier: 1000,
    });
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: 'kSHIB', symbol: 'kSHIB' })).toEqual({
      base: 'SHIB',
      multiplier: 1000,
    });
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: 'KAS', symbol: 'KASUSDT' })).toEqual({
      base: 'KAS',
      multiplier: 1,
    });
    expect(parseNormalizedAssetAndMultiplier({ baseAsset: 'KAVA', symbol: 'KAVAUSDT' })).toEqual({
      base: 'KAVA',
      multiplier: 1,
    });
  });
});

function makeTicker(overrides: Partial<MarketTicker>): MarketTicker {
  return {
    symbol: 'JCTUSDT',
    baseAsset: 'JCT',
    quoteAsset: 'USDT',
    exchange: 'BINANCE',
    marketType: 'FUTURES',
    category: 'CRYPTO',
    lastPrice: 1,
    percentageChange: 0,
    changesByTimeframe: {},
    volumeUsd: 1_000_000,
    volume24h: 1_000_000,
    high24h: 1,
    low24h: 1,
    timestamp: Date.now(),
    isLive: true,
    ...overrides,
  };
}

describe('computeArbOpportunities', () => {
  const baseParams = {
    blacklist: [],
    mode: 'ALL' as const,
    searchQuery: '',
    minSpreadStr: '0.1',
    minVolumeStr: '1000',
    buyExchange: 'ALL' as const,
    sellExchange: 'ALL' as const,
    sortBy: 'spreadPct' as const,
    sortOrder: 'desc' as const,
  };

  it('finds SPOT < FUTURES across different exchanges (e.g. Bitget Spot $1.5 -> Bybit Futures $2.0)', () => {
    const opps = computeArbOpportunities({
      ...baseParams,
      tickers: [
        makeTicker({ exchange: 'BITGET', marketType: 'SPOT', lastPrice: 1.5 }),
        makeTicker({ exchange: 'BYBIT', marketType: 'FUTURES', lastPrice: 2.0 }),
      ],
    });
    expect(opps).toHaveLength(1);
    expect(opps[0].pairType).toBe('SPOT_FUTURES');
    expect(opps[0].buy.exchange).toBe('BITGET');
    expect(opps[0].buy.marketType).toBe('SPOT');
    expect(opps[0].sell.exchange).toBe('BYBIT');
    expect(opps[0].sell.marketType).toBe('FUTURES');
    expect(opps[0].spreadPct).toBeCloseTo(33.33, 1);
  });

  it('finds FUTURES < FUTURES across exchanges (e.g. Binance Futures $1.8 -> Gate Futures $2.2)', () => {
    const opps = computeArbOpportunities({
      ...baseParams,
      tickers: [
        makeTicker({ exchange: 'BINANCE', marketType: 'FUTURES', lastPrice: 1.8 }),
        makeTicker({ exchange: 'GATE', marketType: 'FUTURES', lastPrice: 2.2 }),
      ],
    });
    expect(opps).toHaveLength(1);
    expect(opps[0].pairType).toBe('FUTURES_FUTURES');
    expect(opps[0].buy.exchange).toBe('BINANCE');
    expect(opps[0].sell.exchange).toBe('GATE');
    expect(opps[0].spreadPct).toBeCloseTo(22.22, 1);
  });

  it('ignores pairs where SPOT price is higher than FUTURES price', () => {
    const opps = computeArbOpportunities({
      ...baseParams,
      tickers: [
        makeTicker({ exchange: 'BITGET', marketType: 'SPOT', lastPrice: 2.0 }),
        makeTicker({ exchange: 'BYBIT', marketType: 'FUTURES', lastPrice: 1.5 }),
      ],
    });
    expect(opps).toHaveLength(0);
  });

  it('builds TradingView ratio URL for SELL/BUY comparison', () => {
    const url = buildTradingViewRatioUrl(
      { exchange: 'BYBIT', symbol: 'JCTUSDT', marketType: 'FUTURES' },
      { exchange: 'BINANCE', symbol: 'JCTUSDT', marketType: 'FUTURES' },
    );
    expect(url).toBe('https://www.tradingview.com/chart/?symbol=BYBIT%3AJCTUSDT.P%2FBINANCE%3AJCTUSDT.P');
  });
});

describe('buildDivergingSpreadSeries', () => {
  it('places sell exchange above 0% and buy exchange symmetrically below 0%', () => {
    const buyCandles = [
      { time: 1_700_000_000_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
      { time: 1_700_000_300_000, open: 100, high: 100, low: 100, close: 1.5, volume: 10 },
    ];
    const sellCandles = [
      { time: 1_700_000_000_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
      { time: 1_700_000_300_000, open: 100, high: 100, low: 100, close: 2.0, volume: 10 },
    ];

    const series = buildDivergingSpreadSeries({ buyCandles, sellCandles });
    expect(series).toHaveLength(2);
    // Equal prices -> both on 0% baseline
    expect(series[0].upperPct).toBe(0);
    expect(series[0].lowerPct).toBe(0);
    expect(series[0].spreadPct).toBe(0);
    // Diverged prices ($1.5 buy, $2.0 sell, mid = $1.75) -> sell goes UP, buy goes DOWN
    expect(series[1].upperPct).toBeGreaterThan(0);
    expect(series[1].lowerPct).toBeLessThan(0);
    expect(series[1].upperPct).toBeCloseTo(-series[1].lowerPct, 3);
    expect(series[1].spreadPct).toBeCloseTo(33.3333, 2);
  });

  it('normalizes 1000x multiplier contracts before computing diverging spread', () => {
    const buyCandles = [{ time: 1_700_000_000, open: 1, high: 1, low: 1, close: 0.01, volume: 10 }];
    const sellCandles = [{ time: 1_700_000_000, open: 10, high: 10, low: 10, close: 10.6, volume: 10 }];

    const series = buildDivergingSpreadSeries({
      buyCandles,
      sellCandles,
      buyMultiplier: 1,
      sellMultiplier: 1000,
    });
    expect(series).toHaveLength(1);
    expect(series[0].spreadPct).toBeCloseTo(6, 2);
    expect(series[0].upperPct).toBeGreaterThan(0);
    expect(series[0].lowerPct).toBeLessThan(0);
  });

  it('returns empty series when either exchange has no candles yet (no 1-bar stub)', () => {
    const series = buildDivergingSpreadSeries({
      buyCandles: [],
      sellCandles: [{ time: 1_700_000_000_000, open: 1, high: 1, low: 1, close: 1.5, volume: 10 }],
      timeframe: '5m',
      liveBuyUnitPrice: 1.0,
      liveSellUnitPrice: 1.5,
    });
    expect(series).toEqual([]);
  });

  it('buckets slightly offset exchange timestamps into the same timeframe bar', () => {
    const buyCandles = [
      { time: 1_700_000_100_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
      { time: 1_700_000_400_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
    ];
    const sellCandles = [
      { time: 1_700_000_102_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
      { time: 1_700_000_405_000, open: 100, high: 100, low: 100, close: 104, volume: 10 },
    ];

    const series = buildDivergingSpreadSeries({
      buyCandles,
      sellCandles,
      timeframe: '5m',
    });
    expect(series).toHaveLength(2);
    expect(series[0].upperPct).toBe(0);
    expect(series[0].lowerPct).toBe(0);
    expect(series[1].spreadPct).toBeCloseTo(4, 2);
  });

  it('does not forward-fill stale exchange prices across large gaps', () => {
    const buyCandles = [
      { time: 1_700_000_100_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
      { time: 1_700_003_700_000, open: 100, high: 100, low: 100, close: 100, volume: 10 }, // +1 hour later
    ];
    const sellCandles = [
      { time: 1_700_000_100_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
      // Missing candle at +1 hour; stale 1h-old sell candle must not pair with +1h buy candle
    ];

    const series = buildDivergingSpreadSeries({
      buyCandles,
      sellCandles,
      timeframe: '5m',
    });
    expect(series).toHaveLength(1);
  });

  it('computes flat 1.0000 ratio candles when both exchanges move identically, and captures spike wicks when one diverges', () => {
    const buyCandles = [
      { time: 1_700_000_000_000, open: 100, high: 110, low: 90, close: 100, volume: 10 },
      { time: 1_700_000_300_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
      { time: 1_700_000_600_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
    ];
    const sellCandles = [
      // Identical volatile candle on both exchanges -> flat 1.0000, zero false wick
      { time: 1_700_000_000_000, open: 100, high: 110, low: 90, close: 100, volume: 10 },
      // Upward intraday spike wick to 1.60 that closed back at 1.00
      { time: 1_700_000_300_000, open: 100, high: 160, low: 100, close: 100, volume: 10 },
      // Downward intraday spike wick to 0.25 that closed back at 1.00
      { time: 1_700_000_600_000, open: 100, high: 100, low: 25, close: 100, volume: 10 },
    ];

    const series = buildDivergingSpreadSeries({ buyCandles, sellCandles, timeframe: '5m' });
    expect(series).toHaveLength(3);
    expect(series[0]).toMatchObject({ open: 1, high: 1, low: 1, close: 1 });
    expect(series[1]).toMatchObject({ open: 1, high: 1.6, low: 1, close: 1 });
    expect(series[2]).toMatchObject({ open: 1, high: 1, low: 0.25, close: 1 });
  });
});

describe('isBreakoutFromZeroSeries', () => {
  it('detects a spike from 0% (e.g. both at $50,000 then upper spikes to $52,000)', () => {
    const series = buildDivergingSpreadSeries({
      buyCandles: [
        { time: 1_700_000_000_000, open: 50000, high: 50000, low: 50000, close: 50000, volume: 10 },
        { time: 1_700_000_300_000, open: 50000, high: 50000, low: 50000, close: 50000, volume: 10 },
        { time: 1_700_000_600_000, open: 50000, high: 50000, low: 50000, close: 50000, volume: 10 },
      ],
      sellCandles: [
        { time: 1_700_000_000_000, open: 50000, high: 50000, low: 50000, close: 50000, volume: 10 },
        { time: 1_700_000_300_000, open: 50000, high: 50000, low: 50000, close: 50000, volume: 10 },
        { time: 1_700_000_600_000, open: 50000, high: 52000, low: 50000, close: 52000, volume: 10 },
      ],
      timeframe: '5m',
    });
    expect(series[0].spreadPct).toBe(0);
    expect(series[1].spreadPct).toBe(0);
    expect(series[2].spreadPct).toBeCloseTo(4, 2);
    expect(isBreakoutFromZeroSeries(series)).toBe(true);
  });

  it('returns false when prices were permanently separated and never near 0%', () => {
    const series = buildDivergingSpreadSeries({
      buyCandles: [
        { time: 1_700_000_000_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
        { time: 1_700_000_300_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
        { time: 1_700_000_600_000, open: 100, high: 100, low: 100, close: 100, volume: 10 },
      ],
      sellCandles: [
        { time: 1_700_000_000_000, open: 175, high: 175, low: 175, close: 175, volume: 10 },
        { time: 1_700_000_300_000, open: 178, high: 178, low: 178, close: 178, volume: 10 },
        { time: 1_700_000_600_000, open: 179, high: 179, low: 179, close: 179, volume: 10 },
      ],
      timeframe: '5m',
    });
    expect(isBreakoutFromZeroSeries(series)).toBe(false);
  });
});
