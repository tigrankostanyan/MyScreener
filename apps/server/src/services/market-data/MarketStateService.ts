import { CandleData, ExchangeId, MarketTicker, MarketType, OrderBookSnapshot, ScreenerFilters, Trade } from '../../types/index.js';
import { DatabaseService } from '../../db/database.js';
import { CandleEngine } from './CandleEngine.js';
import { config } from '../../config/index.js';
import { parseSymbolPair } from '../../utils/symbolParser.js';

export class MarketStateService {
  private static instance: MarketStateService;

  private tickerKeys = new Set<string>();
  private orderBookKeys = new Set<string>();
  private tradeKeys = new Set<string>();
  private tickersCache = new Map<string, MarketTicker>();
  private orderBooksCache = new Map<string, OrderBookSnapshot>();
  private tradesCache = new Map<string, Trade[]>();

  private blacklistCache: Array<{ symbol?: string | null; exchange?: string | null; category?: string | null }> = [];
  private blacklistLoadedAt = 0;
  private blacklistRefreshInFlight: Promise<Array<{ symbol?: string | null; exchange?: string | null; category?: string | null }>> | null = null;
  private readonly BLACKLIST_TTL_MS = 5000;

  private db: DatabaseService;
  private candleEngine: CandleEngine;

  private constructor() {
    this.db = DatabaseService.getInstance();
    this.candleEngine = CandleEngine.getInstance();
    this.db.onBlacklistChange(() => this.invalidateBlacklistCache());
  }

  public static getInstance(): MarketStateService {
    if (!MarketStateService.instance) {
      MarketStateService.instance = new MarketStateService();
    }
    return MarketStateService.instance;
  }

  private getKey(exchange: ExchangeId, marketType: MarketType, symbol: string): string {
    return `${exchange}:${marketType}:${symbol.toUpperCase()}`;
  }

  public async updateTicker(ticker: MarketTicker): Promise<void> {
    if (await this.isBlacklisted(ticker.symbol, ticker.exchange, ticker.category)) {
      return;
    }

    const key = this.getKey(ticker.exchange, ticker.marketType, ticker.symbol);

    if (ticker.category === 'CRYPTO') {
      const parsed = parseSymbolPair(ticker.symbol);
      ticker.baseAsset = parsed.baseAsset;
      ticker.quoteAsset = parsed.quoteAsset;
    }

    this.candleEngine.recordPriceUpdate(
      ticker.exchange,
      ticker.marketType,
      ticker.symbol,
      ticker.lastPrice,
      ticker.volume24h,
      ticker.timestamp,
      ticker.volumeUsd,
      ticker.openInterest
    );

    if (ticker.spreadPercent === undefined) {
      const ob = this.orderBooksCache.get(key);
      if (ob && ob.spreadPercent > 0) {
        ticker.spreadPercent = ob.spreadPercent;
      }
    }
    if (!ticker.volumesByTimeframe) {
      ticker.volumesByTimeframe = this.candleEngine.computeVolumesByTimeframe(
        ticker.exchange,
        ticker.marketType,
        ticker.symbol,
        ticker.volumeUsd
      );
    }
    if (ticker.openInterest !== undefined && !ticker.oiChangesByTimeframe) {
      ticker.oiChangesByTimeframe = this.candleEngine.computeOiChangesByTimeframe(
        ticker.exchange,
        ticker.marketType,
        ticker.symbol,
        ticker.openInterest
      );
    }
    if (!ticker.sparkline) {
      ticker.sparkline = this.candleEngine.getSparkline(
        ticker.exchange,
        ticker.marketType,
        ticker.symbol
      );
    }

    this.tickerKeys.add(key);
    this.tickersCache.set(key, ticker);
  }

  public async updateOrderBook(orderBook: OrderBookSnapshot): Promise<void> {
    if (await this.isBlacklisted(orderBook.symbol, orderBook.exchange)) {
      return;
    }
    const key = this.getKey(orderBook.exchange, orderBook.marketType, orderBook.symbol);
    this.orderBookKeys.add(key);
    this.orderBooksCache.set(key, orderBook);
  }

  public async addTrade(trade: Trade): Promise<void> {
    if (await this.isBlacklisted(trade.symbol, trade.exchange)) {
      return;
    }
    const key = this.getKey(trade.exchange, trade.marketType, trade.symbol);
    this.tradeKeys.add(key);

    let list = this.tradesCache.get(key);
    if (!list) {
      list = [];
      this.tradesCache.set(key, list);
    }
    list.unshift(trade);
    if (list.length > 300) list.length = 300;
  }

