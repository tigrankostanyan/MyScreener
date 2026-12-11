import { ExchangeId, MarketTicker, MarketType, OrderBookLevel, OrderBookSnapshot } from '../../types/index.js';
import { CandleEngine } from '../market-data/CandleEngine.js';
import { BaseExchangeConnector } from './ExchangeConnector.js';
import { computeSpreadPercent, parseSymbolPair } from '../../utils/symbolParser.js';

function normalizeKrakenSymbol(raw: string): string {
  const s = raw.toUpperCase();
  const map: Record<string, string> = {
    XXBTZUSD: 'BTCUSD',
    XBTUSDT: 'BTCUSDT',
    XBTUSDC: 'BTCUSDC',
    XETHZUSD: 'ETHUSD',
    XETHXXBT: 'ETHBTC',
    XXRPZUSD: 'XRPUSD',
    XLTCZUSD: 'LTCUSD',
    XXLMZUSD: 'XLMUSD',
    XZECZUSD: 'ZECUSD',
    XXMRZUSD: 'XMRUSD',
    XDGUSD: 'DOGEUSD',
    XDGUSDT: 'DOGEUSDT',
  };
  if (map[s]) return map[s];
  return s
    .replace(/^PF_/, '')
    .replace(/^PI_/, '')
    .replace(/^XBT/, 'BTC')
    .replace(/^XXBT/, 'BTC')
    .replace(/^XETH/, 'ETH')
    .replace(/^XDG/, 'DOGE')
    .replace(/ZUSD$/, 'USD')
    .replace(/ZEUR$/, 'EUR')
    .replace(/ZGBP$/, 'GBP');
}

export class KrakenConnector extends BaseExchangeConnector {
  public readonly exchangeId: ExchangeId = 'KRAKEN';
  public readonly name = 'Kraken (Spot & Futures)';
  public readonly isProductionReady = true;

  private pollInterval: NodeJS.Timeout | null = null;
  private candleEngine: CandleEngine;
  private topOrderBookPairs = ['XBTUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT'];

