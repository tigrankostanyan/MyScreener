import type { ExchangeId, MarketTicker, Timeframe } from '@/types/index';

export type PresetMode = 'ALL' | 'HIGH_POS_FR' | 'HIGH_NEG_FR' | 'OI_SURGE';
export type FundingSortField =
  | 'fundingRate'
  | 'openInterest'
  | 'oiChange'
  | 'volumeUsd'
  | 'percentageChange'
  | 'lastPrice';

export interface FundingSummary {
  topPos: MarketTicker | null;
  topNeg: MarketTicker | null;
  topOiSurge: { ticker: MarketTicker; oiChg: number } | null;
  totalCount: number;
}

export function computeFundingSummary(
  futuresTickers: MarketTicker[],
  oiTimeframe: Timeframe,
): FundingSummary {
  let topPos: MarketTicker | null = null;
  let topNeg: MarketTicker | null = null;
  let topOiSurge: { ticker: MarketTicker; oiChg: number } | null = null;

  for (let i = 0; i < futuresTickers.length; i++) {
    const t = futuresTickers[i];
    if (t.fundingRate !== undefined) {
      if (!topPos || t.fundingRate > (topPos.fundingRate ?? -Infinity)) topPos = t;
      if (!topNeg || t.fundingRate < (topNeg.fundingRate ?? Infinity)) topNeg = t;
    }
    const oiChg = t.oiChangesByTimeframe?.[oiTimeframe];
    if (oiChg !== undefined && (!topOiSurge || oiChg > topOiSurge.oiChg)) {
      topOiSurge = { ticker: t, oiChg };
    }
  }
  return { topPos, topNeg, topOiSurge, totalCount: futuresTickers.length };
}

export interface FundingFilterParams {
  futuresTickers: MarketTicker[];
  searchQuery: string;
  selectedExchange: ExchangeId | 'ALL';
  oiTimeframe: Timeframe;
  presetMode: PresetMode;
  fundingMin: string;
  fundingMax: string;
  oiChangeMin: string;
  oiChangeMax: string;
  sortBy: FundingSortField;
  sortOrder: 'asc' | 'desc';
}

export function filterAndSortFundingTickers(params: FundingFilterParams): MarketTicker[] {
  const {
    futuresTickers,
    searchQuery,
    selectedExchange,
    oiTimeframe,
    presetMode,
    fundingMin,
    fundingMax,
    oiChangeMin,
    oiChangeMax,
    sortBy,
    sortOrder,
  } = params;

  const q = searchQuery.trim().toLowerCase();
  const fMin = fundingMin !== '' ? parseFloat(fundingMin) : undefined;
  const fMax = fundingMax !== '' ? parseFloat(fundingMax) : undefined;
  const oiMin = oiChangeMin !== '' ? parseFloat(oiChangeMin) : undefined;
  const oiMax = oiChangeMax !== '' ? parseFloat(oiChangeMax) : undefined;

  const filtered: MarketTicker[] = [];
  for (let i = 0; i < futuresTickers.length; i++) {
    const t = futuresTickers[i];
    if (selectedExchange !== 'ALL' && t.exchange !== selectedExchange) continue;
    if (
      q &&
      !t.symbol.toLowerCase().includes(q) &&
      !(t.baseAsset && t.baseAsset.toLowerCase().includes(q)) &&
      !t.exchange.toLowerCase().includes(q)
    ) {
      continue;
    }

    const frPct = t.fundingRate !== undefined ? t.fundingRate * 100 : undefined;
    const oiChg = t.oiChangesByTimeframe?.[oiTimeframe];

    if (presetMode === 'HIGH_POS_FR' && (frPct === undefined || frPct < 0.03)) continue;
    if (presetMode === 'HIGH_NEG_FR' && (frPct === undefined || frPct > -0.03)) continue;
    if (presetMode === 'OI_SURGE' && (oiChg === undefined || oiChg < 3)) continue;

    if (fMin !== undefined && Number.isFinite(fMin) && (frPct === undefined || frPct < fMin)) continue;
    if (fMax !== undefined && Number.isFinite(fMax) && (frPct === undefined || frPct > fMax)) continue;
    if (oiMin !== undefined && Number.isFinite(oiMin) && (oiChg === undefined || oiChg < oiMin)) continue;
    if (oiMax !== undefined && Number.isFinite(oiMax) && (oiChg === undefined || oiChg > oiMax)) continue;

    filtered.push(t);
  }

  const getVal = (t: MarketTicker): number => {
    switch (sortBy) {
      case 'fundingRate':
        return t.fundingRate ?? -Infinity;
      case 'openInterest':
        return t.openInterest ?? 0;
      case 'oiChange':
        return t.oiChangesByTimeframe?.[oiTimeframe] ?? -Infinity;
      case 'volumeUsd':
        return t.volumeUsd ?? 0;
      case 'percentageChange':
        return t.percentageChange ?? 0;
      case 'lastPrice':
        return t.lastPrice ?? 0;
    }
  };

  filtered.sort((a, b) => {
    const diff = getVal(a) - getVal(b);
    return sortOrder === 'asc' ? diff : -diff;
  });

  return filtered.slice(0, 400);
}
