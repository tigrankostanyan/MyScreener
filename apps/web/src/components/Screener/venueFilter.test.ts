import { describe, it, expect } from 'vitest';
import { computeCommonVenueBases, normalizeBaseAsset } from './venueFilter';
import { filterAndSortTickers } from './filterAndSortTickers';
import { DEFAULT_SCREENER_FILTERS } from '@/lib/constants';
import type { ExchangeId, MarketTicker, MarketType } from '@/types/index';

interface MiniTicker {
  exchange: ExchangeId;
  marketType: MarketType;
  symbol: string;
  baseAsset: string;
}

describe('venueFilter (cross-venue overlap)', () => {
  it('normalizes multiplier prefixes and quote suffixes while preserving 1INCH', () => {
    expect(normalizeBaseAsset({ baseAsset: '1000PEPE', symbol: '1000PEPEUSDT' })).toBe('PEPE');
    expect(normalizeBaseAsset({ baseAsset: '1MBABYDOGE', symbol: '1MBABYDOGEUSDT' })).toBe('BABYDOGE');
    expect(normalizeBaseAsset({ baseAsset: '1INCH', symbol: '1INCHUSDT' })).toBe('1INCH');
    expect(normalizeBaseAsset({ baseAsset: 'XBT', symbol: 'XBT-USDT' })).toBe('BTC');
    expect(normalizeBaseAsset({ baseAsset: 'BTC', symbol: 'BTC-USDT' })).toBe('BTC');
  });

  it('intersects Binance Futures and KuCoin Spot coins accurately', () => {
    const tickers: MiniTicker[] = [
      { exchange: 'BINANCE', marketType: 'FUTURES', symbol: 'BTCUSDT', baseAsset: 'BTC' },
      { exchange: 'KUCOIN', marketType: 'SPOT', symbol: 'BTC-USDT', baseAsset: 'BTC' },
      { exchange: 'BINANCE', marketType: 'FUTURES', symbol: '1000PEPEUSDT', baseAsset: '1000PEPE' },
      { exchange: 'KUCOIN', marketType: 'SPOT', symbol: 'PEPE-USDT', baseAsset: 'PEPE' },
      { exchange: 'BINANCE', marketType: 'FUTURES', symbol: 'ONLYBINUSDT', baseAsset: 'ONLYBIN' },
      { exchange: 'KUCOIN', marketType: 'SPOT', symbol: 'ONLYKC-USDT', baseAsset: 'ONLYKC' },
      { exchange: 'BINANCE', marketType: 'SPOT', symbol: 'SPOTONLYUSDT', baseAsset: 'SPOTONLY' },
      { exchange: 'KUCOIN', marketType: 'SPOT', symbol: 'SPOTONLY-USDT', baseAsset: 'SPOTONLY' },
    ];

    const common = computeCommonVenueBases(tickers, [
      { exchange: 'BINANCE', marketType: 'FUTURES' },
      { exchange: 'KUCOIN', marketType: 'SPOT' },
    ]);

    expect(Array.from(common).sort()).toEqual(['BTC', 'PEPE']);
  });

  it('excludes only the specified venue (e.g. Gate Futures without Binance Spot, keeping Binance Futures-only coins)', () => {
    const makeTicker = (exchange: ExchangeId, marketType: MarketType, symbol: string, baseAsset: string): MarketTicker => ({
      symbol,
      baseAsset,
      quoteAsset: 'USDT',
      exchange,
      marketType,
      category: 'CRYPTO',
      lastPrice: 1,
      percentageChange: 5,
      changesByTimeframe: { '5m': 5, '1d': 5 },
      volumeUsd: 1_000_000,
      volume24h: 1_000_000,
      high24h: 1.1,
      low24h: 0.9,
      timestamp: Date.now(),
      isLive: true,
    });

    const tickers: MarketTicker[] = [
      // BTC: on Gate Futures + Binance Spot + Binance Futures -> should be EXCLUDED (on Binance Spot)
      makeTicker('GATE', 'FUTURES', 'BTC_USDT', 'BTC'),
      makeTicker('BINANCE', 'SPOT', 'BTCUSDT', 'BTC'),
      makeTicker('BINANCE', 'FUTURES', 'BTCUSDT', 'BTC'),
      // FUTONLY: on Gate Futures + Binance Futures (NOT Binance Spot) -> should be KEPT
      makeTicker('GATE', 'FUTURES', 'FUTONLY_USDT', 'FUTONLY'),
      makeTicker('BINANCE', 'FUTURES', 'FUTONLYUSDT', 'FUTONLY'),
      // GATEONLY: on Gate Futures only -> should be KEPT
      makeTicker('GATE', 'FUTURES', 'GATEONLY_USDT', 'GATEONLY'),
    ];

    const result = filterAndSortTickers(
      tickers,
      {
        ...DEFAULT_SCREENER_FILTERS,
        requiredVenues: [{ exchange: 'GATE', marketType: 'FUTURES' }],
        excludedVenues: [{ exchange: 'BINANCE', marketType: 'SPOT' }],
        excludeBaseAcrossVenues: true,
      },
      new Set(),
      [],
    );

    expect(result.map((t) => t.baseAsset).sort()).toEqual(['FUTONLY', 'GATEONLY']);
  });
});
