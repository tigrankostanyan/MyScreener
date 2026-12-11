import type { BlacklistEntry, Candle, ExchangeId, MarketTicker, MarketType, Timeframe } from '@/types/index';
import { isSymbolBlacklisted } from '@/lib/blacklist';

export interface DivergingSpreadPoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  upperPct: number;
  lowerPct: number;
  spreadPct: number;
  sellPrice: number;
  buyPrice: number;
}

export type ArbMode = 'ALL' | 'SPOT_FUTURES' | 'FUTURES_FUTURES';
export type ArbSortField = 'spreadPct' | 'netPct' | 'minVolumeUsd' | 'fundingDiff';

export interface ArbOpportunity {
  id: string;
  base: string;
  buy: MarketTicker;
  sell: MarketTicker;
  buyUnitPrice: number;
  sellUnitPrice: number;
  liveRatio: number;
  spreadPct: number;
  netPct: number;
  minVolumeUsd: number;
  fundingDiff?: number;
  pairType: 'SPOT_FUTURES' | 'FUTURES_FUTURES';
  tradingViewUrl: string;
}

const TV_EXCHANGE_PREFIX: Partial<Record<ExchangeId, string>> = {
  BINANCE: 'BINANCE',
  BYBIT: 'BYBIT',
  OKX: 'OKX',
  BITGET: 'BITGET',
  GATE: 'GATEIO',
  MEXC: 'MEXC',
  KUCOIN: 'KUCOIN',
  KRAKEN: 'KRAKEN',
  BINGX: 'BINGX',
  HYPERLIQUID: 'HYPERLIQUID',
};

export function buildTradingViewSymbol(
  exchange: ExchangeId,
  symbol: string,
  marketType: MarketType,
): string {
  const prefix = TV_EXCHANGE_PREFIX[exchange] || exchange;
  const clean = symbol
    .toUpperCase()
    .replace(/[-_](SWAP|PERP)$/i, '')
    .replace(/[-_/]/g, '');
  const pair = /(USDT|USDC|USD|FDUSD)$/.test(clean) ? clean : `${clean}USDT`;
  return marketType === 'FUTURES' ? `${prefix}:${pair}.P` : `${prefix}:${pair}`;
}

