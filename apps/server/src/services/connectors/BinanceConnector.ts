import WebSocket from 'ws';
import { ExchangeId, MarketTicker, MarketType, OrderBookLevel, OrderBookSnapshot, Trade } from '../../types/index.js';
import { CandleEngine } from '../market-data/CandleEngine.js';
import { BaseExchangeConnector } from './ExchangeConnector.js';
import { computeSpreadPercent, parseSymbolPair } from '../../utils/symbolParser.js';

export class BinanceConnector extends BaseExchangeConnector {
  public readonly exchangeId: ExchangeId = 'BINANCE';
  public readonly name = 'Binance';
  public readonly isProductionReady = true;

  private spotWs: WebSocket | null = null;
  private futuresWs: WebSocket | null = null;

  private static readonly DEFAULT_SYMBOLS = [
    'BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT',
    'DOGEUSDT', 'ADAUSDT', 'AVAXUSDT', 'LINKUSDT', 'SUIUSDT',
    'TRXUSDT', 'DOTUSDT', 'NEARUSDT', 'APTUSDT', 'ARBUSDT',
    'OPUSDT', 'LTCUSDT', 'UNIUSDT', 'ATOMUSDT', 'FILUSDT',
    'INJUSDT', 'WIFUSDT', 'FETUSDT', 'RENDERUSDT', 'TAOUSDT',
    'AAVEUSDT', 'ENAUSDT', 'TIAUSDT', 'SEIUSDT', 'JUPUSDT'
  ];

  private spotSubscribedSymbols = new Set<string>(BinanceConnector.DEFAULT_SYMBOLS);
  private futuresSubscribedSymbols = new Set<string>(BinanceConnector.DEFAULT_SYMBOLS);

  private reconnectAttempts = 0;
  private maxReconnectDelay = 30000;
  private isConnecting = false;
  private pingInterval: NodeJS.Timeout | null = null;
  private pollingInterval: NodeJS.Timeout | null = null;
  private klineRefreshInterval: NodeJS.Timeout | null = null;
  private disposed = false;

  private candleEngine: CandleEngine;

  private futuresMarkPrices = new Map<string, { markPrice: number; fundingRate: number; nextFundingTime: number }>();
  private futuresOpenInterestUsd = new Map<string, number>();
  private oiInterval: NodeJS.Timeout | null = null;
  private oiBackoffUntil = 0;

  // ---- Shared Binance Futures REST limiter -------------------------------------------------
  // Binance allows 2400 weight/min per IP; exceeding it yields 429 and, if ignored, a 418 IP ban.
  // Everything hitting fapi.binance.com goes through fapiFetch(): a token bucket (~1200 weight/min,
  // half the cap) plus a global pause that honours Retry-After on 429/418.
  private fapiTokens = 120;
  private fapiLastRefill = Date.now();
  private fapiBlockedUntil = 0;

