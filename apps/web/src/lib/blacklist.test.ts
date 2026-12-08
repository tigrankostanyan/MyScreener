import { describe, expect, it } from 'vitest';
import type { BlacklistEntry } from '@/types/index';
import { isSymbolBlacklisted } from './blacklist';

const entry = (partial: Partial<BlacklistEntry>): BlacklistEntry => ({
  id: 'bl-1',
  reason: 'test',
  addedAt: Date.now(),
  ...partial,
});

describe('isSymbolBlacklisted', () => {
  it('returns false when blacklist is empty', () => {
    expect(isSymbolBlacklisted({ symbol: 'BTCUSDT', baseAsset: 'BTC', exchange: 'BINANCE' }, [])).toBe(false);
  });

  it('matches exact symbol and baseAsset case-insensitively', () => {
    const bl = [entry({ symbol: 'PEPE' })];
    expect(isSymbolBlacklisted({ symbol: 'PEPEUSDT', baseAsset: 'PEPE', exchange: 'BINANCE' }, bl)).toBe(true);
    expect(isSymbolBlacklisted({ symbol: 'PEPE-USDT-SWAP', exchange: 'OKX' }, bl)).toBe(true);
    expect(isSymbolBlacklisted({ symbol: 'BTCUSDT', baseAsset: 'BTC', exchange: 'BINANCE' }, bl)).toBe(false);
  });

  it('respects exchange scoping when specified', () => {
    const bl = [entry({ symbol: 'DOGEUSDT', exchange: 'MEXC' })];
    expect(isSymbolBlacklisted({ symbol: 'DOGEUSDT', baseAsset: 'DOGE', exchange: 'MEXC' }, bl)).toBe(true);
    expect(isSymbolBlacklisted({ symbol: 'DOGEUSDT', baseAsset: 'DOGE', exchange: 'BINANCE' }, bl)).toBe(false);
  });

  it('supports exchange-wide blacklist entries without symbol', () => {
    const bl = [entry({ exchange: 'GATE' })];
    expect(isSymbolBlacklisted({ symbol: 'ETHUSDT', baseAsset: 'ETH', exchange: 'GATE' }, bl)).toBe(true);
    expect(isSymbolBlacklisted({ symbol: 'ETHUSDT', baseAsset: 'ETH', exchange: 'BYBIT' }, bl)).toBe(false);
  });
});