  constructor() {
    super();
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: 'KRAKEN',
      name: 'Kraken (Spot & Futures)',
      connected: false,
      status: 'DISCONNECTED',
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: 0,
      isProductionReady: true,
    };
  }

  public async connect(): Promise<void> {
    this.updateStatus({ status: 'CONNECTING' });
    try {
      await this.fetchRestSnapshot();
      this.startRestSync();
    } catch (e: any) {
      console.warn('[KrakenConnector] Connection issue:', e.message);
      this.updateStatus({ status: 'ERROR', error: e.message });
    }
  }

  public async disconnect(): Promise<void> {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.updateStatus({ connected: false, status: 'DISCONNECTED' });
  }

  public subscribeSymbols(symbols: string[], _marketType: MarketType): void {
    for (const s of symbols) {
      const up = s.toUpperCase();
      if (!this.topOrderBookPairs.includes(up)) this.topOrderBookPairs.push(up);
    }
  }

  public unsubscribeSymbols(symbols: string[], _marketType: MarketType): void {
    const rem = new Set(symbols.map((s) => s.toUpperCase()));
    this.topOrderBookPairs = this.topOrderBookPairs.filter((s) => !rem.has(s));
  }

  private async fetchRestSnapshot(): Promise<void> {
    const start = Date.now();
    let totalLoaded = 0;

    try {
      const spotRes = await fetch('https://api.kraken.com/0/public/Ticker', { signal: AbortSignal.timeout(9000) });
      if (spotRes.ok) {
        const json = await spotRes.json();
        const result = json?.result;
        if (result && typeof result === 'object') {
          const now = Date.now();
          for (const [rawPair, d] of Object.entries<any>(result)) {
            const lastPrice = parseFloat(d.c?.[0] || '0');
            if (!lastPrice || isNaN(lastPrice)) continue;
            const open24h = parseFloat(d.o || '0');
            const high24h = parseFloat(d.h?.[1] || String(lastPrice));
            const low24h = parseFloat(d.l?.[1] || String(lastPrice));
            const volBase = parseFloat(d.v?.[1] || '0');
            const volUsd = volBase * lastPrice;
            if (volUsd < 1000) continue;

            const symbol = normalizeKrakenSymbol(rawPair);
            const parsed = parseSymbolPair(symbol);
            const changePct = open24h > 0 ? +(((lastPrice - open24h) / open24h) * 100).toFixed(2) : 0;
            const spreadPercent = computeSpreadPercent(parseFloat(d.b?.[0] || '0'), parseFloat(d.a?.[0] || '0'));

            this.candleEngine.recordPriceUpdate('KRAKEN', 'SPOT', symbol, lastPrice, volBase, now, volUsd);
            const timeframeChanges = this.candleEngine.computeTimeframeChanges('KRAKEN', 'SPOT', symbol, lastPrice, changePct);

            const ticker: MarketTicker = {
              symbol,
              baseAsset: parsed.baseAsset,
              quoteAsset: parsed.quoteAsset,
              exchange: 'KRAKEN',
              marketType: 'SPOT',
              category: 'CRYPTO',
              lastPrice,
              percentageChange: changePct,
              changesByTimeframe: timeframeChanges,
              volumeUsd: volUsd,
              volume24h: volBase,
              high24h,
              low24h,
              spreadPercent,
              volatility24h: low24h > 0 ? +(((high24h - low24h) / low24h) * 100).toFixed(2) : undefined,
              timestamp: now,
              isLive: true,
            };
            this.emitTicker(ticker);
            totalLoaded++;
          }
        }
      }

      const futRes = await fetch('https://futures.kraken.com/derivatives/api/v3/tickers', { signal: AbortSignal.timeout(9000) });
      if (futRes.ok) {
        const json = await futRes.json();
        const list: any[] = Array.isArray(json?.tickers) ? json.tickers : [];
        const now = Date.now();
        for (const item of list) {
          const rawSym = String(item.symbol || '');
          if (!rawSym.startsWith('PF_') && !rawSym.startsWith('PI_')) continue;
          const lastPrice = parseFloat(item.last || item.markPrice || '0');
          if (!lastPrice || isNaN(lastPrice)) continue;
          const volQuote = parseFloat(item.volumeQuote || '0');
          const volBase = parseFloat(item.vol24h || '0');
          const volUsd = volQuote > 0 ? volQuote : volBase * lastPrice;
          if (volUsd < 1000) continue;

          const symbol = normalizeKrakenSymbol(rawSym);
          const parsed = parseSymbolPair(symbol);
          const open24h = parseFloat(item.open24h || '0');
          const changePct = open24h > 0 ? +(((lastPrice - open24h) / open24h) * 100).toFixed(2) : 0;
          const markPrice = item.markPrice ? parseFloat(item.markPrice) : lastPrice;
          const fundingRate = item.fundingRate !== undefined ? parseFloat(item.fundingRate) : undefined;
          const openInterest = item.openInterest ? parseFloat(item.openInterest) * lastPrice : undefined;
          const spreadPercent = computeSpreadPercent(parseFloat(item.bid || '0'), parseFloat(item.ask || '0'));

          this.candleEngine.recordPriceUpdate('KRAKEN', 'FUTURES', symbol, lastPrice, volBase, now, volUsd, openInterest);
          const timeframeChanges = this.candleEngine.computeTimeframeChanges('KRAKEN', 'FUTURES', symbol, lastPrice, changePct);

          const ticker: MarketTicker = {
            symbol,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            exchange: 'KRAKEN',
            marketType: 'FUTURES',
            category: 'CRYPTO',
            lastPrice,
            markPrice,
            percentageChange: changePct,
            changesByTimeframe: timeframeChanges,
            volumeUsd: volUsd,
            volume24h: volBase,
            high24h: lastPrice,
            low24h: lastPrice,
            spreadPercent,
            fundingRate,
            openInterest,
            timestamp: now,
            isLive: true,
          };
          this.emitTicker(ticker);
          totalLoaded++;
        }
      }

      for (const pair of this.topOrderBookPairs.slice(0, 5)) {
        this.fetchOrderBookRest(pair);
      }

      if (totalLoaded > 0) {
        this.updateStatus({
          connected: true,
          status: 'CONNECTED',
          pingMs: Date.now() - start,
          lastMessageAt: Date.now(),
          subscribedSymbolsCount: totalLoaded,
        });
      }
    } catch (e: any) {
      console.warn('[KrakenConnector] REST fetch note:', e.message);
    }
  }

  private async fetchOrderBookRest(pair: string): Promise<void> {
    try {
      const res = await fetch(`https://api.kraken.com/0/public/Depth?pair=${encodeURIComponent(pair)}&count=25`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return;
      const json = await res.json();
      const book = json?.result ? Object.values<any>(json.result)[0] : null;
      if (!book || !Array.isArray(book.bids) || !Array.isArray(book.asks)) return;

      const bids: OrderBookLevel[] = book.bids
        .map((b: any[]) => {
          const price = parseFloat(b[0]);
          const amount = parseFloat(b[1]);
          return { price, amount, usdVolume: price * amount };
        })
        .filter((l: OrderBookLevel) => l.price > 0 && l.amount > 0)
        .sort((a: OrderBookLevel, b: OrderBookLevel) => b.price - a.price);

      const asks: OrderBookLevel[] = book.asks
        .map((a: any[]) => {
          const price = parseFloat(a[0]);
          const amount = parseFloat(a[1]);
          return { price, amount, usdVolume: price * amount };
        })
        .filter((l: OrderBookLevel) => l.price > 0 && l.amount > 0)
        .sort((a: OrderBookLevel, b: OrderBookLevel) => a.price - b.price);

      const bestBid = bids[0]?.price || 0;
      const bestAsk = asks[0]?.price || 0;
      const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(4) : 0;
      const spreadPercent = bestBid > 0 ? +((spread / bestBid) * 100).toFixed(4) : 0;

      const snapshot: OrderBookSnapshot = {
        symbol: normalizeKrakenSymbol(pair),
        exchange: 'KRAKEN',
        marketType: 'SPOT',
        bids,
        asks,
        spread,
        spreadPercent,
        timestamp: Date.now(),
      };
      this.emitOrderBook(snapshot);
    } catch {
    }
  }

  private startRestSync(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
    let inFlight = false;
    this.pollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot().finally(() => { inFlight = false; });
    }, 3000);
  }
}

