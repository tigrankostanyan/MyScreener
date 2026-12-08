import { describe, expect, it } from 'vitest';
import { parseNormalizedAssetAndMultiplier } from './ArbitrageView';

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
