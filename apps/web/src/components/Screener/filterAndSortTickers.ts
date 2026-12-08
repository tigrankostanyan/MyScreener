import type { BlacklistEntry, MarketTicker, ScreenerFilters } from '@/types/index';
import { isSymbolBlacklisted } from '@/lib/blacklist';
import { computeCommonVenueBases, normalizeBaseAsset } from './venueFilter';

export function filterAndSortTickers(
  tickers: MarketTicker[],
  filters: ScreenerFilters,
  watchlistedKeys: Set<string>,
  blacklist: BlacklistEntry[],
): MarketTicker[] {
  const marketTypeFilter = filters.marketType && filters.marketType !== 'ALL' ? filters.marketType : null;
  const targetCat =
    filters.category && filters.category !== 'ALL'
      ? filters.category === 'CRYPTO' ? 'CRYPTO' : 'STOCKS'
      : null;
  const searchQ = filters.searchQuery?.trim() ? filters.searchQuery.toLowerCase().trim() : null;
  const exchangeSet = filters.exchanges && filters.exchanges.length > 0 ? new Set(filters.exchanges) : null;
  const excludedExchangeSet =
    filters.excludedExchanges && filters.excludedExchanges.length > 0
      ? new Set(filters.excludedExchanges)
      : null;
  const requiredVenues = filters.requiredVenues && filters.requiredVenues.length > 0 ? filters.requiredVenues : null;
  const requiredVenueKeys = requiredVenues
    ? new Set(requiredVenues.map((v) => `${v.exchange}:${v.marketType}`))
    : null;
  const quoteSet =
    filters.quoteAssets && filters.quoteAssets.length > 0
      ? new Set(filters.quoteAssets.map((q) => q.toUpperCase()))
      : null;
  const excludedSymSet =
    filters.excludedSymbols && filters.excludedSymbols.length > 0
      ? new Set(filters.excludedSymbols.map((s) => s.toUpperCase()))
      : null;

  const venueMatchMode = filters.venueMatchMode ?? 'ALL';
  const commonRequiredBases =
    requiredVenues && requiredVenueKeys && venueMatchMode === 'ALL' && requiredVenues.length > 1
      ? computeCommonVenueBases(tickers, requiredVenues)
      : null;

  const baseAssetsOnExcludedExchanges = excludedExchangeSet ? new Set<string>() : null;
  if (excludedExchangeSet && baseAssetsOnExcludedExchanges) {
    for (let i = 0; i < tickers.length; i++) {
      const t = tickers[i];
      if (excludedExchangeSet.has(t.exchange)) {
        baseAssetsOnExcludedExchanges.add(normalizeBaseAsset(t));
      }
    }
  }

  const changeTf = filters.changeTimeframe || filters.timeframe || '5m';
  const volTf = filters.volumeTimeframe || changeTf;
  const oiTf = filters.oiChangeTimeframe || '1h';

  const maField =
    filters.maDistanceType && (filters.maDistanceMin !== undefined || filters.maDistanceMax !== undefined)
      ? filters.maDistanceType === 'MA20'
        ? 'ma20Distance'
        : filters.maDistanceType === 'MA50'
          ? 'ma50Distance'
          : 'ma200Distance'
      : null;
  const checkBlacklist = Boolean(filters.hideBlacklisted && blacklist.length > 0);

  const filtered: MarketTicker[] = [];
  for (let i = 0; i < tickers.length; i++) {
    const t = tickers[i];
    if (requiredVenueKeys) {
      if (!requiredVenueKeys.has(`${t.exchange}:${t.marketType}`)) continue;
      if (commonRequiredBases && !commonRequiredBases.has(normalizeBaseAsset(t))) continue;
      if (marketTypeFilter && t.marketType !== marketTypeFilter) continue;
    } else {
      if (marketTypeFilter && t.marketType !== marketTypeFilter) continue;
      if (exchangeSet && !exchangeSet.has(t.exchange)) continue;
    }
    if (targetCat && t.category !== targetCat) continue;
    if (excludedExchangeSet && excludedExchangeSet.has(t.exchange)) continue;
    if (baseAssetsOnExcludedExchanges && baseAssetsOnExcludedExchanges.has(normalizeBaseAsset(t))) continue;
    if (quoteSet && !quoteSet.has((t.quoteAsset || '').toUpperCase())) continue;
    if (
      excludedSymSet &&
      (excludedSymSet.has(t.symbol.toUpperCase()) ||
        (t.baseAsset && excludedSymSet.has(t.baseAsset.toUpperCase())))
    ) {
      continue;
    }
    if (searchQ) {
      if (
        !t.symbol.toLowerCase().includes(searchQ) &&
        !(t.baseAsset && t.baseAsset.toLowerCase().includes(searchQ)) &&
        !(t.exchange && t.exchange.toLowerCase().includes(searchQ))
      ) {
        continue;
      }
    }
    if (filters.onlyWatchlist && !watchlistedKeys.has(`${t.exchange}:${t.marketType}:${t.symbol}`)) continue;
    if (filters.priceMin !== undefined && t.lastPrice < filters.priceMin) continue;
    if (filters.priceMax !== undefined && t.lastPrice > filters.priceMax) continue;

    const ch = t.changesByTimeframe?.[changeTf] ?? 0;
    if (filters.changeMin !== undefined || filters.changeMax !== undefined) {
      const dir = filters.changeDirection ?? 'ANY';
      const hasNegativeBound =
        (filters.changeMin !== undefined && filters.changeMin < 0) ||
        (filters.changeMax !== undefined && filters.changeMax < 0);
      if (dir === 'UP') {
        if (ch <= 0) continue;
        if (filters.changeMin !== undefined && ch < filters.changeMin) continue;
        if (filters.changeMax !== undefined && ch > filters.changeMax) continue;
      } else if (dir === 'DOWN') {
        if (ch >= 0) continue;
        const mag = hasNegativeBound ? ch : Math.abs(ch);
        if (filters.changeMin !== undefined && mag < filters.changeMin) continue;
        if (filters.changeMax !== undefined && mag > filters.changeMax) continue;
      } else {
        const val = hasNegativeBound ? ch : Math.abs(ch);
        if (filters.changeMin !== undefined && val < filters.changeMin) continue;
        if (filters.changeMax !== undefined && val > filters.changeMax) continue;
      }
    }

    const vol = t.volumesByTimeframe?.[volTf] ?? 0;
    if (filters.volumeMinUsd !== undefined && vol < filters.volumeMinUsd) continue;
    if (filters.volumeMaxUsd !== undefined && vol > filters.volumeMaxUsd) continue;

    if (filters.spreadMin !== undefined && (t.spreadPercent === undefined || t.spreadPercent < filters.spreadMin)) continue;
    if (filters.spreadMax !== undefined && (t.spreadPercent === undefined || t.spreadPercent > filters.spreadMax)) continue;

    if (filters.fundingRateMin !== undefined && (t.fundingRate === undefined || t.fundingRate * 100 < filters.fundingRateMin)) continue;
    if (filters.fundingRateMax !== undefined && (t.fundingRate === undefined || t.fundingRate * 100 > filters.fundingRateMax)) continue;

    if (filters.oiChangeMin !== undefined || filters.oiChangeMax !== undefined) {
      const oiVal = t.oiChangesByTimeframe?.[oiTf];
      if (filters.oiChangeMin !== undefined && (oiVal === undefined || oiVal < filters.oiChangeMin)) continue;
      if (filters.oiChangeMax !== undefined && (oiVal === undefined || oiVal > filters.oiChangeMax)) continue;
    }

    if (maField) {
      const maVal = t[maField];
      if (filters.maDistanceMin !== undefined && (maVal === undefined || maVal < filters.maDistanceMin)) continue;
      if (filters.maDistanceMax !== undefined && (maVal === undefined || maVal > filters.maDistanceMax)) continue;
    }
    if (filters.athDistanceMin !== undefined && (t.athDistance === undefined || t.athDistance < filters.athDistanceMin)) continue;
    if (filters.athDistanceMax !== undefined && (t.athDistance === undefined || t.athDistance > filters.athDistanceMax)) continue;
    if (filters.atlDistanceMin !== undefined && (t.atlDistance === undefined || t.atlDistance < filters.atlDistanceMin)) continue;
    if (filters.atlDistanceMax !== undefined && (t.atlDistance === undefined || t.atlDistance > filters.atlDistanceMax)) continue;
    if (filters.volatilityMin !== undefined && (t.volatility24h === undefined || t.volatility24h < filters.volatilityMin)) continue;
    if (filters.volatilityMax !== undefined && (t.volatility24h === undefined || t.volatility24h > filters.volatilityMax)) continue;
    if (checkBlacklist && isSymbolBlacklisted(t, blacklist)) continue;
    filtered.push(t);
  }

  let finalArr = filtered;
  if (filters.volumeSpikeMinPercent !== undefined && finalArr.length > 0) {
    let totalVol = 0;
    for (let i = 0; i < finalArr.length; i++) totalVol += finalArr[i].volumeUsd;
    const threshold = (totalVol / finalArr.length) * (1 + filters.volumeSpikeMinPercent / 100);
    finalArr = finalArr.filter((t) => threshold > 0 && t.volumeUsd >= threshold);
  }

  const field = (filters.sortBy || 'volumeUsd') as keyof MarketTicker;
  const isAsc = filters.sortOrder === 'asc';
  const isStringField = field === 'symbol' || field === 'exchange' || field === 'marketType' || field === 'category';

  const decorated = finalArr.map((t) => {
    const wl = watchlistedKeys.has(`${t.exchange}:${t.marketType}:${t.symbol}`) ? 1 : 0;
    let sortVal: number | string;
    if (isStringField) {
      sortVal = String(t[field] ?? '');
    } else if (field === 'percentageChange') {
      const rawCh = t.changesByTimeframe?.[changeTf] ?? 0;
      const useAbsSort = (filters.changeDirection ?? 'ANY') === 'ANY';
      sortVal = useAbsSort ? Math.abs(rawCh) : rawCh;
    } else if (field === 'volumeUsd') {
      sortVal = t.volumesByTimeframe?.[volTf] ?? 0;
    } else {
      sortVal = Number(t[field]) || 0;
    }
    return { t, wl, sortVal };
  });

  decorated.sort((a, b) => {
    if (a.wl !== b.wl) return b.wl - a.wl;
    if (isStringField) {
      return isAsc
        ? (a.sortVal as string).localeCompare(b.sortVal as string)
        : (b.sortVal as string).localeCompare(a.sortVal as string);
    }
    return isAsc
      ? (a.sortVal as number) - (b.sortVal as number)
      : (b.sortVal as number) - (a.sortVal as number);
  });

  return decorated.map((d) => d.t);
}