export class BingXConnector extends BaseExchangeConnector {
  public readonly exchangeId: ExchangeId = 'BINGX';
  public readonly name = 'BingX (Spot & Futures)';
  public readonly isProductionReady = true;

  private pollInterval: NodeJS.Timeout | null = null;
  private candleEngine: CandleEngine;
  private topOrderBookPairs = ['BTC-USDT', 'ETH-USDT', 'SOL-USDT', 'XRP-USDT', 'DOGE-USDT'];

  constructor() {
    super();
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: 'BINGX',
      name: 'BingX (Spot & Futures)',
      connected: false,
      status: 'DISCONNECTED',
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: 0,
      isProductionReady: true,
    };
  }

  public async connect(): Promise<void> {
    this.updateStatus({ status: 'CONNECTING' });
    try {
      await this.fetchRestSnapshot();
      this.startRestSync();
    } catch (e: any) {
      console.warn('[BingXConnector] Connection issue:', e.message);
      this.updateStatus({ status: 'ERROR', error: e.message });
    }
  }

  public async disconnect(): Promise<void> {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.updateStatus({ connected: false, status: 'DISCONNECTED' });
  }

  public subscribeSymbols(symbols: string[], _marketType: MarketType): void {
    for (const s of symbols) {
      const formatted = s.includes('-') ? s.toUpperCase() : s.toUpperCase().replace(/USDT$/, '-USDT');
      if (!this.topOrderBookPairs.includes(formatted)) this.topOrderBookPairs.push(formatted);
    }
  }

  public unsubscribeSymbols(symbols: string[], _marketType: MarketType): void {
    const rem = new Set(symbols.map((s) => s.toUpperCase()));
    this.topOrderBookPairs = this.topOrderBookPairs.filter((s) => !rem.has(s) && !rem.has(s.replace('-', '')));
  }

  private async fetchRestSnapshot(): Promise<void> {
    const start = Date.now();
    let totalLoaded = 0;

    try {
      const spotRes = await fetch('https://open-api.bingx.com/openApi/spot/v1/ticker/24hr', {
        signal: AbortSignal.timeout(9000),
      });
      if (spotRes.ok) {
        const json = await spotRes.json();
        const list: any[] = Array.isArray(json?.data) ? json.data : [];
        const now = Date.now();
        for (const item of list) {
          const lastPrice = parseFloat(item.lastPrice || '0');
          if (!lastPrice || isNaN(lastPrice)) continue;
          const volBase = parseFloat(item.volume || '0');
          const quoteVol = parseFloat(item.quoteVolume || '0');
          const volUsd = quoteVol > 0 ? quoteVol : volBase * lastPrice;
          if (volUsd < 1000) continue;

          const parsed = parseSymbolPair(String(item.symbol || ''));
          const symbol = parsed.symbol;
          const rawPct = String(item.priceChangePercent || '0').replace('%', '');
          const changePct = parseFloat(rawPct) || 0;
          const high24h = parseFloat(item.highPrice || String(lastPrice));
          const low24h = parseFloat(item.lowPrice || String(lastPrice));
          const spreadPercent = computeSpreadPercent(parseFloat(item.bidPrice || '0'), parseFloat(item.askPrice || '0'));

          this.candleEngine.recordPriceUpdate('BINGX', 'SPOT', symbol, lastPrice, volBase, now, volUsd);
          const timeframeChanges = this.candleEngine.computeTimeframeChanges('BINGX', 'SPOT', symbol, lastPrice, changePct);

          this.emitTicker({
            symbol,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            exchange: 'BINGX',
            marketType: 'SPOT',
            category: 'CRYPTO',
            lastPrice,
            percentageChange: +changePct.toFixed(2),
            changesByTimeframe: timeframeChanges,
            volumeUsd: volUsd,
            volume24h: volBase,
            high24h,
            low24h,
            spreadPercent,
            volatility24h: low24h > 0 ? +(((high24h - low24h) / low24h) * 100).toFixed(2) : undefined,
            timestamp: now,
            isLive: true,
          });
          totalLoaded++;
        }
      }

      const [swapRes, premRes] = await Promise.allSettled([
        fetch('https://open-api.bingx.com/openApi/swap/v2/quote/ticker', {
          signal: AbortSignal.timeout(12000),
        }),
        fetch('https://open-api.bingx.com/openApi/swap/v2/quote/premiumIndex', {
          signal: AbortSignal.timeout(12000),
        }),
      ]);
      const bingxPrem = new Map<string, { markPrice: number; fundingRate: number; nextFundingTime?: number }>();
      if (premRes.status === 'fulfilled' && premRes.value.ok) {
        const pJson = await premRes.value.json();
        const pList: any[] = Array.isArray(pJson?.data) ? pJson.data : [];
        for (const p of pList) {
          const fr = parseFloat(p.lastFundingRate);
          if (p.symbol && Number.isFinite(fr)) {
            const mp = parseFloat(p.markPrice || '0');
            const nft = Number(p.nextFundingTime);
            bingxPrem.set(String(p.symbol).toUpperCase(), {
              markPrice: mp,
              fundingRate: fr,
              nextFundingTime: Number.isFinite(nft) ? nft : undefined,
            });
          }
        }
      }
      if (swapRes.status === 'fulfilled' && swapRes.value.ok) {
        const json = await swapRes.value.json();
        const list: any[] = Array.isArray(json?.data) ? json.data : [];
        const now = Date.now();
        for (const item of list) {
          const lastPrice = parseFloat(item.lastPrice || '0');
          if (!lastPrice || isNaN(lastPrice)) continue;
          const volBase = parseFloat(item.volume || '0');
          const quoteVol = parseFloat(item.quoteVolume || '0');
          const volUsd = quoteVol > 0 ? quoteVol : volBase * lastPrice;
          if (volUsd < 1000) continue;

          const rawSym = String(item.symbol || '').toUpperCase();
          const parsed = parseSymbolPair(rawSym);
          const symbol = parsed.symbol;
          const changePct = parseFloat(String(item.priceChangePercent || '0').replace('%', '')) || 0;
          const high24h = parseFloat(item.highPrice || String(lastPrice));
          const low24h = parseFloat(item.lowPrice || String(lastPrice));
          const spreadPercent = computeSpreadPercent(parseFloat(item.bidPrice || '0'), parseFloat(item.askPrice || '0'));
          const prem = bingxPrem.get(rawSym);

          this.candleEngine.recordPriceUpdate('BINGX', 'FUTURES', symbol, lastPrice, volBase, now, volUsd);
          const timeframeChanges = this.candleEngine.computeTimeframeChanges('BINGX', 'FUTURES', symbol, lastPrice, changePct);

          this.emitTicker({
            symbol,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            exchange: 'BINGX',
            marketType: 'FUTURES',
            category: 'CRYPTO',
            lastPrice,
            markPrice: prem?.markPrice || lastPrice,
            fundingRate: prem?.fundingRate,
            nextFundingTime: prem?.nextFundingTime,
            percentageChange: +changePct.toFixed(2),
            changesByTimeframe: timeframeChanges,
            volumeUsd: volUsd,
            volume24h: volBase,
            high24h,
            low24h,
            spreadPercent,
            volatility24h: low24h > 0 ? +(((high24h - low24h) / low24h) * 100).toFixed(2) : undefined,
            timestamp: now,
            isLive: true,
          });
          totalLoaded++;
        }
      }

      for (const pair of this.topOrderBookPairs.slice(0, 5)) {
        this.fetchOrderBookRest(pair);
      }

      if (totalLoaded > 0) {
        this.updateStatus({
          connected: true,
          status: 'CONNECTED',
          pingMs: Date.now() - start,
          lastMessageAt: Date.now(),
          subscribedSymbolsCount: totalLoaded,
        });
      }
    } catch (e: any) {
      console.warn('[BingXConnector] REST fetch note:', e.message);
    }
  }

  private async fetchOrderBookRest(pair: string): Promise<void> {
    try {
      const res = await fetch(`https://open-api.bingx.com/openApi/swap/v2/quote/depth?symbol=${encodeURIComponent(pair)}&limit=20`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return;
      const json = await res.json();
      const data = json?.data;
      if (!data || !Array.isArray(data.bids) || !Array.isArray(data.asks)) return;

      const bids: OrderBookLevel[] = data.bids
        .map((b: any[]) => {
          const price = parseFloat(b[0]);
          const amount = parseFloat(b[1]);
          return { price, amount, usdVolume: price * amount };
        })
        .filter((l: OrderBookLevel) => l.price > 0 && l.amount > 0)
        .sort((a: OrderBookLevel, b: OrderBookLevel) => b.price - a.price);

      const asks: OrderBookLevel[] = data.asks
        .map((a: any[]) => {
          const price = parseFloat(a[0]);
          const amount = parseFloat(a[1]);
          return { price, amount, usdVolume: price * amount };
        })
        .filter((l: OrderBookLevel) => l.price > 0 && l.amount > 0)
        .sort((a: OrderBookLevel, b: OrderBookLevel) => a.price - b.price);

      const bestBid = bids[0]?.price || 0;
      const bestAsk = asks[0]?.price || 0;
      const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(4) : 0;
      const spreadPercent = bestBid > 0 ? +((spread / bestBid) * 100).toFixed(4) : 0;

      this.emitOrderBook({
        symbol: parseSymbolPair(pair).symbol,
        exchange: 'BINGX',
        marketType: 'FUTURES',
        bids,
        asks,
        spread,
        spreadPercent,
        timestamp: Date.now(),
      });
    } catch {
    }
  }

  private startRestSync(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
    let inFlight = false;
    this.pollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot().finally(() => { inFlight = false; });
    }, 2000);
  }
}

