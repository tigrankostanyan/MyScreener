import type { BlacklistEntry, ExchangeId, MarketTicker } from '@/types/index';
import { isSymbolBlacklisted } from '@/lib/blacklist';

export type ArbMode = 'ALL' | 'SPOT_FUTURES' | 'FUTURES_FUTURES';
export type ArbSortField = 'spreadPct' | 'netPct' | 'minVolumeUsd' | 'fundingDiff';

export interface ArbOpportunity {
  id: string;
  base: string;
  buy: MarketTicker;
  sell: MarketTicker;
  buyUnitPrice: number;
  sellUnitPrice: number;
  spreadPct: number;
  netPct: number;
  minVolumeUsd: number;
  fundingDiff?: number;
  pairType: 'SPOT_FUTURES' | 'FUTURES_FUTURES';
}

const USD_QUOTES = new Set(['USDT', 'USDC', 'USD', 'FDUSD', 'USD1', 'TUSD', 'USDE']);
const ESTIMATED_FEE_PCT = 0.1;

export function parseNormalizedAssetAndMultiplier(t: Pick<MarketTicker, 'baseAsset' | 'symbol'>): {
  base: string;
  multiplier: number;
} {
  const original = (t.baseAsset || t.symbol || '').trim();
  let multiplier = 1;

  let raw = original;
  if (/^k(?=[A-Z]{2,})/.test(raw)) {
    multiplier = 1000;
    raw = raw.slice(1);
  }

  raw = raw.toUpperCase();
  raw =
    raw.replace(
      /(-USDT-SWAP|-USD-SWAP|-SWAP|-PERP|_PERP|PERP|_USDT|-USDT|_USDC|-USDC|-USD|_USD|USDT|USDC|FDUSD|USD1)$/i,
      '',
    ) || raw;

  if (multiplier === 1) {
    const multMatch = raw.match(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/);
    if (multMatch) {
      const prefix = multMatch[1];
      multiplier = prefix === '1M' ? 1_000_000 : Number(prefix);
      raw = raw.slice(prefix.length);
    }
  }
  if (raw === 'XBT') raw = 'BTC';
  return { base: raw, multiplier };
}

export interface ArbFilterParams {
  tickers: MarketTicker[];
  blacklist: BlacklistEntry[];
  mode: ArbMode;
  searchQuery: string;
  minSpreadStr: string;
  minVolumeStr: string;
  buyExchange: ExchangeId | 'ALL';
  sellExchange: ExchangeId | 'ALL';
  sortBy: ArbSortField;
  sortOrder: 'asc' | 'desc';
}