  public invalidateBlacklistCache(): void {
    this.blacklistLoadedAt = 0;
  }

  private async getCachedBlacklist(): Promise<Array<{ symbol?: string | null; exchange?: string | null; category?: string | null }>> {
    const now = Date.now();
    if (now - this.blacklistLoadedAt < this.BLACKLIST_TTL_MS) {
      return this.blacklistCache;
    }
    if (!this.blacklistRefreshInFlight) {
      this.blacklistRefreshInFlight = this.db.getBlacklist().then((rows) => {
        this.blacklistCache = rows;
        this.blacklistLoadedAt = Date.now();
        return rows;
      }).finally(() => {
        this.blacklistRefreshInFlight = null;
      });
    }
    return this.blacklistRefreshInFlight;
  }

  public async isBlacklisted(symbol?: string, exchange?: ExchangeId, category?: string): Promise<boolean> {
    const blacklist = await this.getCachedBlacklist();
    if (blacklist.length === 0) return false;
    return this.matchesBlacklist(blacklist, symbol, exchange, category);
  }

  private matchesBlacklist(
    blacklist: Array<{ symbol?: string | null; exchange?: string | null; category?: string | null }>,
    symbol?: string,
    exchange?: ExchangeId,
    category?: string,
  ): boolean {
    for (const b of blacklist) {
      if (b.symbol && symbol) {
        if (b.symbol.toUpperCase() === symbol.toUpperCase() && (!b.exchange || b.exchange === exchange)) {
          return true;
        }
        continue;
      }

      if (b.exchange && !b.symbol && b.exchange === exchange) {
        return true;
      }

      if (b.category && !b.symbol && category && b.category === category) {
        return true;
      }
    }
    return false;
  }

  private freshnessThresholds(category?: string): { staleMs: number; deadMs: number } {
    if (category === 'STOCKS') return { staleMs: 35000, deadMs: 90000 };
    return { staleMs: 6000, deadMs: 30000 };
  }

  private enrichFreshness(t: MarketTicker): MarketTicker {
    const age = Date.now() - t.timestamp;
    const { staleMs, deadMs } = this.freshnessThresholds(t.category);
    let dataFreshness: 'LIVE' | 'STALE' | 'DISCONNECTED' = 'LIVE';
    let isLive = true;

    if (age > deadMs) {
      dataFreshness = 'DISCONNECTED';
      isLive = false;
    } else if (age > staleMs) {
      dataFreshness = 'STALE';
      isLive = false;
    }

    return { ...t, dataFreshness, isLive };
  }

  public async getAllTickers(): Promise<MarketTicker[]> {
    if (this.tickersCache.size === 0) return [];
    const now = Date.now();
    const ttlMs = config.cache.tickerTtlSeconds * 1000;
    const result: MarketTicker[] = [];
    for (const [key, t] of this.tickersCache.entries()) {
      if (now - t.timestamp > ttlMs) {
        this.tickersCache.delete(key);
        this.tickerKeys.delete(key);
        continue;
      }
      result.push(this.enrichFreshness(t));
    }
    return result;
  }

  public async getTicker(exchange: ExchangeId, marketType: MarketType, symbol: string): Promise<MarketTicker | undefined> {
    const key = this.getKey(exchange, marketType, symbol);
    const cached = this.tickersCache.get(key);
    if (!cached) {
      this.tickerKeys.delete(key);
      return undefined;
    }
    return this.enrichFreshness(cached);
  }

  public async getOrderBook(exchange: ExchangeId, marketType: MarketType, symbol: string): Promise<OrderBookSnapshot | undefined> {
    const key = this.getKey(exchange, marketType, symbol);
    const cached = this.orderBooksCache.get(key);
    if (!cached) {
      this.orderBookKeys.delete(key);
      return undefined;
    }
    return cached;
  }

  public async getTrades(exchange: ExchangeId, marketType: MarketType, symbol: string): Promise<Trade[]> {
    const key = this.getKey(exchange, marketType, symbol);
    const cached = this.tradesCache.get(key);
    if (!cached) {
      this.tradeKeys.delete(key);
      return [];
    }
    return cached;
  }

  public getCandles(exchange: ExchangeId, marketType: MarketType, symbol: string, count = 60, timeframe = '1h'): CandleData[] {
    return this.candleEngine.getCandlesForTimeframe(exchange, marketType, symbol, timeframe, count);
  }