export class LighterConnector extends BaseExchangeConnector {
  public readonly exchangeId: ExchangeId = 'LIGHTER';
  public readonly name = 'Lighter (Perp DEX)';
  public readonly isProductionReady = true;

  private pollInterval: NodeJS.Timeout | null = null;
  private candleEngine: CandleEngine;

  constructor() {
    super();
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: 'LIGHTER',
      name: 'Lighter (Perp DEX)',
      connected: false,
      status: 'DISCONNECTED',
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: 0,
      isProductionReady: true,
    };
  }

  public async connect(): Promise<void> {
    this.updateStatus({ status: 'CONNECTING' });
    try {
      await this.fetchRestSnapshot();
      this.startRestSync();
    } catch (e: any) {
      console.warn('[LighterConnector] Connection issue:', e.message);
      this.updateStatus({ status: 'ERROR', error: e.message });
    }
  }

  public async disconnect(): Promise<void> {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.updateStatus({ connected: false, status: 'DISCONNECTED' });
  }

  public subscribeSymbols(_symbols: string[], _marketType: MarketType): void {}
  public unsubscribeSymbols(_symbols: string[], _marketType: MarketType): void {}

  private async fetchRestSnapshot(): Promise<void> {
    const start = Date.now();
    let totalLoaded = 0;

    try {
      const [detailsRes, fundingRes] = await Promise.allSettled([
        fetch('https://mainnet.zklighter.elliot.ai/api/v1/orderBookDetails', {
          signal: AbortSignal.timeout(12000),
        }),
        fetch('https://mainnet.zklighter.elliot.ai/api/v1/funding-rates', {
          signal: AbortSignal.timeout(12000),
        }),
      ]);
      if (detailsRes.status !== 'fulfilled' || !detailsRes.value.ok) return;
      const fundingByMarketId = new Map<number, number>();
      if (fundingRes.status === 'fulfilled' && fundingRes.value.ok) {
        const fJson = await fundingRes.value.json();
        const rates: any[] = Array.isArray(fJson?.funding_rates) ? fJson.funding_rates : [];
        for (const r of rates) {
          if (r.exchange === 'lighter' && r.market_id !== undefined && Number.isFinite(Number(r.rate))) {
            fundingByMarketId.set(Number(r.market_id), Number(r.rate));
          }
        }
      }
      const json = await detailsRes.value.json();
      const details: any[] = Array.isArray(json?.order_book_details)
        ? json.order_book_details
        : Array.isArray(json)
          ? json
          : [];

      const now = Date.now();
      for (const m of details) {
        if (m.status && m.status !== 'active') continue;
        const lastPrice = parseFloat(m.last_trade_price || '0');
        if (!lastPrice || isNaN(lastPrice)) continue;

        const rawSym = String(m.symbol || '').toUpperCase();
        if (!rawSym) continue;
        const symbol = rawSym.endsWith('USDC') || rawSym.endsWith('USDT') ? rawSym : `${rawSym}USDC`;
        const parsed = parseSymbolPair(symbol);

        const volQuote = parseFloat(m.daily_quote_token_volume || '0');
        const volBase = parseFloat(m.daily_base_token_volume || '0');
        const volUsd = volQuote > 0 ? volQuote : volBase * lastPrice;
        const changePct = parseFloat(m.daily_price_change || '0') || 0;
        const high24h = parseFloat(m.daily_price_high || String(lastPrice));
        const low24h = parseFloat(m.daily_price_low || String(lastPrice));
        const openInterest = m.open_interest ? parseFloat(m.open_interest) * lastPrice : undefined;
        const fundingRate = m.market_id !== undefined ? fundingByMarketId.get(Number(m.market_id)) : undefined;

        this.candleEngine.recordPriceUpdate('LIGHTER', 'FUTURES', symbol, lastPrice, volBase, now, volUsd, openInterest);
        const timeframeChanges = this.candleEngine.computeTimeframeChanges('LIGHTER', 'FUTURES', symbol, lastPrice, changePct);

        this.emitTicker({
          symbol,
          baseAsset: parsed.baseAsset,
          quoteAsset: parsed.quoteAsset,
          exchange: 'LIGHTER',
          marketType: 'FUTURES',
          category: 'CRYPTO',
          lastPrice,
          markPrice: lastPrice,
          fundingRate,
          percentageChange: +changePct.toFixed(2),
          changesByTimeframe: timeframeChanges,
          volumeUsd: volUsd,
          volume24h: volBase,
          high24h,
          low24h,
          openInterest,
          volatility24h: low24h > 0 ? +(((high24h - low24h) / low24h) * 100).toFixed(2) : undefined,
          timestamp: now,
          isLive: true,
        });
        totalLoaded++;
      }

      if (totalLoaded > 0) {
        this.updateStatus({
          connected: true,
          status: 'CONNECTED',
          pingMs: Date.now() - start,
          lastMessageAt: Date.now(),
          subscribedSymbolsCount: totalLoaded,
        });
      }
    } catch (e: any) {
      console.warn('[LighterConnector] REST fetch note:', e.message);
    }
  }

  private startRestSync(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
    let inFlight = false;
    this.pollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot().finally(() => { inFlight = false; });
    }, 2000);
  }
}