  private async fapiFetch(url: string, timeoutMs = 8000, weight = 1): Promise<Response | null> {
    const FAPI_RATE_PER_SEC = 20;
    const FAPI_BURST = 120;
    for (;;) {
      if (this.disposed) return null;
      const now = Date.now();
      if (now < this.fapiBlockedUntil) return null;
      this.fapiTokens = Math.min(FAPI_BURST, this.fapiTokens + ((now - this.fapiLastRefill) / 1000) * FAPI_RATE_PER_SEC);
      this.fapiLastRefill = now;
      if (this.fapiTokens >= weight) {
        this.fapiTokens -= weight;
        break;
      }
      await new Promise((r) => setTimeout(r, Math.ceil(((weight - this.fapiTokens) / FAPI_RATE_PER_SEC) * 1000) + 5));
    }
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 429 || res.status === 418) {
        const retryAfter = parseInt(res.headers.get('retry-after') || '', 10);
        const waitMs = Number.isFinite(retryAfter) ? retryAfter * 1000 : res.status === 418 ? 5 * 60_000 : 60_000;
        this.fapiBlockedUntil = Date.now() + waitMs;
        this.oiBackoffUntil = this.fapiBlockedUntil;
        console.warn(`[BinanceConnector] Futures REST ${res.status}: pausing REST for ${Math.round(waitMs / 1000)}s (WebSocket data continues)`);
        return null;
      }
      const used = parseInt(res.headers.get('x-mbx-used-weight-1m') || '', 10);
      if (Number.isFinite(used) && used > 1800) {
        // Close to the cap: back off until the minute window rolls over.
        this.fapiBlockedUntil = Math.max(this.fapiBlockedUntil, Date.now() + 15_000);
      }
      return res;
    } catch {
      return null;
    }
  }

  /**
   * Binance has no bulk open-interest endpoint, so poll per symbol (weight 1 each) in small
   * concurrent batches, ordered by 24h volume. ~500 symbols per cycle stays far below the 2400/min cap.
   */
  private startOpenInterestPoller(): void {
    if (this.oiInterval) clearInterval(this.oiInterval);
    let running = false;
    const cycle = async () => {
      if (running || this.disposed || Date.now() < this.oiBackoffUntil) return;
      running = true;
      try {
        const symbols = Array.from(this.latestFuturesItems.entries())
          .filter(([s]) => s.endsWith('USDT') || s.endsWith('USDC'))
          .sort((a, b) => parseFloat(b[1].quoteVolume || '0') - parseFloat(a[1].quoteVolume || '0'))
          .map(([s]) => s)
          .slice(0, 250);
        const BATCH = 6;
        for (let i = 0; i < symbols.length && !this.disposed; i += BATCH) {
          if (Date.now() < this.oiBackoffUntil) break;
          await Promise.all(
            symbols.slice(i, i + BATCH).map(async (sym) => {
              try {
                const res = await this.fapiFetch(`https://fapi.binance.com/fapi/v1/openInterest?symbol=${sym}`, 4000, 1);
                if (!res) return;
                if (!res.ok) return;
                const j: any = await res.json();
                const contracts = parseFloat(j.openInterest);
                const mark = this.futuresMarkPrices.get(sym)?.markPrice ?? parseFloat(this.latestFuturesItems.get(sym)?.lastPrice || '0');
                if (Number.isFinite(contracts) && mark > 0) this.futuresOpenInterestUsd.set(sym, contracts * mark);
              } catch {
                // transient network error: keep previous value
              }
            }),
          );
          await new Promise((r) => setTimeout(r, 250));
        }
      } finally {
        running = false;
      }
    };
    void cycle();
    this.oiInterval = setInterval(() => void cycle(), 120_000);
    if (this.oiInterval.unref) this.oiInterval.unref();
  }
  private futuresBookTickers = new Map<string, { bid: number; ask: number }>();
  private spotSymbols = new Set<string>();
  private latestFuturesItems = new Map<string, any>();
  private latestSpotItems = new Map<string, any>();
  private backfillRunning = false;

  constructor() {
    super();
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: 'BINANCE',
      name: 'Binance (Spot & Futures)',
      connected: false,
      status: 'DISCONNECTED',
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.spotSubscribedSymbols.size + this.futuresSubscribedSymbols.size,
      isProductionReady: true
    };
  }

  public async connect(): Promise<void> {
    if (this.isConnecting || this.status.connected) return;
    this.disposed = false;
    this.isConnecting = true;
    this.updateStatus({ status: 'RECONNECTING' });

    try {
      await this.fetchInitialRestData();

      this.initSpotWebSocket();
      this.initFuturesWebSocket();

      this.startHeartbeat();

      this.startRestPoller();
      this.startOpenInterestPoller();

      this.isConnecting = false;
    } catch (err: any) {
      console.error('[BinanceConnector] Connection error:', err.message);
      this.isConnecting = false;
      this.updateStatus({ status: 'ERROR', error: err.message });
      this.scheduleReconnect();
    }
  }

  public async disconnect(): Promise<void> {
    this.disposed = true;
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.pollingInterval) clearInterval(this.pollingInterval);
    if (this.klineRefreshInterval) clearInterval(this.klineRefreshInterval);
    if (this.oiInterval) clearInterval(this.oiInterval);

    if (this.spotWs) {
      this.spotWs.removeAllListeners();
      this.spotWs.close();
      this.spotWs = null;
    }

    if (this.futuresWs) {
      this.futuresWs.removeAllListeners();
      this.futuresWs.close();
      this.futuresWs = null;
    }

    this.updateStatus({ connected: false, status: 'DISCONNECTED' });
  }

  public subscribeSymbols(symbols: string[], marketType: MarketType): void {
    const targetSet = marketType === 'SPOT' ? this.spotSubscribedSymbols : this.futuresSubscribedSymbols;
    let changed = false;

    for (const sym of symbols) {
      const upper = sym.toUpperCase();
      if (!targetSet.has(upper)) {
        targetSet.add(upper);
        changed = true;
      }
    }

    if (changed) {
      this.updateStatus({
        subscribedSymbolsCount: this.spotSubscribedSymbols.size + this.futuresSubscribedSymbols.size
      });
      if (this.status.connected) {
        if (marketType === 'SPOT') this.reconnectSpotWs();
        else this.reconnectFuturesWs();
      }
    }
  }

  public unsubscribeSymbols(symbols: string[], marketType: MarketType): void {
    const targetSet = marketType === 'SPOT' ? this.spotSubscribedSymbols : this.futuresSubscribedSymbols;
    for (const sym of symbols) {
      targetSet.delete(sym.toUpperCase());
    }
    this.updateStatus({
      subscribedSymbolsCount: this.spotSubscribedSymbols.size + this.futuresSubscribedSymbols.size
    });
  }

  private async fetchInitialRestData(): Promise<void> {
    try {
      const fetchWithTimeout = async (url: string, ms = 3500, weight = 1) => {
        if (url.includes('fapi.binance.com')) return this.fapiFetch(url, ms, weight);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), ms);
        try {
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(timeoutId);
          return res;
        } catch (e) {
          clearTimeout(timeoutId);
          return null;
        }
      };

      let activeCount = 0;
      const spotBackfillCandidates: Array<{ symbol: string; vol: number }> = [];
      const spotRes = await fetchWithTimeout('https://api.binance.com/api/v3/ticker/24hr', 10000);
      if (spotRes && spotRes.ok) {
        const data: any[] = await spotRes.json();
        for (const item of data) {
          const lastPrice = parseFloat(item.lastPrice || '0');
          const quoteVol = parseFloat(item.quoteVolume || '0');
          const baseVol = parseFloat(item.volume || '0');
          if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.spotSubscribedSymbols.has(item.symbol))) {
            const sym = String(item.symbol).toUpperCase();
            this.spotSymbols.add(sym);
            this.latestSpotItems.set(sym, item);
            if (sym.endsWith('USDT') && quoteVol > 0) {
              spotBackfillCandidates.push({ symbol: sym, vol: quoteVol });
            }
            const ticker = this.normalizeBinance24hr(item, 'SPOT');
            this.emitTicker(ticker);
            activeCount++;
          }
        }
      }

      const fapiPremiumRes = await fetchWithTimeout('https://fapi.binance.com/fapi/v1/premiumIndex', 10000, 10);
      if (fapiPremiumRes && fapiPremiumRes.ok) {
        const premiumData: any[] = await fapiPremiumRes.json();
        for (const p of premiumData) {
          this.futuresMarkPrices.set(p.symbol, {
            markPrice: parseFloat(p.markPrice),
            fundingRate: parseFloat(p.lastFundingRate),
            nextFundingTime: p.nextFundingTime
          });
        }
      }

      const fapiBookRes = await fetchWithTimeout('https://fapi.binance.com/fapi/v1/ticker/bookTicker', 10000, 5);
      if (fapiBookRes && fapiBookRes.ok) {
        const bookData: any[] = await fapiBookRes.json();
        for (const b of bookData) {
          const bid = parseFloat(b.bidPrice || '0');
          const ask = parseFloat(b.askPrice || '0');
          if (bid > 0 && ask > 0) {
            this.futuresBookTickers.set(b.symbol, { bid, ask });
          }
        }
      }

      const futuresBackfillCandidates: Array<{ symbol: string; vol: number }> = [];
      const futuresRes = await fetchWithTimeout('https://fapi.binance.com/fapi/v1/ticker/24hr', 10000, 40);
      if (futuresRes && futuresRes.ok) {
        const fData: any[] = await futuresRes.json();
        for (const item of fData) {
          const lastPrice = parseFloat(item.lastPrice || '0');
          const quoteVol = parseFloat(item.quoteVolume || '0');
          const baseVol = parseFloat(item.volume || '0');
          if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.futuresSubscribedSymbols.has(item.symbol))) {
            const sym = String(item.symbol).toUpperCase();
            this.latestFuturesItems.set(sym, item);
            futuresBackfillCandidates.push({ symbol: sym, vol: quoteVol });
            const ticker = this.normalizeBinance24hr(item, 'FUTURES');
            this.emitTicker(ticker);
            activeCount++;
          }
        }
      }

      const alphaCount = await this.fetchBinanceAlphaTokens();
      activeCount += alphaCount;

      if (activeCount > 0) {
        this.updateStatus({ subscribedSymbolsCount: activeCount });
      }

      const sortedFutures = futuresBackfillCandidates
        .sort((a, b) => b.vol - a.vol)
        .map((c) => c.symbol);
      const sortedSpot = spotBackfillCandidates
        .sort((a, b) => b.vol - a.vol)
        .slice(0, 250)
        .map((c) => c.symbol);

      void this.runInitialKlineBackfill(sortedFutures, sortedSpot);
    } catch (err: any) {
      console.warn('[BinanceConnector] Initial REST fetch notice:', err.message);
    }
  }

  private initSpotWebSocket(): void {
    const streams: string[] = ['!ticker@arr'];
    for (const symbol of this.spotSubscribedSymbols) {
      const s = symbol.toLowerCase();
      streams.push(`${s}@depth20@100ms`);
      streams.push(`${s}@trade`);
    }

    if (streams.length === 0) return;

    const url = `wss://stream.binance.com:9443/stream?streams=${streams.join('/')}`;
    const startTime = Date.now();

    try {
      this.spotWs = new WebSocket(url);

      this.spotWs.on('open', () => {
        const latency = Date.now() - startTime;
        this.reconnectAttempts = 0;
        this.updateStatus({ connected: true, status: 'CONNECTED', pingMs: latency, lastMessageAt: Date.now() });
        console.log(`[BinanceConnector] Spot WebSocket connected (${streams.length} streams, ping: ${latency}ms)`);
      });

      this.spotWs.on('message', (rawData: Buffer | string) => {
        try {
          const msg = JSON.parse(rawData.toString());
          this.handleSpotMessage(msg);
          this.updateStatus({ lastMessageAt: Date.now() });
        } catch (err) {
        }
      });

      this.spotWs.on('error', (err) => {
        console.error('[BinanceConnector] Spot WS Error:', err.message);
        this.updateStatus({ status: 'ERROR', error: err.message });
      });

      this.spotWs.on('close', () => {
        console.warn('[BinanceConnector] Spot WS closed');
        this.updateStatus({ connected: false, status: 'DISCONNECTED' });
        this.scheduleReconnect();
      });
    } catch (e: any) {
      console.error('[BinanceConnector] Could not create Spot WebSocket:', e.message);
    }
  }

  private initFuturesWebSocket(): void {
    const streams: string[] = ['!ticker@arr', '!markPrice@arr@1s', '!bookTicker'];
    for (const symbol of this.futuresSubscribedSymbols) {
      const s = symbol.toLowerCase();
      streams.push(`${s}@depth20@100ms`);
      streams.push(`${s}@aggTrade`);
    }

    if (streams.length === 0) return;

    const url = `wss://fstream.binance.com/stream?streams=${streams.join('/')}`;

    try {
      this.futuresWs = new WebSocket(url);

      this.futuresWs.on('open', () => {
        console.log(`[BinanceConnector] Futures WebSocket connected (${streams.length} streams)`);
      });

      this.futuresWs.on('message', (rawData: Buffer | string) => {
        try {
          const msg = JSON.parse(rawData.toString());
          this.handleFuturesMessage(msg);
          this.updateStatus({ lastMessageAt: Date.now() });
        } catch (err) {
        }
      });

      this.futuresWs.on('error', (err) => {
        console.error('[BinanceConnector] Futures WS Error:', err.message);
      });

      this.futuresWs.on('close', () => {
        console.warn('[BinanceConnector] Futures WS closed');
        setTimeout(() => this.reconnectFuturesWs(), 3000);
      });
    } catch (e: any) {
      console.error('[BinanceConnector] Could not create Futures WS:', e.message);
    }
  }

  private handleSpotMessage(msg: any): void {
    if (!msg || !msg.stream || !msg.data) return;
    const stream: string = msg.stream;
    const data: any = msg.data;

    if (stream === '!ticker@arr' && Array.isArray(data)) {
      for (let i = 0; i < data.length; i++) {
        const raw = data[i];
        const quoteVol = parseFloat(raw.q || '0');
        const baseVol = parseFloat(raw.v || '0');
        const lastPrice = parseFloat(raw.c || '0');
        if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.spotSubscribedSymbols.has(raw.s))) {
          this.spotSymbols.add(String(raw.s).toUpperCase());
          this.emitTicker(this.normalizeWsTicker(raw, 'SPOT'));
        }
      }
    } else if (stream.endsWith('@ticker')) {
      const ticker = this.normalizeWsTicker(data, 'SPOT');
      this.emitTicker(ticker);
    } else if (stream.endsWith('@depth20@100ms')) {
      const symbol = stream.split('@')[0].toUpperCase();
      const orderBook = this.normalizeWsDepth(symbol, data, 'SPOT');
      this.emitOrderBook(orderBook);
    } else if (stream.endsWith('@trade')) {
      const trade = this.normalizeWsTrade(data, 'SPOT');
      this.emitTrade(trade);
    }
  }

  private handleFuturesMessage(msg: any): void {
    if (!msg || !msg.stream || !msg.data) return;
    const stream: string = msg.stream;
    const data: any = msg.data;

    if (stream === '!bookTicker' && data && data.s) {
      const bid = parseFloat(data.b || '0');
      const ask = parseFloat(data.a || '0');
      if (bid > 0 && ask > 0) {
        this.futuresBookTickers.set(data.s, { bid, ask });
      }
    } else if (stream === '!markPrice@arr@1s' && Array.isArray(data)) {
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        this.futuresMarkPrices.set(d.s, {
          markPrice: parseFloat(d.p),
          fundingRate: parseFloat(d.r),
          nextFundingTime: d.T
        });
      }
    } else if (stream === '!ticker@arr' && Array.isArray(data)) {
      for (let i = 0; i < data.length; i++) {
        const raw = data[i];
        const quoteVol = parseFloat(raw.q || '0');
        const baseVol = parseFloat(raw.v || '0');
        const lastPrice = parseFloat(raw.c || '0');
        if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.futuresSubscribedSymbols.has(raw.s))) {
          this.emitTicker(this.normalizeWsTicker(raw, 'FUTURES'));
        }
      }
    } else if (stream.endsWith('@markPrice@1s')) {
      this.futuresMarkPrices.set(data.s, {
        markPrice: parseFloat(data.p),
        fundingRate: parseFloat(data.r),
        nextFundingTime: data.T
      });
    } else if (stream.endsWith('@ticker')) {
      const ticker = this.normalizeWsTicker(data, 'FUTURES');
      this.emitTicker(ticker);
    } else if (stream.endsWith('@depth20@100ms')) {
      const symbol = stream.split('@')[0].toUpperCase();
      const orderBook = this.normalizeWsDepth(symbol, data, 'FUTURES');
      this.emitOrderBook(orderBook);
    } else if (stream.endsWith('@aggTrade')) {
      const trade = this.normalizeWsTrade(data, 'FUTURES');
      this.emitTrade(trade);
    }
  }

  private normalizeBinance24hr(raw: any, marketType: MarketType): MarketTicker {
    const parsed = parseSymbolPair(raw.symbol);
    const symbol = raw.symbol;
    const baseAsset = parsed.baseAsset;
    const quoteAsset = parsed.quoteAsset;
    const lastPrice = parseFloat(raw.lastPrice || raw.c || '0');
    const priceChangePercent = parseFloat(raw.priceChangePercent || raw.P || '0');
    const volumeBase = parseFloat(raw.volume || raw.v || '0');
    const volumeQuote = parseFloat(raw.quoteVolume || raw.q || '0');
    const high24h = parseFloat(raw.highPrice || raw.h || '0');
    const low24h = parseFloat(raw.lowPrice || raw.l || '0');
    let spreadPercent = computeSpreadPercent(parseFloat(raw.bidPrice || raw.b || '0'), parseFloat(raw.askPrice || raw.a || '0'));
    if (spreadPercent === undefined && marketType === 'FUTURES') {
      const bt = this.futuresBookTickers.get(symbol);
      if (bt) spreadPercent = computeSpreadPercent(bt.bid, bt.ask);
    }

    const markData = this.futuresMarkPrices.get(symbol);
    const markPrice = marketType === 'FUTURES' ? (markData ? markData.markPrice : lastPrice) : undefined;
    const fundingRate = marketType === 'FUTURES' ? (markData ? markData.fundingRate : undefined) : undefined;
    const nextFundingTime = marketType === 'FUTURES' ? (markData ? markData.nextFundingTime : Date.now() + 4 * 3600 * 1000) : undefined;

    const timestamp = Date.now();
    const openInterest = marketType === 'FUTURES' ? this.futuresOpenInterestUsd.get(symbol) : undefined;
    this.candleEngine.recordPriceUpdate('BINANCE', marketType, symbol, lastPrice, volumeBase, timestamp, volumeQuote, openInterest);

    const indicators = this.candleEngine.computeIndicators('BINANCE', marketType, symbol, lastPrice);
    const timeframeChanges = this.candleEngine.computeTimeframeChanges('BINANCE', marketType, symbol, lastPrice, priceChangePercent);

    return {
      symbol,
      baseAsset,
      quoteAsset,
      exchange: 'BINANCE',
      marketType,
      category: 'CRYPTO',
      lastPrice,
      markPrice,
      percentageChange: priceChangePercent,
      changesByTimeframe: timeframeChanges,
      volumeUsd: volumeQuote,
      volume24h: volumeBase,
      high24h,
      low24h,
      spreadPercent,
      fundingRate,
      nextFundingTime,
      openInterest,
      volatility24h: low24h > 0 ? +(((high24h - low24h) / low24h) * 100).toFixed(2) : undefined,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
  }

  private normalizeWsTicker(raw: any, marketType: MarketType): MarketTicker {
    const parsed = parseSymbolPair(raw.s);
    const symbol = raw.s;
    const baseAsset = parsed.baseAsset;
    const quoteAsset = parsed.quoteAsset;
    const lastPrice = parseFloat(raw.c);
    const priceChangePercent = parseFloat(raw.P);
    const volumeBase = parseFloat(raw.v);
    const volumeQuote = parseFloat(raw.q);
    const high24h = parseFloat(raw.h);
    const low24h = parseFloat(raw.l);
    let spreadPercent = computeSpreadPercent(parseFloat(raw.b || '0'), parseFloat(raw.a || '0'));
    if (spreadPercent === undefined && marketType === 'FUTURES') {
      const bt = this.futuresBookTickers.get(symbol);
      if (bt) spreadPercent = computeSpreadPercent(bt.bid, bt.ask);
    }

    const markData = this.futuresMarkPrices.get(symbol);
    const markPrice = marketType === 'FUTURES' ? (markData ? markData.markPrice : lastPrice) : undefined;
    const fundingRate = marketType === 'FUTURES' ? (markData ? markData.fundingRate : undefined) : undefined;
    const nextFundingTime = marketType === 'FUTURES' ? (markData ? markData.nextFundingTime : undefined) : undefined;

    const timestamp = raw.E || Date.now();
    const openInterest = marketType === 'FUTURES' ? this.futuresOpenInterestUsd.get(symbol) : undefined;
    this.candleEngine.recordPriceUpdate('BINANCE', marketType, symbol, lastPrice, volumeBase, timestamp, volumeQuote, openInterest);

    const indicators = this.candleEngine.computeIndicators('BINANCE', marketType, symbol, lastPrice);
    const timeframeChanges = this.candleEngine.computeTimeframeChanges('BINANCE', marketType, symbol, lastPrice, priceChangePercent);

    return {
      symbol,
      baseAsset,
      quoteAsset,
      exchange: 'BINANCE',
      marketType,
      category: 'CRYPTO',
      lastPrice,
      markPrice,
      percentageChange: priceChangePercent,
      changesByTimeframe: timeframeChanges,
      volumeUsd: volumeQuote,
      volume24h: volumeBase,
      high24h,
      low24h,
      spreadPercent,
      fundingRate,
      nextFundingTime,
      openInterest,
      volatility24h: low24h > 0 ? +(((high24h - low24h) / low24h) * 100).toFixed(2) : undefined,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
  }

  private normalizeWsDepth(symbol: string, raw: any, marketType: MarketType): OrderBookSnapshot {
    const bids: OrderBookLevel[] = (raw.bids || raw.b || []).map((b: string[]) => {
      const price = parseFloat(b[0]);
      const amount = parseFloat(b[1]);
      return { price, amount, usdVolume: price * amount };
    }).filter((l: OrderBookLevel) => l.amount > 0 && l.price > 0);

    const asks: OrderBookLevel[] = (raw.asks || raw.a || []).map((a: string[]) => {
      const price = parseFloat(a[0]);
      const amount = parseFloat(a[1]);
      return { price, amount, usdVolume: price * amount };
    }).filter((l: OrderBookLevel) => l.amount > 0 && l.price > 0);

    bids.sort((a, b) => b.price - a.price);
    asks.sort((a, b) => a.price - b.price);

    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(4) : 0;
    const spreadPercent = bestBid > 0 ? +((spread / bestBid) * 100).toFixed(4) : 0;

    return {
      symbol,
      exchange: 'BINANCE',
      marketType,
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: raw.E || Date.now(),
      lastUpdateId: raw.lastUpdateId || raw.u
    };
  }

  private normalizeWsTrade(raw: any, marketType: MarketType): Trade {
    const price = parseFloat(raw.p);
    const amount = parseFloat(raw.q);
    return {
      id: String(raw.t || raw.a || Date.now()),
      symbol: raw.s,
      exchange: 'BINANCE',
      marketType,
      price,
      amount,
      usdVolume: price * amount,
      side: raw.m ? 'SELL' : 'BUY',
      timestamp: raw.T || raw.E || Date.now()
    };
  }

  private reconnectSpotWs(): void {
    if (this.spotWs) {
      this.spotWs.removeAllListeners();
      this.spotWs.close();
      this.spotWs = null;
    }
    this.initSpotWebSocket();
  }

  private reconnectFuturesWs(): void {
    if (this.futuresWs) {
      this.futuresWs.removeAllListeners();
      this.futuresWs.close();
      this.futuresWs = null;
    }
    this.initFuturesWebSocket();
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= 10) return;
    this.reconnectAttempts++;
    const delay = Math.min(this.maxReconnectDelay, 1000 * Math.pow(1.5, this.reconnectAttempts)) + Math.random() * 1000;
    console.log(`[BinanceConnector] Reconnecting in ${(delay / 1000).toFixed(1)}s (attempt ${this.reconnectAttempts})...`);
    setTimeout(() => {
      this.connect();
    }, delay);
  }

  private startHeartbeat(): void {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.spotWs && this.spotWs.readyState === WebSocket.OPEN) {
        const start = Date.now();
        this.spotWs.ping(() => {
          const latency = Date.now() - start;
          this.updateStatus({ pingMs: latency });
        });
      }
    }, 15000);
  }

  private async fetchBinanceAlphaTokens(): Promise<number> {
    try {
      const res = await fetch(
        'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list',
        { signal: AbortSignal.timeout(10000) }
      );
      if (!res.ok) return 0;
      const json: any = await res.json();
      const list: any[] = Array.isArray(json?.data) ? json.data : [];
      if (list.length === 0) return 0;

      const emittedInPass = new Set<string>();
      const timestamp = Date.now();
      let count = 0;

      for (const item of list) {
        if (item.fullyDelisted) continue;
        const lastPrice = parseFloat(item.price || '0');
        if (!Number.isFinite(lastPrice) || lastPrice <= 0) continue;

        const rawSym = String(item.symbol || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!rawSym) continue;

        const baseCandidate = rawSym.endsWith('USDT') ? rawSym : `${rawSym}USDT`;
        if (this.spotSymbols.has(baseCandidate)) continue;

        let symbol = baseCandidate;
        if (emittedInPass.has(symbol)) {
          const chainTag = String(item.chainName || item.chainId || 'A')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 4);
          symbol = `${rawSym}_${chainTag}USDT`;
          if (emittedInPass.has(symbol)) continue;
        }
        emittedInPass.add(symbol);

        if (item.alphaId) {
          this.candleEngine.registerBinanceAlphaSymbol(symbol, `${item.alphaId}USDT`);
        }

        const priceChangePercent = parseFloat(item.percentChange24h || '0') || 0;
        const volumeQuote = parseFloat(item.volume24h || '0') || 0;
        const volumeBase = lastPrice > 0 ? volumeQuote / lastPrice : 0;
        const high24h = parseFloat(item.priceHigh24h || '0') || lastPrice;
        const low24h = parseFloat(item.priceLow24h || '0') || lastPrice;

        this.candleEngine.recordPriceUpdate('BINANCE', 'SPOT', symbol, lastPrice, volumeBase, timestamp, volumeQuote);
        const indicators = this.candleEngine.computeIndicators('BINANCE', 'SPOT', symbol, lastPrice);
        const timeframeChanges = this.candleEngine.computeTimeframeChanges(
          'BINANCE',
          'SPOT',
          symbol,
          lastPrice,
          priceChangePercent
        );

        const ticker: MarketTicker = {
          symbol,
          baseAsset: rawSym,
          quoteAsset: 'USDT',
          exchange: 'BINANCE',
          marketType: 'SPOT',
          category: 'CRYPTO',
          lastPrice,
          percentageChange: priceChangePercent,
          changesByTimeframe: timeframeChanges,
          volumeUsd: volumeQuote,
          volume24h: volumeBase,
          high24h,
          low24h,
          volatility24h: low24h > 0 ? +(((high24h - low24h) / low24h) * 100).toFixed(2) : undefined,
          atr: indicators.atr,
          bbWidth: indicators.bbWidth,
          ma20Distance: indicators.ma20Distance,
          ma50Distance: indicators.ma50Distance,
          ma200Distance: indicators.ma200Distance,
          macd: indicators.macd,
          timestamp,
          isLive: true
        };

        this.emitTicker(ticker);
        count++;
      }

      if (count > 0) {
        console.log(`[BinanceConnector] Synced ${count} Binance Alpha tokens`);
      }
      return count;
    } catch (err: any) {
      console.warn('[BinanceConnector] Binance Alpha fetch notice:', err?.message || err);
      return 0;
    }
  }

  private startRestPoller(): void {
    if (this.pollingInterval) clearInterval(this.pollingInterval);
    this.pollingInterval = setInterval(async () => {
      try {
        const premiumRes = await this.fapiFetch('https://fapi.binance.com/fapi/v1/premiumIndex', 8000, 10);
        if (premiumRes && premiumRes.ok) {
          const pData: any[] = await premiumRes.json();
          for (const p of pData) {
            this.futuresMarkPrices.set(p.symbol, {
              markPrice: parseFloat(p.markPrice),
              fundingRate: parseFloat(p.lastFundingRate),
              nextFundingTime: p.nextFundingTime
            });
          }
        }
        const fTickerRes = await this.fapiFetch('https://fapi.binance.com/fapi/v1/ticker/24hr', 8000, 40);
        if (fTickerRes && fTickerRes.ok) {
          const fData: any[] = await fTickerRes.json();
          for (const item of fData) {
            const lastPrice = parseFloat(item.lastPrice || '0');
            const quoteVol = parseFloat(item.quoteVolume || '0');
            const baseVol = parseFloat(item.volume || '0');
            if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.futuresSubscribedSymbols.has(item.symbol))) {
              this.latestFuturesItems.set(String(item.symbol).toUpperCase(), item);
              this.emitTicker(this.normalizeBinance24hr(item, 'FUTURES'));
            }
          }
        }
        await this.fetchBinanceAlphaTokens();
      } catch (e) {
      }
    }, 30000);

    if (this.klineRefreshInterval) clearInterval(this.klineRefreshInterval);
    this.klineRefreshInterval = setInterval(() => {
      if (this.disposed || this.backfillRunning || Date.now() < this.fapiBlockedUntil) return;
      const futuresSymbols = Array.from(this.latestFuturesItems.entries())
        .sort((a, b) => parseFloat(b[1].quoteVolume || '0') - parseFloat(a[1].quoteVolume || '0'))
        .slice(0, 200)
        .map(([s]) => s);
      if (futuresSymbols.length > 0) {
        void this.backfillKlinesBatch('FUTURES', futuresSymbols, 5, 6, 250);
      }
    }, 5 * 60 * 1000);
  }

  private async runInitialKlineBackfill(futuresSymbols: string[], spotSymbols: string[]): Promise<void> {
    if (this.backfillRunning || this.disposed) return;
    this.backfillRunning = true;
    try {
      if (futuresSymbols.length > 0) {
        const count = await this.backfillKlinesBatch('FUTURES', futuresSymbols, 99, 6, 250);
        if (count > 0) {
          console.log(`[BinanceConnector] Backfilled 1m klines for ${count}/${futuresSymbols.length} Futures symbols`);
        }
      }
      if (!this.disposed && spotSymbols.length > 0) {
        const count = await this.backfillKlinesBatch('SPOT', spotSymbols, 99, 10, 150);
        if (count > 0) {
          console.log(`[BinanceConnector] Backfilled 1m klines for ${count}/${spotSymbols.length} Spot symbols`);
        }
      }
    } finally {
      this.backfillRunning = false;
    }
  }

  private async backfillKlinesBatch(
    marketType: MarketType,
    symbols: string[],
    limit: number,
    concurrency: number,
    batchDelayMs: number,
  ): Promise<number> {
    const baseUrl =
      marketType === 'FUTURES'
        ? 'https://fapi.binance.com/fapi/v1/klines'
        : 'https://api.binance.com/api/v3/klines';
    let successCount = 0;

    for (let i = 0; i < symbols.length; i += concurrency) {
      if (this.disposed) break;
      if (marketType === 'FUTURES' && Date.now() < this.fapiBlockedUntil) break;
      const batch = symbols.slice(i, i + concurrency);
      let rateLimited = false;

      await Promise.all(
        batch.map(async (symbol) => {
          try {
            const url = `${baseUrl}?symbol=${encodeURIComponent(symbol)}&interval=1m&limit=${limit}`;
            const res =
              marketType === 'FUTURES'
                ? await this.fapiFetch(url, 5000, 1)
                : await fetch(url, { signal: AbortSignal.timeout(5000) });
            if (!res) return;
            if (res.status === 429 || res.status === 418) {
              rateLimited = true;
              return;
            }
            if (!res.ok) return;
            const raw: any[] = await res.json();
            if (!Array.isArray(raw) || raw.length === 0) return;

            const bars = raw.map((k) => ({
              time: Number(k[0]),
              open: parseFloat(k[1]),
              high: parseFloat(k[2]),
              low: parseFloat(k[3]),
              close: parseFloat(k[4]),
              quoteVolume: parseFloat(k[7] || '0'),
              isExact: true,
            }));

            this.candleEngine.seedMinuteBars('BINANCE', marketType, symbol, bars);
            successCount++;

            const latestRaw =
              marketType === 'FUTURES'
                ? this.latestFuturesItems.get(symbol)
                : this.latestSpotItems.get(symbol);
            if (latestRaw) {
              this.emitTicker(this.normalizeBinance24hr(latestRaw, marketType));
            }
          } catch {
          }
        }),
      );

      if (rateLimited) {
        console.warn(`[BinanceConnector] Rate limited during ${marketType} kline backfill, pausing...`);
        await new Promise((r) => setTimeout(r, 5000));
      } else if (i + concurrency < symbols.length) {
        await new Promise((r) => setTimeout(r, batchDelayMs));
      }
    }

    return successCount;
  }
}