  public async getCandlesAsync(exchange: ExchangeId, marketType: MarketType, symbol: string, count = 60, timeframe = '1h'): Promise<CandleData[]> {
    const existing = this.candleEngine.getCandlesForTimeframe(exchange, marketType, symbol, timeframe, count);
    if (existing.length >= 10) return existing;
    await this.candleEngine.loadInitialCandles(exchange, marketType, symbol);
    return this.candleEngine.getCandlesForTimeframe(exchange, marketType, symbol, timeframe, count);
  }

  public async filterTickers(filters: ScreenerFilters): Promise<MarketTicker[]> {
    const allTickers = await this.getAllTickers();
    let list = allTickers;

    if (filters.hideBlacklisted) {
      const blacklist = await this.db.getBlacklist();
      if (blacklist.length > 0) {
        list = list.filter((t) => !this.matchesBlacklist(blacklist, t.symbol, t.exchange, t.category));
      }
    }

    if (filters.searchQuery) {
      const q = filters.searchQuery.toUpperCase().trim();
      list = list.filter(t => t.symbol.includes(q) || t.baseAsset.includes(q));
    }

    if (filters.category && filters.category !== 'ALL') {
      list = list.filter(t => t.category === filters.category);
    }

    const normalizeBase = (t: MarketTicker): string => {
      let raw = (t.baseAsset || t.symbol || '').toUpperCase().trim();
      raw = raw.replace(/(-USDT-SWAP|-USD-SWAP|-SWAP|-PERP|_PERP|PERP|_USDT|-USDT|_USDC|-USDC|-USD|_USD|USDT|USDC|FDUSD|USD1)$/i, '') || raw;
      raw = raw.replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, '');
      if (raw === 'XBT') raw = 'BTC';
      return raw;
    };

    if (filters.requiredVenues && filters.requiredVenues.length > 0) {
      const requiredKeys = new Set<string>(filters.requiredVenues.map((v) => `${v.exchange}:${v.marketType}`));
      const matchMode = filters.venueMatchMode ?? 'ALL';
      if (matchMode === 'ALL' && filters.requiredVenues.length > 1) {
        const basesByVenue = new Map<string, Set<string>>();
        for (const v of filters.requiredVenues) {
          basesByVenue.set(`${v.exchange}:${v.marketType}`, new Set<string>());
        }
        for (const t of list) {
          const bucket = basesByVenue.get(`${t.exchange}:${t.marketType}`);
          if (bucket) bucket.add(normalizeBase(t));
        }
        const sets = Array.from(basesByVenue.values());
        const commonBases = new Set<string>();
        if (sets.length > 0) {
          const [first, ...rest] = sets;
          first.forEach((base) => {
            if (rest.every((s) => s.has(base))) commonBases.add(base);
          });
        }
        list = list.filter(
          (t) => requiredKeys.has(`${t.exchange}:${t.marketType}`) && commonBases.has(normalizeBase(t)),
        );
      } else {
        list = list.filter((t) => requiredKeys.has(`${t.exchange}:${t.marketType}`));
      }
      if (filters.marketType && filters.marketType !== 'ALL') {
        list = list.filter((t) => t.marketType === filters.marketType);
      }
    } else {
      if (filters.marketType && filters.marketType !== 'ALL') {
        list = list.filter(t => t.marketType === filters.marketType);
      }

      if (filters.exchanges && filters.exchanges.length > 0) {
        list = list.filter(t => filters.exchanges.includes(t.exchange));
      }
    }

    if (filters.excludedExchanges && filters.excludedExchanges.length > 0) {
      const excludedExSet = new Set(filters.excludedExchanges);
      const excludedBaseAssets = new Set<string>();
      for (const t of allTickers) {
        if (excludedExSet.has(t.exchange)) {
          excludedBaseAssets.add(normalizeBase(t));
        }
      }
      list = list.filter(t => !excludedExSet.has(t.exchange) && !excludedBaseAssets.has(normalizeBase(t)));
    }

    if (filters.quoteAssets && filters.quoteAssets.length > 0) {
      const quoteSet = new Set(filters.quoteAssets.map(q => q.toUpperCase()));
      list = list.filter(t => quoteSet.has((t.quoteAsset || '').toUpperCase()));
    }

    if (filters.symbols && filters.symbols.length > 0) {
      const symbolSet = new Set(filters.symbols.map(s => s.toUpperCase()));
      list = list.filter(t => symbolSet.has(t.symbol.toUpperCase()));
    }

    if (filters.excludedSymbols && filters.excludedSymbols.length > 0) {
      const excludedSymSet = new Set(filters.excludedSymbols.map(s => s.toUpperCase()));
      list = list.filter(t => !excludedSymSet.has(t.symbol.toUpperCase()) && !excludedSymSet.has(t.baseAsset.toUpperCase()));
    }

