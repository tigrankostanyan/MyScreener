import { describe, it, expect } from 'vitest';
import { computeCommonVenueBases, normalizeBaseAsset } from './venueFilter';
import type { ExchangeId, MarketType } from '@/types/index';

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
});