export function computeArbOpportunities(params: ArbFilterParams): ArbOpportunity[] {
  const {
    tickers,
    blacklist,
    mode,
    searchQuery,
    minSpreadStr,
    minVolumeStr,
    buyExchange,
    sellExchange,
    sortBy,
    sortOrder,
  } = params;

  const minSpread = minSpreadStr !== '' && Number.isFinite(parseFloat(minSpreadStr)) ? parseFloat(minSpreadStr) : 0;
  const minVol = minVolumeStr !== '' && Number.isFinite(parseFloat(minVolumeStr)) ? parseFloat(minVolumeStr) : 0;
  const q = searchQuery.trim().toUpperCase();

  const byBase = new Map<string, Array<{ ticker: MarketTicker; unitPrice: number }>>();
  for (let i = 0; i < tickers.length; i++) {
    const t = tickers[i];
    if (t.category !== 'CRYPTO' || t.exchange === 'STOCK_EXCHANGE') continue;
    if (t.isLive === false || t.dataFreshness === 'STALE' || t.dataFreshness === 'DISCONNECTED') continue;
    if (isSymbolBlacklisted(t, blacklist)) continue;
    if (!t.lastPrice || t.lastPrice <= 0 || !Number.isFinite(t.lastPrice)) continue;
    if (t.volumeUsd < minVol) continue;
    const quote = (t.quoteAsset || 'USDT').toUpperCase();
    if (!USD_QUOTES.has(quote)) continue;

    const { base, multiplier } = parseNormalizedAssetAndMultiplier(t);
    if (!base) continue;
    if (q && !base.includes(q) && !t.symbol.toUpperCase().includes(q)) continue;

    const unitPrice = t.lastPrice / multiplier;
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) continue;

    let bucket = byBase.get(base);
    if (!bucket) {
      bucket = [];
      byBase.set(base, bucket);
    }
    bucket.push({ ticker: t, unitPrice });
  }

  const result: ArbOpportunity[] = [];
  byBase.forEach((entries, base) => {
    if (entries.length < 2) return;

    let bestOpp: ArbOpportunity | null = null;

    for (let i = 0; i < entries.length; i++) {
      const a = entries[i];
      if (buyExchange !== 'ALL' && a.ticker.exchange !== buyExchange) continue;
      for (let j = 0; j < entries.length; j++) {
        if (i === j) continue;
        const b = entries[j];
        if (sellExchange !== 'ALL' && b.ticker.exchange !== sellExchange) continue;
        if (a.ticker.exchange === b.ticker.exchange && a.ticker.marketType === b.ticker.marketType) continue;
        if (b.unitPrice <= a.unitPrice) continue;

        let pairType: ArbOpportunity['pairType'] | null = null;
        if (a.ticker.marketType === 'SPOT' && b.ticker.marketType === 'FUTURES') {
          pairType = 'SPOT_FUTURES';
        } else if (a.ticker.marketType === 'FUTURES' && b.ticker.marketType === 'FUTURES') {
          pairType = 'FUTURES_FUTURES';
        }
        if (!pairType) continue;

        if (mode !== 'ALL' && pairType !== mode) continue;

        const spreadPct = ((b.unitPrice - a.unitPrice) / a.unitPrice) * 100;
        if (spreadPct < minSpread || spreadPct > 80) continue;

        if (!bestOpp || spreadPct > bestOpp.spreadPct) {
          const fundingDiff =
            a.ticker.fundingRate !== undefined || b.ticker.fundingRate !== undefined
              ? ((b.ticker.fundingRate ?? 0) - (a.ticker.fundingRate ?? 0)) * 100
              : undefined;
          bestOpp = {
            id: `${base}:${a.ticker.exchange}:${a.ticker.marketType}->${b.ticker.exchange}:${b.ticker.marketType}`,
            base,
            buy: a.ticker,
            sell: b.ticker,
            buyUnitPrice: a.unitPrice,
            sellUnitPrice: b.unitPrice,
            spreadPct,
            netPct: spreadPct - ESTIMATED_FEE_PCT,
            minVolumeUsd: Math.min(a.ticker.volumeUsd, b.ticker.volumeUsd),
            fundingDiff,
            pairType,
          };
        }
      }
    }

    if (bestOpp) result.push(bestOpp);
  });

  const getSortVal = (o: ArbOpportunity): number => {
    switch (sortBy) {
      case 'spreadPct':
        return o.spreadPct;
      case 'netPct':
        return o.netPct;
      case 'minVolumeUsd':
        return o.minVolumeUsd;
      case 'fundingDiff':
        return o.fundingDiff ?? -Infinity;
    }
  };

  result.sort((a, b) => {
    const diff = getSortVal(a) - getSortVal(b);
    return sortOrder === 'asc' ? diff : -diff;
  });

  return result.slice(0, 300);
}

export function computeArbSummary(opportunities: ArbOpportunity[]): {
  topOpp: ArbOpportunity | null;
  topBasis: ArbOpportunity | null;
} {
  let bestAll: ArbOpportunity | null = null;
  let bestBasis: ArbOpportunity | null = null;
  for (let i = 0; i < opportunities.length; i++) {
    const o = opportunities[i];
    if (!bestAll || o.spreadPct > bestAll.spreadPct) bestAll = o;
    if (o.pairType === 'SPOT_FUTURES' && (!bestBasis || o.spreadPct > bestBasis.spreadPct)) {
      bestBasis = o;
    }
  }
  return { topOpp: bestAll, topBasis: bestBasis };
}
