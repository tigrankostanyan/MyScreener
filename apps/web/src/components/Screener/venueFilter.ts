import type { MarketTicker, VenueFilter } from '@/types/index';

const normalizedBaseCache = new Map<string, string>();

export function normalizeBaseAsset(t: Pick<MarketTicker, 'baseAsset' | 'symbol'>): string {
  const input = t.baseAsset || t.symbol || '';
  const cached = normalizedBaseCache.get(input);
  if (cached !== undefined) return cached;

  let raw = input.toUpperCase().trim();
  raw =
    raw.replace(
      /(-USDT-SWAP|-USD-SWAP|-SWAP|-PERP|_PERP|PERP|_USDT|-USDT|_USDC|-USDC|-USD|_USD|USDT|USDC|FDUSD|USD1)$/i,
      '',
    ) || raw;
  raw = raw.replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, '');
  if (raw === 'XBT') raw = 'BTC';

  if (normalizedBaseCache.size > 15_000) normalizedBaseCache.clear();
  normalizedBaseCache.set(input, raw);
  return raw;
}

export function computeCommonVenueBases(
  tickers: ReadonlyArray<Pick<MarketTicker, 'exchange' | 'marketType' | 'baseAsset' | 'symbol'>>,
  requiredVenues: ReadonlyArray<VenueFilter>,
): Set<string> {
  const basesByVenue = new Map<string, Set<string>>();
  for (const v of requiredVenues) {
    basesByVenue.set(`${v.exchange}:${v.marketType}`, new Set<string>());
  }
  for (let i = 0; i < tickers.length; i++) {
    const t = tickers[i];
    const bucket = basesByVenue.get(`${t.exchange}:${t.marketType}`);
    if (bucket) {
      bucket.add(normalizeBaseAsset(t));
    }
  }
  const sets = Array.from(basesByVenue.values());
  const common = new Set<string>();
  if (sets.length === 0) return common;
  const [first, ...rest] = sets;
  first.forEach((base) => {
    if (rest.every((s) => s.has(base))) {
      common.add(base);
    }
  });
  return common;
}
