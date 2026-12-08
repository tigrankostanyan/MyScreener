import { describe, it, expect } from 'vitest';
import {
  formatPrice,
  formatPriceMin,
  formatUsd,
  formatUsdPrice,
  formatCompact,
  formatUsdCompact,
  formatVolume,
  formatPercent,
  formatSignedPercent,
  formatAmount,
  formatCompactPrice,
} from './format';

describe('formatPrice', () => {
  it('keeps raw precision for values below 1', () => {
    expect(formatPrice(0.00001234)).toBe('0.00001234');
    expect(formatPrice(0.5)).toBe('0.5');
  });

  it('uses 2 decimals for values >= 1', () => {
    expect(formatPrice(999.99)).toBe('999.99');
    expect(formatPrice(5)).toBe('5.00');
  });
});

describe('formatPriceMin / formatUsd', () => {
  it('always shows 2 decimals with grouping', () => {
    expect(formatPriceMin(5)).toBe('5.00');
    expect(formatPriceMin(0.5)).toBe('0.50');
  });

  it('prefixes USD', () => {
    expect(formatUsd(5)).toBe('$5.00');
    expect(formatUsd(0.5)).toBe('$0.50');
  });

  it('preserves precision for sub-dollar values', () => {
    expect(formatUsdPrice(0.00001234)).toBe('$0.00001234');
  });
});

describe('formatCompact', () => {
  it('scales billions, millions and thousands', () => {
    expect(formatCompact(1_234_567_890)).toBe('1.2B');
    expect(formatCompact(340_500_000)).toBe('340.5M');
    expect(formatCompact(45_000)).toBe('45.0k');
  });

  it('honours the digits parameter', () => {
    expect(formatCompact(1_234_567_890, 2)).toBe('1.23B');
  });

  it('returns the raw number for small magnitudes', () => {
    expect(formatCompact(123)).toBe('123');
  });

  it('prepends $ via formatUsdCompact', () => {
    expect(formatUsdCompact(1_200_000)).toBe('$1.2M');
  });
});

describe('formatVolume', () => {
  it('scales large volumes', () => {
    expect(formatVolume(1_250_000_000)).toBe('1.25B');
    expect(formatVolume(340_500_000)).toBe('340.50M');
  });

  it('returns the raw number for small volumes', () => {
    expect(formatVolume(123)).toBe('123');
  });
});

describe('formatPercent', () => {
  it('formats plain percentages', () => {
    expect(formatPercent(1.25)).toBe('1.25%');
  });

  it('optionally signs non-negative values', () => {
    expect(formatPercent(1.25, 2, true)).toBe('+1.25%');
    expect(formatPercent(0, 2, true)).toBe('+0.00%');
  });

  it('always signs negative values via formatSignedPercent', () => {
    expect(formatSignedPercent(-0.5)).toBe('-0.50%');
  });
});

describe('formatAmount / formatCompactPrice', () => {
  it('rounds amounts to a fixed precision', () => {
    expect(formatAmount(1.23456, 3)).toBe('1.235');
  });

  it('compacts prices >= 1000', () => {
    expect(formatCompactPrice(12_500)).toBe('12.5k');
    expect(formatCompactPrice(999)).toBe('999');
  });
});
