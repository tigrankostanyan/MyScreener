import type { BlacklistEntry, ExchangeId, MarketTicker, MarketType, Timeframe } from '@/types/index';
import { isSymbolBlacklisted } from '@/lib/blacklist';

export type SpikeTf = Extract<Timeframe, '30s' | '1m' | '5m' | '15m'>;
export type DirectionFilter = 'ALL' | 'PUMP' | 'DUMP';
export type SpikeSortField = 'absMove' | 'move' | 'volumeUsd' | 'spreadPercent' | 'volatility24h';

export const SPIKE_TIMEFRAMES: SpikeTf[] = ['30s', '1m', '5m', '15m'];

export interface SpikeRow {
  ticker: MarketTicker;
  movePct: number;
  absMove: number;
  tfVolume: number;
}

export interface SpikeLogEvent {
  id: string;
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  movePct: number;
  price: number;
  timeframe: SpikeTf;
  detectedAt: number;
}

export interface SpikesFilterParams {
  tickers: MarketTicker[];
  blacklist: BlacklistEntry[];
  timeframe: SpikeTf;
  direction: DirectionFilter;
  marketType: 'ALL' | MarketType;
  selectedExchange: ExchangeId | 'ALL';
  minSpikeStr: string;
  minVolumeStr: string;
  searchQuery: string;
  sortBy: SpikeSortField;
  sortOrder: 'asc' | 'desc';
}

export function filterAndSortSpikes(params: SpikesFilterParams): SpikeRow[] {
  const {
    tickers,
    blacklist,
    timeframe,
    direction,
    marketType,
    selectedExchange,
    minSpikeStr,
    minVolumeStr,
    searchQuery,
    sortBy,
    sortOrder,
  } = params;

  const minSpike =
    minSpikeStr !== '' && Number.isFinite(parseFloat(minSpikeStr)) ? Math.abs(parseFloat(minSpikeStr)) : 0;
  const minVol = minVolumeStr !== '' && Number.isFinite(parseFloat(minVolumeStr)) ? parseFloat(minVolumeStr) : 0;
  const q = searchQuery.trim().toLowerCase();

  const rows: SpikeRow[] = [];
  for (let i = 0; i < tickers.length; i++) {
    const t = tickers[i];
    if (t.category !== 'CRYPTO' || t.exchange === 'STOCK_EXCHANGE') continue;
    if (isSymbolBlacklisted(t, blacklist)) continue;
    if (marketType !== 'ALL' && t.marketType !== marketType) continue;
    if (selectedExchange !== 'ALL' && t.exchange !== selectedExchange) continue;
    if (t.volumeUsd < minVol) continue;
    if (
      q &&
      !t.symbol.toLowerCase().includes(q) &&
      !(t.baseAsset && t.baseAsset.toLowerCase().includes(q)) &&
      !t.exchange.toLowerCase().includes(q)
    ) {
      continue;
    }

    const rawMove = t.changesByTimeframe?.[timeframe];
    if (rawMove === undefined || !Number.isFinite(rawMove)) continue;
    const absMove = Math.abs(rawMove);
    if (absMove < minSpike) continue;
    if (direction === 'PUMP' && rawMove < 0) continue;
    if (direction === 'DUMP' && rawMove > 0) continue;

    const tfVolume = t.volumesByTimeframe?.[timeframe] ?? t.volumeUsd;
    rows.push({ ticker: t, movePct: rawMove, absMove, tfVolume });
  }

  const getVal = (r: SpikeRow): number => {
    switch (sortBy) {
      case 'absMove':
        return r.absMove;
      case 'move':
        return r.movePct;
      case 'volumeUsd':
        return r.ticker.volumeUsd;
      case 'spreadPercent':
        return r.ticker.spreadPercent ?? 0;
      case 'volatility24h':
        return r.ticker.volatility24h ?? 0;
    }
  };

  rows.sort((a, b) => {
    const diff = getVal(a) - getVal(b);
    return sortOrder === 'asc' ? diff : -diff;
  });

  return rows.slice(0, 300);
}

export function computeSpikesSummary(spikes: SpikeRow[]): {
  topPump: SpikeRow | null;
  topDump: SpikeRow | null;
} {
  let bestPump: SpikeRow | null = null;
  let bestDump: SpikeRow | null = null;
  for (let i = 0; i < spikes.length; i++) {
    const s = spikes[i];
    if (s.movePct > 0 && (!bestPump || s.movePct > bestPump.movePct)) bestPump = s;
    if (s.movePct < 0 && (!bestDump || s.movePct < bestDump.movePct)) bestDump = s;
  }
  return { topPump: bestPump, topDump: bestDump };
}