    if (filters.priceMin !== undefined) {
      list = list.filter(t => t.lastPrice >= filters.priceMin!);
    }
    if (filters.priceMax !== undefined) {
      list = list.filter(t => t.lastPrice <= filters.priceMax!);
    }

    const changeTf = filters.changeTimeframe || filters.timeframe || '1d';
    if (filters.changeMin !== undefined || filters.changeMax !== undefined) {
      const dir = filters.changeDirection ?? 'ANY';
      const hasNegativeBound =
        (filters.changeMin !== undefined && filters.changeMin < 0) ||
        (filters.changeMax !== undefined && filters.changeMax < 0);
      list = list.filter(t => {
        const ch = (t.changesByTimeframe && t.changesByTimeframe[changeTf] !== undefined) ? t.changesByTimeframe[changeTf]! : t.percentageChange;
        if (dir === 'UP') {
          if (ch <= 0) return false;
          if (filters.changeMin !== undefined && ch < filters.changeMin) return false;
          if (filters.changeMax !== undefined && ch > filters.changeMax) return false;
          return true;
        }
        if (dir === 'DOWN') {
          if (ch >= 0) return false;
          const mag = hasNegativeBound ? ch : Math.abs(ch);
          if (filters.changeMin !== undefined && mag < filters.changeMin) return false;
          if (filters.changeMax !== undefined && mag > filters.changeMax) return false;
          return true;
        }
        const val = hasNegativeBound ? ch : Math.abs(ch);
        if (filters.changeMin !== undefined && val < filters.changeMin) return false;
        if (filters.changeMax !== undefined && val > filters.changeMax) return false;
        return true;
      });
    }

    const volTf = filters.volumeTimeframe || '1d';
    if (filters.volumeMinUsd !== undefined) {
      list = list.filter(t => {
        const vol = (t.volumesByTimeframe && t.volumesByTimeframe[volTf] !== undefined) ? t.volumesByTimeframe[volTf]! : t.volumeUsd;
        return vol >= filters.volumeMinUsd!;
      });
    }
    if (filters.volumeMaxUsd !== undefined) {
      list = list.filter(t => {
        const vol = (t.volumesByTimeframe && t.volumesByTimeframe[volTf] !== undefined) ? t.volumesByTimeframe[volTf]! : t.volumeUsd;
        return vol <= filters.volumeMaxUsd!;
      });
    }

    if (filters.spreadMin !== undefined) {
      list = list.filter(t => t.spreadPercent !== undefined && t.spreadPercent >= filters.spreadMin!);
    }
    if (filters.spreadMax !== undefined) {
      list = list.filter(t => t.spreadPercent !== undefined && t.spreadPercent <= filters.spreadMax!);
    }

    if (filters.fundingRateMin !== undefined) {
      list = list.filter(t => t.fundingRate !== undefined && t.fundingRate * 100 >= filters.fundingRateMin!);
    }
    if (filters.fundingRateMax !== undefined) {
      list = list.filter(t => t.fundingRate !== undefined && t.fundingRate * 100 <= filters.fundingRateMax!);
    }

    const oiTf = filters.oiChangeTimeframe || '1h';
    if (filters.oiChangeMin !== undefined) {
      list = list.filter(t => t.oiChangesByTimeframe?.[oiTf] !== undefined && t.oiChangesByTimeframe[oiTf]! >= filters.oiChangeMin!);
    }
    if (filters.oiChangeMax !== undefined) {
      list = list.filter(t => t.oiChangesByTimeframe?.[oiTf] !== undefined && t.oiChangesByTimeframe[oiTf]! <= filters.oiChangeMax!);
    }

    const sortField = filters.sortBy || 'volumeUsd';
    const order = filters.sortOrder === 'asc' ? 1 : -1;

    list.sort((a, b) => {
      let vA: any = a[sortField];
      let vB: any = b[sortField];

      if (sortField === 'percentageChange' && filters.timeframe && a.changesByTimeframe && b.changesByTimeframe) {
        vA = a.changesByTimeframe[filters.timeframe] ?? a.percentageChange;
        vB = b.changesByTimeframe[filters.timeframe] ?? b.percentageChange;
      }

      if (vA === undefined || vA === null) return 1;
      if (vB === undefined || vB === null) return -1;
      if (typeof vA === 'string') return order * vA.localeCompare(vB);
      return order * (vA - vB);
    });

    return list;
  }
}
