import { describe, expect, it } from 'vitest';
import type { MarketTicker } from '@/types/index';
import { getTickerKey, pinHoveredTicker } from './hoverPin';

function makeTicker(symbol: string, lastPrice = 100): MarketTicker {
  return {
    symbol,
    baseAsset: symbol.replace(/USDT$/, ''),
    quoteAsset: 'USDT',
    exchange: 'BINANCE',
    marketType: 'FUTURES',
    category: 'CRYPTO',
    lastPrice,
    percentageChange: 1,
    changesByTimeframe: { '5m': 1, '1h': 1, '1d': 1 },
    volumeUsd: 1_000_000,
    volume24h: 10_000,
    high24h: 105,
    low24h: 95,
    timestamp: Date.now(),
    isLive: true,
  };
}

describe('pinHoveredTicker', () => {
  it('returns filteredTickers untouched when nothing is hovered', () => {
    const list = [makeTicker('BTCUSDT'), makeTicker('ETHUSDT')];
    expect(pinHoveredTicker(list, list, null)).toBe(list);
  });

  it('keeps a coin that dropped out of filters at its original index with live data', () => {
    const btc = makeTicker('BTCUSDT', 60000);
    const eth = makeTicker('ETHUSDT', 3000);
    const solOld = makeTicker('SOLUSDT', 150);
    const solLive = makeTicker('SOLUSDT', 148.5);
    const doge = makeTicker('DOGEUSDT', 0.2);

    const filtered = [btc, eth, doge];
    const all = [btc, eth, solLive, doge];

    const result = pinHoveredTicker(filtered, all, {
      key: getTickerKey(solOld),
      index: 1,
      ticker: solOld,
    });

    expect(result.map((t) => t.symbol)).toEqual(['BTCUSDT', 'SOLUSDT', 'ETHUSDT', 'DOGEUSDT']);
    expect(result[1].lastPrice).toBe(148.5);
  });

  it('locks the hovered coin to its slot even if sorting moves it elsewhere', () => {
    const btc = makeTicker('BTCUSDT');
    const eth = makeTicker('ETHUSDT');
    const sol = makeTicker('SOLUSDT');
    const filtered = [sol, eth, btc]; // BTC dropped to index 2

    const result = pinHoveredTicker(filtered, filtered, {
      key: getTickerKey(btc),
      index: 0,
      ticker: btc,
    });

    expect(result.map((t) => t.symbol)).toEqual(['BTCUSDT', 'SOLUSDT', 'ETHUSDT']);
  });

  it('falls back to snapshot ticker if coin temporarily disappears from allTickers too', () => {
    const btc = makeTicker('BTCUSDT');
    const sol = makeTicker('SOLUSDT', 155);

    const result = pinHoveredTicker([btc], [btc], {
      key: getTickerKey(sol),
      index: 0,
      ticker: sol,
    });

    expect(result.map((t) => t.symbol)).toEqual(['SOLUSDT', 'BTCUSDT']);
    expect(result[0].lastPrice).toBe(155);
  });

  it('releases the coin if explicitly excluded/blacklisted by the user', () => {
    const btc = makeTicker('BTCUSDT');
    const sol = makeTicker('SOLUSDT');

    const result = pinHoveredTicker([btc], [btc, sol], {
      key: getTickerKey(sol),
      index: 0,
      ticker: sol,
    }, ['SOLUSDT']);

    expect(result.map((t) => t.symbol)).toEqual(['BTCUSDT']);
  });
});
