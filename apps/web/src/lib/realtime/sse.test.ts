import { describe, it, expect } from 'vitest';
import type { MarketTicker } from '@/types/index';
import { tickerKey, buildTickerMap, applyTickersDelta, type TickersDelta } from './sse';

function makeTicker(over: Partial<MarketTicker> = {}): MarketTicker {
  return {
    symbol: 'BTCUSDT',
    baseAsset: 'BTC',
    quoteAsset: 'USDT',
    exchange: 'BINANCE',
    marketType: 'SPOT',
    category: 'CRYPTO',
    lastPrice: 65000,
    percentageChange: 0,
    changesByTimeframe: {},
    volumeUsd: 0,
    volume24h: 0,
    high24h: 65000,
    low24h: 65000,
    timestamp: 1,
    isLive: true,
    ...over,
  };
}

describe('tickerKey', () => {
  it('joins exchange, market type and uppercase symbol', () => {
    expect(tickerKey({ exchange: 'binance', marketType: 'spot', symbol: 'btcusdt' })).toBe('binance|spot|BTCUSDT');
  });

  it('matches the server key format for HYPERLIQUID futures', () => {
    expect(tickerKey({ exchange: 'HYPERLIQUID', marketType: 'FUTURES', symbol: 'BTC' })).toBe('HYPERLIQUID|FUTURES|BTC');
  });
});

describe('buildTickerMap', () => {
  it('indexes tickers by identity key', () => {
    const map = buildTickerMap([
      makeTicker({ symbol: 'BTCUSDT' }),
      makeTicker({ symbol: 'ETHUSDT', lastPrice: 3000 }),
    ]);
    expect(map.size).toBe(2);
    expect(map.get('BINANCE|SPOT|BTCUSDT')?.lastPrice).toBe(65000);
    expect(map.get('BINANCE|SPOT|ETHUSDT')?.lastPrice).toBe(3000);
  });

  it('dedupes the same instrument across exchanges', () => {
    const map = buildTickerMap([
      makeTicker({ symbol: 'BTCUSDT' }),
      makeTicker({ symbol: 'BTCUSDT', exchange: 'BYBIT' }),
    ]);
    expect(map.size).toBe(2);
  });
});

describe('applyTickersDelta', () => {
  it('upserts updated tickers and removes delisted ones', () => {
    const map = buildTickerMap([
      makeTicker({ symbol: 'BTCUSDT' }),
      makeTicker({ symbol: 'ETHUSDT', lastPrice: 3000 }),
    ]);

    const delta: TickersDelta = {
      updated: [makeTicker({ symbol: 'BTCUSDT', lastPrice: 65100 })],
      removed: [{ symbol: 'ethusdt', exchange: 'BINANCE', marketType: 'SPOT' }],
    };

    applyTickersDelta(map, delta);

    expect(map.size).toBe(1);
    expect(map.get('BINANCE|SPOT|BTCUSDT')?.lastPrice).toBe(65100);
    expect(map.get('BINANCE|SPOT|ETHUSDT')).toBeUndefined();
  });

  it('is a no-op on an empty frame', () => {
    const map = buildTickerMap([makeTicker()]);
    applyTickersDelta(map, { updated: [], removed: [] });
    expect(map.size).toBe(1);
  });

  it('ignores removed identities that are not present', () => {
    const map = buildTickerMap([makeTicker()]);
    applyTickersDelta(map, { updated: [], removed: [{ symbol: 'XRPUSDT', exchange: 'BINANCE', marketType: 'SPOT' }] });
    expect(map.size).toBe(1);
  });
});
