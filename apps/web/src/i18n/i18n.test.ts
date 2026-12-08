import { describe, it, expect } from 'vitest';
import { translations } from './translations';
import { interpolate } from './types';

describe('i18n translations', () => {
  it('has matching non-empty Russian translations for every English key', () => {
    const enKeys = Object.keys(translations.en) as Array<keyof typeof translations.en>;
    const ruKeys = Object.keys(translations.ru) as Array<keyof typeof translations.ru>;

    expect(enKeys.length).toBeGreaterThan(200);
    expect(ruKeys.length).toBe(enKeys.length);

    for (const key of enKeys) {
      expect(typeof translations.en[key]).toBe('string');
      expect(typeof translations.ru[key]).toBe('string');
      expect(translations.en[key].trim().length, `Empty EN value for key "${key}"`).toBeGreaterThan(0);
      expect(translations.ru[key].trim().length, `Empty RU value for key "${key}"`).toBeGreaterThan(0);
    }
  });

  it('preserves interpolation placeholders between EN and RU', () => {
    const placeholderRe = /\{(\w+)\}/g;
    const enKeys = Object.keys(translations.en) as Array<keyof typeof translations.en>;

    for (const key of enKeys) {
      const enMatches = [...translations.en[key].matchAll(placeholderRe)].map((m) => m[1]).sort();
      const ruMatches = [...translations.ru[key].matchAll(placeholderRe)].map((m) => m[1]).sort();
      expect(ruMatches, `Placeholder mismatch for key "${key}"`).toEqual(enMatches);
    }
  });

  it('interpolates parameters cleanly', () => {
    expect(interpolate('Found {count} walls on {ex}', { count: 12, ex: 'Binance' })).toBe(
      'Found 12 walls on Binance',
    );
    expect(interpolate('Найдено плотностей: {count}', { count: 0 })).toBe('Найдено плотностей: 0');
  });
});