export function buildTradingViewRatioUrl(
  sell: Pick<MarketTicker, 'exchange' | 'symbol' | 'marketType'>,
  buy: Pick<MarketTicker, 'exchange' | 'symbol' | 'marketType'>,
): string {
  const sellSym = buildTradingViewSymbol(sell.exchange, sell.symbol, sell.marketType);
  const buySym = buildTradingViewSymbol(buy.exchange, buy.symbol, buy.marketType);
  return `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(`${sellSym}/${buySym}`)}`;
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
    if (t.dataFreshness === 'DISCONNECTED') continue;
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
            liveRatio: +(b.unitPrice / a.unitPrice).toFixed(4),
            spreadPct,
            netPct: spreadPct - ESTIMATED_FEE_PCT,
            minVolumeUsd: Math.min(a.ticker.volumeUsd, b.ticker.volumeUsd),
            fundingDiff,
            pairType,
            tradingViewUrl: buildTradingViewRatioUrl(b.ticker, a.ticker),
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

function normalizeCandleSec(time: number): number {
  return time > 1e12 ? Math.floor(time / 1000) : Math.floor(time);
}

function timeframeToSec(tf?: Timeframe): number {
  switch (tf) {
    case '30s':
      return 30;
    case '1m':
      return 60;
    case '5m':
      return 300;
    case '15m':
      return 900;
    case '30m':
      return 1800;
    case '1h':
      return 3600;
    case '4h':
      return 14400;
    case '1d':
      return 86400;
    default:
      return 0;
  }
}

function bucketSec(sec: number, stepSec: number): number {
  return stepSec > 0 ? Math.floor(sec / stepSec) * stepSec : sec;
}

/**
 * Aligns candles from the Buy (lower) and Sell (upper) exchanges into a mirrored
 * two-sided series around a 0% centerline:
 *  - upperPct >= 0: Sell exchange deviation above midpoint
 *  - lowerPct <= 0: Buy exchange deviation below midpoint
 *  - spreadPct: ((sellPrice - buyPrice) / buyPrice) * 100
 *
 * When prices are equal, both upperPct and lowerPct sit right on the 0% purple line.
 */
export function buildDivergingSpreadSeries(params: {
  buyCandles: Candle[];
  sellCandles: Candle[];
  timeframe?: Timeframe;
  buyMultiplier?: number;
  sellMultiplier?: number;
  liveBuyUnitPrice?: number;
  liveSellUnitPrice?: number;
}): DivergingSpreadPoint[] {
  const {
    buyCandles,
    sellCandles,
    timeframe,
    buyMultiplier = 1,
    sellMultiplier = 1,
    liveBuyUnitPrice,
    liveSellUnitPrice,
  } = params;

  const safeBuyMult = buyMultiplier > 0 && Number.isFinite(buyMultiplier) ? buyMultiplier : 1;
  const safeSellMult = sellMultiplier > 0 && Number.isFinite(sellMultiplier) ? sellMultiplier : 1;
  const stepSec = timeframeToSec(timeframe);

  interface NormCandle {
    open: number;
    high: number;
    low: number;
    close: number;
  }

  const buyBySec = new Map<number, NormCandle>();
  for (let i = 0; i < buyCandles.length; i++) {
    const c = buyCandles[i];
    if (!c || !Number.isFinite(c.time) || !Number.isFinite(c.close) || c.close <= 0) continue;
    const close = c.close / safeBuyMult;
    const open = Number.isFinite(c.open) && c.open > 0 ? c.open / safeBuyMult : close;
    const high = Number.isFinite(c.high) && c.high > 0 ? Math.max(c.high / safeBuyMult, open, close) : Math.max(open, close);
    const low = Number.isFinite(c.low) && c.low > 0 ? Math.min(c.low / safeBuyMult, open, close) : Math.min(open, close);
    buyBySec.set(bucketSec(normalizeCandleSec(c.time), stepSec), { open, high, low, close });
  }

  const sellBySec = new Map<number, NormCandle>();
  for (let i = 0; i < sellCandles.length; i++) {
    const c = sellCandles[i];
    if (!c || !Number.isFinite(c.time) || !Number.isFinite(c.close) || c.close <= 0) continue;
    const close = c.close / safeSellMult;
    const open = Number.isFinite(c.open) && c.open > 0 ? c.open / safeSellMult : close;
    const high = Number.isFinite(c.high) && c.high > 0 ? Math.max(c.high / safeSellMult, open, close) : Math.max(open, close);
    const low = Number.isFinite(c.low) && c.low > 0 ? Math.min(c.low / safeSellMult, open, close) : Math.min(open, close);
    sellBySec.set(bucketSec(normalizeCandleSec(c.time), stepSec), { open, high, low, close });
  }

  if (buyBySec.size === 0 || sellBySec.size === 0) {
    return [];
  }

  const allSecs = Array.from(new Set([...buyBySec.keys(), ...sellBySec.keys()])).sort((a, b) => a - b);
  const points: DivergingSpreadPoint[] = [];

  // Allow at most 2 buckets of forward-fill staleness so missing data on one exchange
  // never draws a long flat artificial spread.
  const maxStaleSec = stepSec > 0 ? stepSec * 2 : 600;

  let lastBuy: NormCandle | null = null;
  let lastBuyTime = -Infinity;
  let lastSell: NormCandle | null = null;
  let lastSellTime = -Infinity;

  for (let i = 0; i < allSecs.length; i++) {
    const sec = allSecs[i];
    const b = buyBySec.get(sec);
    const s = sellBySec.get(sec);
    if (b !== undefined) {
      lastBuy = b;
      lastBuyTime = sec;
    }
    if (s !== undefined) {
      lastSell = s;
      lastSellTime = sec;
    }

    if (lastBuy === null || lastSell === null || lastBuy.close <= 0 || lastSell.close <= 0) continue;
    if (sec - lastBuyTime > maxStaleSec || sec - lastSellTime > maxStaleSec) continue;

    // Ratio candlestick (Sell / Buy):
    // When both exchanges move identically, sH/bH = sL/bL = sO/bO = sC/bC = 1.0000 (flat line, zero fake wicks).
    // When one exchange spikes independently, sH/bH or sL/bL captures the exact spike wick!
    const rOpen = lastSell.open / lastBuy.open;
    const rClose = lastSell.close / lastBuy.close;
    const rHigh = lastSell.high / lastBuy.high;
    const rLow = lastSell.low / lastBuy.low;
    const open = +rOpen.toFixed(6);
    const close = +rClose.toFixed(6);
    const high = +Math.max(rOpen, rClose, rHigh, rLow).toFixed(6);
    const low = +Math.min(rOpen, rClose, rHigh, rLow).toFixed(6);

    const mid = (lastSell.close + lastBuy.close) / 2;
    const upperPct = +(((lastSell.close - mid) / mid) * 100).toFixed(4);
    const lowerPct = +(((lastBuy.close - mid) / mid) * 100).toFixed(4);
    const spreadPct = +(((lastSell.close - lastBuy.close) / lastBuy.close) * 100).toFixed(4);

    points.push({
      time: sec,
      open,
      high,
      low,
      close,
      upperPct,
      lowerPct,
      spreadPct,
      sellPrice: lastSell.close,
      buyPrice: lastBuy.close,
    });
  }

  if (
    points.length > 0 &&
    liveBuyUnitPrice &&
    liveSellUnitPrice &&
    Number.isFinite(liveBuyUnitPrice) &&
    Number.isFinite(liveSellUnitPrice) &&
    liveBuyUnitPrice > 0 &&
    liveSellUnitPrice > 0
  ) {
    const liveRatio = +(liveSellUnitPrice / liveBuyUnitPrice).toFixed(6);
    const mid = (liveSellUnitPrice + liveBuyUnitPrice) / 2;
    const upperPct = +(((liveSellUnitPrice - mid) / mid) * 100).toFixed(4);
    const lowerPct = +(((liveBuyUnitPrice - mid) / mid) * 100).toFixed(4);
    const spreadPct = +(((liveSellUnitPrice - liveBuyUnitPrice) / liveBuyUnitPrice) * 100).toFixed(4);

    const last = points[points.length - 1];
    const nowSec = bucketSec(Math.floor(Date.now() / 1000), stepSec);
    if (stepSec > 0 && nowSec > last.time && nowSec - last.time <= maxStaleSec) {
      points.push({
        time: nowSec,
        open: last.close,
        high: Math.max(last.close, liveRatio),
        low: Math.min(last.close, liveRatio),
        close: liveRatio,
        upperPct,
        lowerPct,
        spreadPct,
        sellPrice: liveSellUnitPrice,
        buyPrice: liveBuyUnitPrice,
      });
    } else {
      points[points.length - 1] = {
        ...last,
        high: Math.max(last.high, liveRatio),
        low: Math.min(last.low, liveRatio),
        close: liveRatio,
        upperPct,
        lowerPct,
        spreadPct,
        sellPrice: liveSellUnitPrice,
        buyPrice: liveBuyUnitPrice,
      };
    }
  }

  return points;
}

/**
 * Returns true if the spread series traded near 0% (within `zeroThresholdPct`)
 * before breaking out to a significantly wider spread (`>= minSpikeDeltaPct` above the baseline).
 */
export function isBreakoutFromZeroSeries(
  points: DivergingSpreadPoint[],
  zeroThresholdPct = 0.8,
  minSpikeDeltaPct = 0.8,
): boolean {
  if (points.length < 3) return false;
  const latestAbs = Math.abs(points[points.length - 1].spreadPct);
  if (latestAbs < zeroThresholdPct + minSpikeDeltaPct) return false;

  let minPriorAbs = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const absSpread = Math.abs(points[i].spreadPct);
    if (absSpread < minPriorAbs) minPriorAbs = absSpread;
  }

  return minPriorAbs <= zeroThresholdPct && latestAbs - minPriorAbs >= minSpikeDeltaPct;
}
