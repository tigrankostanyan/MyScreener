import { describe, it, expect } from 'vitest';
import { filterAndSortTickers } from './filterAndSortTickers';
import { DEFAULT_SCREENER_FILTERS } from '@/lib/constants';
import type { MarketTicker, ScreenerFilters } from '@/types/index';

function mk(i: number, over: Partial<MarketTicker> = {}): MarketTicker {
  const ex = ['BINANCE', 'BYBIT', 'OKX', 'GATEIO'][i % 4];
  return {
    symbol: `C${i}USDT`,
    baseAsset: `C${i}`,
    quoteAsset: 'USDT',
    exchange: ex,
    marketType: i % 2 ? 'SPOT' : 'FUTURES',
    category: 'CRYPTO',
    lastPrice: 1 + (i % 100),
    percentageChange: (i % 21) - 10,
    volumeUsd: 1_000_000 + i,
    changesByTimeframe: { '5m': ((i % 41) - 20) / 4 },
    volumesByTimeframe: { '5m': (1_000_000 + i) * (300_000 / 86_400_000) * (1 + (i % 5)) },
    ...over,
  } as unknown as MarketTicker;
}

const base = (o: Partial<ScreenerFilters>): ScreenerFilters => ({ ...DEFAULT_SCREENER_FILTERS, requiredVenues: [], ...o });

describe('filterAndSortTickers', () => {
  const tickers = Array.from({ length: 30_000 }, (_, i) => mk(i));

  it('volume spike uses the selected timeframe vs 24h pace', () => {
    const res = filterAndSortTickers(
      tickers,
      base({ volumeSpikeMinPercent: 300, volumeSpikeTimeframe: '5m', changeMin: undefined }),
      new Set(),
      [],
    );
    expect(res.length).toBeGreaterThan(0);
    for (const t of res) {
      const baseline = t.volumeUsd * (300_000 / 86_400_000);
      expect((t.volumesByTimeframe!['5m']! / baseline - 1) * 100).toBeGreaterThanOrEqual(300 - 1e-6);
    }
  });

  it('filters 30k tickers within a few ms', () => {
    const f = base({ changeMin: 1, volumeSpikeMinPercent: 100, volumeMinUsd: 500_000, priceMin: 2 });
    filterAndSortTickers(tickers, f, new Set(), []);
    const t0 = performance.now();
    for (let i = 0; i < 10; i++) filterAndSortTickers(tickers, f, new Set(), []);
    const avg = (performance.now() - t0) / 10;
    console.log(`avg filter+sort: ${avg.toFixed(1)}ms for ${tickers.length} tickers`);
    expect(avg).toBeLessThan(100);
  });

  it('always places missing numeric values (e.g. undefined fundingRate) at the bottom', () => {
    const sample = [
      mk(1, { symbol: 'POSUSDT', fundingRate: 0.0005 }),
      mk(2, { symbol: 'SPOTUSDT', fundingRate: undefined }),
      mk(3, { symbol: 'NEGUSDT', fundingRate: -0.0008 }),
    ];
    const asc = filterAndSortTickers(sample, base({ sortBy: 'fundingRate', sortOrder: 'asc' }), new Set(), []);
    expect(asc.map((t) => t.symbol)).toEqual(['NEGUSDT', 'POSUSDT', 'SPOTUSDT']);
    const desc = filterAndSortTickers(sample, base({ sortBy: 'fundingRate', sortOrder: 'desc' }), new Set(), []);
    expect(desc.map((t) => t.symbol)).toEqual(['POSUSDT', 'NEGUSDT', 'SPOTUSDT']);
  });

  it('enforces volume24hMinUsd liquidity floor independently of volumeTimeframe', () => {
    const sample = [
      mk(1, { symbol: 'LIQUIDUSDT', volumeUsd: 50_000_000, volumesByTimeframe: { '1m': 120_000 } }),
      mk(2, { symbol: 'SHITCOINUSDT', volumeUsd: 2_000_000, volumesByTimeframe: { '1m': 150_000 } }),
    ];
    const res = filterAndSortTickers(
      sample,
      base({ volumeTimeframe: '1m', volume24hMinUsd: 20_000_000, volumeMinUsd: 50_000 }),
      new Set(),
      [],
    );
    expect(res.map((t) => t.symbol)).toEqual(['LIQUIDUSDT']);
  });
});
