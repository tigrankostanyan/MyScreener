import { CandleData, ExchangeId, MarketType } from '../../types/index.js';
import {
  calculateATR,
  calculateBollingerBands,
  calculateMACD,
  calculateRSI,
  calculateSMA
} from './TechnicalIndicators.js';

export interface CalculatedIndicators {
  rsi?: number;
  atr?: number;
  bbWidth?: number;
  ma20Distance?: number;
  ma50Distance?: number;
  ma200Distance?: number;
  macd?: {
    value: number;
    signal: number;
    histogram: number;
  };
}

export class CandleEngine {
  private static instance: CandleEngine;
  
  private candleStore = new Map<string, CandleData[]>();
  private timeframeCandleCache = new Map<string, { candles: CandleData[]; fetchedAt: number }>();
  private priceHistoryStore = new Map<string, { time: number; price: number; volumeUsd?: number; volDelta?: number; openInterest?: number }[]>();
  private lastVolumeUsdMap = new Map<string, number>();
  private inFlightFetches = new Map<string, Promise<CandleData[]>>();
  private binanceAlphaSymbols = new Map<string, string>();

  public registerBinanceAlphaSymbol(symbol: string, alphaTradeSymbol: string): void {
    this.binanceAlphaSymbols.set(symbol.toUpperCase(), alphaTradeSymbol);
  }

  private constructor() {}

  public static getInstance(): CandleEngine {
    if (!CandleEngine.instance) {
      CandleEngine.instance = new CandleEngine();
    }
    return CandleEngine.instance;
  }

  private getKey(exchange: ExchangeId, marketType: MarketType, symbol: string): string {
    return `${exchange}:${marketType}:${symbol.toUpperCase()}`;
  }

  private getTimeframeTtlMs(tf: string): number {
    if (tf === '1m') return 25_000;
    if (tf === '5m' || tf === '15m' || tf === '30m') return 60_000;
    if (tf === '1h') return 120_000;
    return 300_000;
  }

  private getTimeframeStepMs(tf: string): number {
    switch (tf) {
      case '1m': return 60_000;
      case '5m': return 5 * 60_000;
      case '15m': return 15 * 60_000;
      case '30m': return 30 * 60_000;
      case '4h': return 4 * 60 * 60_000;
      case '1d': return 24 * 60 * 60_000;
      default: return 60 * 60_000;
    }
  }

  private normalizeFetchTimeframe(timeframe: string): string {
    const tf = timeframe.toLowerCase();
    if (tf === '1m' || tf === '5m' || tf === '15m' || tf === '30m' || tf === '1h' || tf === '4h' || tf === '1d') {
      return tf;
    }
    return '1h';
  }

  private async fetchExchangeKlines(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    tf: string,
  ): Promise<CandleData[]> {
    const upperSym = symbol.toUpperCase();
    const limit = 150;

    if (exchange === 'BINANCE') {
      const alphaSym = marketType === 'SPOT' ? this.binanceAlphaSymbols.get(upperSym) : undefined;
      if (alphaSym) {
        const url = `https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines?symbol=${encodeURIComponent(alphaSym)}&interval=${tf}&limit=${limit}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (res.ok) {
          const json: any = await res.json();
          const raw: any[] = Array.isArray(json?.data) ? json.data : [];
          return raw.map((k) => ({
            time: Number(k[0]),
            open: parseFloat(k[1]),
            high: parseFloat(k[2]),
            low: parseFloat(k[3]),
            close: parseFloat(k[4]),
            volume: parseFloat(k[5]),
          }));
        }
        return [];
      }
      const baseUrl = marketType === 'FUTURES'
        ? 'https://fapi.binance.com/fapi/v1/klines'
        : 'https://api.binance.com/api/v3/klines';
      const url = `${baseUrl}?symbol=${encodeURIComponent(upperSym)}&interval=${tf}&limit=${limit}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const raw: any[] = await res.json();
        if (Array.isArray(raw)) {
          return raw.map((k) => ({
            time: Number(k[0]),
            open: parseFloat(k[1]),
            high: parseFloat(k[2]),
            low: parseFloat(k[3]),
            close: parseFloat(k[4]),
            volume: parseFloat(k[5]),
          }));
        }
      }
      return [];
    }

    if (exchange === 'BYBIT') {
      const bybitMap: Record<string, string> = { '1m': '1', '5m': '5', '15m': '15', '30m': '30', '1h': '60', '4h': '240', '1d': 'D' };
      const interval = bybitMap[tf] || '60';
      const category = marketType === 'FUTURES' ? 'linear' : 'spot';
      const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${encodeURIComponent(upperSym)}&interval=${interval}&limit=${limit}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const json: any = await res.json();
        if (json.retCode === 0 && Array.isArray(json.result?.list)) {
          return [...json.result.list].reverse().map((k: any) => ({
            time: parseInt(k[0], 10),
            open: parseFloat(k[1]),
            high: parseFloat(k[2]),
            low: parseFloat(k[3]),
            close: parseFloat(k[4]),
            volume: parseFloat(k[5]),
          }));
        }
      }
      return [];
    }

    if (exchange === 'OKX') {
      const okxMap: Record<string, string> = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '4h': '4H', '1d': '1D' };
      const bar = okxMap[tf] || '1H';
      let instId: string;
      if (upperSym.endsWith('-SWAP')) {
        instId = upperSym;
      } else if (upperSym.includes('-')) {
        instId = marketType === 'FUTURES' ? `${upperSym}-SWAP` : upperSym;
      } else {
        const base = upperSym.endsWith('USDT') ? upperSym.slice(0, -4) : upperSym;
        instId = marketType === 'FUTURES' ? `${base}-USDT-SWAP` : `${base}-USDT`;
      }
      const url = `https://www.okx.com/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${bar}&limit=100`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const json: any = await res.json();
        if (json.code === '0' && Array.isArray(json.data)) {
          return [...json.data].reverse().map((k: any) => ({
            time: parseInt(k[0], 10),
            open: parseFloat(k[1]),
            high: parseFloat(k[2]),
            low: parseFloat(k[3]),
            close: parseFloat(k[4]),
            volume: parseFloat(k[5]),
          }));
        }
      }
      return [];
    }

    if (exchange === 'MEXC') {
      if (marketType === 'FUTURES') {
        const mexcFutMap: Record<string, string> = { '1m': 'Min1', '5m': 'Min5', '15m': 'Min15', '30m': 'Min30', '1h': 'Min60', '4h': 'Hour4', '1d': 'Day1' };
        const interval = mexcFutMap[tf] || 'Min60';
        const pair = upperSym.includes('_') ? upperSym : upperSym.endsWith('USDT') ? `${upperSym.slice(0, -4)}_USDT` : upperSym;
        const url = `https://contract.mexc.com/api/v1/contract/kline/${encodeURIComponent(pair)}?interval=${interval}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (res.ok) {
          const json: any = await res.json();
          const d = json?.data;
          if (json?.success && d && Array.isArray(d.time) && d.time.length > 0) {
            const len = Math.min(d.time.length, d.open?.length ?? 0, d.close?.length ?? 0);
            const start = Math.max(0, len - limit);
            const parsed: CandleData[] = [];
            for (let i = start; i < len; i++) {
              parsed.push({
                time: Number(d.time[i]) * 1000,
                open: Number(d.open[i]),
                high: Number(d.high[i]),
                low: Number(d.low[i]),
                close: Number(d.close[i]),
                volume: Number(d.vol?.[i] ?? 0),
              });
            }
            return parsed;
          }
        }
        return [];
      }
      const mexcSpotMap: Record<string, string> = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '60m', '4h': '4h', '1d': '1d' };
      const interval = mexcSpotMap[tf] || '60m';
      const url = `https://api.mexc.com/api/v3/klines?symbol=${encodeURIComponent(upperSym)}&interval=${interval}&limit=${limit}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const raw: any[] = await res.json();
        if (Array.isArray(raw)) {
          return raw.map((k) => ({
            time: Number(k[0]),
            open: parseFloat(k[1]),
            high: parseFloat(k[2]),
            low: parseFloat(k[3]),
            close: parseFloat(k[4]),
            volume: parseFloat(k[5]),
          }));
        }
      }
      return [];
    }

    if (exchange === 'GATE') {
      const pair = upperSym.includes('_') ? upperSym : upperSym.endsWith('USDT') ? `${upperSym.slice(0, -4)}_USDT` : upperSym;
      const url = marketType === 'FUTURES'
        ? `https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=${encodeURIComponent(pair)}&interval=${tf}&limit=100`
        : `https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${encodeURIComponent(pair)}&interval=${tf}&limit=100`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const raw: any[] = await res.json();
        if (Array.isArray(raw)) {
          return raw.map((k: any) =>
            marketType === 'FUTURES'
              ? {
                  time: Number(k.t) * 1000,
                  open: parseFloat(k.o),
                  high: parseFloat(k.h),
                  low: parseFloat(k.l),
                  close: parseFloat(k.c),
                  volume: parseFloat(k.v || 0),
                }
              : {
                  time: Number(k[0]) * 1000,
                  volume: parseFloat(k[1]),
                  close: parseFloat(k[2]),
                  high: parseFloat(k[3]),
                  low: parseFloat(k[4]),
                  open: parseFloat(k[5]),
                },
          );
        }
      }
      return [];
    }

    if (exchange === 'BITGET') {
      const bitgetFutMap: Record<string, string> = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '4h': '4H', '1d': '1D' };
      const bitgetSpotMap: Record<string, string> = { '1m': '1min', '5m': '5min', '15m': '15min', '30m': '30min', '1h': '1h', '4h': '4h', '1d': '1day' };
      const url = marketType === 'FUTURES'
        ? `https://api.bitget.com/api/v2/mix/market/candles?symbol=${encodeURIComponent(upperSym)}&productType=USDT-FUTURES&granularity=${bitgetFutMap[tf] || '1H'}&limit=100`
        : `https://api.bitget.com/api/v2/spot/market/candles?symbol=${encodeURIComponent(upperSym)}&granularity=${bitgetSpotMap[tf] || '1h'}&limit=100`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const json: any = await res.json();
        if (json.code === '00000' && Array.isArray(json.data)) {
          return json.data
            .map((k: any) => ({
              time: parseInt(k[0], 10),
              open: parseFloat(k[1]),
              high: parseFloat(k[2]),
              low: parseFloat(k[3]),
              close: parseFloat(k[4]),
              volume: parseFloat(k[5]),
            }))
            .sort((a: CandleData, b: CandleData) => a.time - b.time);
        }
      }
      return [];
    }

    if (exchange === 'KUCOIN') {
      const kucoinMap: Record<string, string> = { '1m': '1min', '5m': '5min', '15m': '15min', '30m': '30min', '1h': '1hour', '4h': '4hour', '1d': '1day' };
      const pair = upperSym.includes('-') ? upperSym : upperSym.endsWith('USDT') ? `${upperSym.slice(0, -4)}-USDT` : upperSym;
      const url = `https://api.kucoin.com/api/v1/market/candles?type=${kucoinMap[tf] || '1hour'}&symbol=${encodeURIComponent(pair)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const json: any = await res.json();
        if (json.code === '200000' && Array.isArray(json.data)) {
          return [...json.data]
            .slice(0, 100)
            .reverse()
            .map((k: any) => ({
              time: parseInt(k[0], 10) * 1000,
              open: parseFloat(k[1]),
              close: parseFloat(k[2]),
              high: parseFloat(k[3]),
              low: parseFloat(k[4]),
              volume: parseFloat(k[5]),
            }));
        }
      }
      return [];
    }

    if (exchange === 'HYPERLIQUID') {
      const coin = upperSym.replace(/(USDT|USDC|USD|-PERP)$/, '');
      const endTime = Date.now();
      const startTime = endTime - 120 * this.getTimeframeStepMs(tf);
      const res = await fetch('https://api.hyperliquid.xyz/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'candleSnapshot',
          req: { coin, interval: tf, startTime, endTime },
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const raw: any[] = await res.json();
        if (Array.isArray(raw)) {
          return raw.map((k: any) => ({
            time: Number(k.t),
            open: parseFloat(k.o),
            high: parseFloat(k.h),
            low: parseFloat(k.l),
            close: parseFloat(k.c),
            volume: parseFloat(k.v || 0),
          }));
        }
      }
      return [];
    }

    if (exchange === 'KRAKEN') {
      const krakenMap: Record<string, number> = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60, '4h': 240, '1d': 1440 };
      const pair = upperSym.replace(/^BTC/, 'XBT');
      const res = await fetch(
        `https://api.kraken.com/0/public/OHLC?pair=${encodeURIComponent(pair)}&interval=${krakenMap[tf] || 60}`,
        { signal: AbortSignal.timeout(5000) },
      );
      if (res.ok) {
        const json: any = await res.json();
        const series: any[] = json?.result ? (Object.values(json.result).find((v) => Array.isArray(v)) as any[]) : [];
        if (Array.isArray(series)) {
          return series.slice(-120).map((k: any[]) => ({
            time: Number(k[0]) * 1000,
            open: parseFloat(k[1]),
            high: parseFloat(k[2]),
            low: parseFloat(k[3]),
            close: parseFloat(k[4]),
            volume: parseFloat(k[6] || '0'),
          }));
        }
      }
      return [];
    }

    if (exchange === 'BINGX') {
      const pair = upperSym.includes('-') ? upperSym : upperSym.endsWith('USDT') ? `${upperSym.slice(0, -4)}-USDT` : upperSym;
      const url = marketType === 'FUTURES'
        ? `https://open-api.bingx.com/openApi/swap/v3/quote/klines?symbol=${encodeURIComponent(pair)}&interval=${tf}&limit=100`
        : `https://open-api.bingx.com/openApi/spot/v2/market/kline?symbol=${encodeURIComponent(pair)}&interval=${tf}&limit=100`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const json: any = await res.json();
        const list: any[] = Array.isArray(json?.data) ? json.data : [];
        if (list.length > 0) {
          return list
            .map((k: any) =>
              Array.isArray(k)
                ? {
                    time: Number(k[0]),
                    open: parseFloat(k[1]),
                    high: parseFloat(k[2]),
                    low: parseFloat(k[3]),
                    close: parseFloat(k[4]),
                    volume: parseFloat(k[5] || '0'),
                  }
                : {
                    time: Number(k.time),
                    open: parseFloat(k.open),
                    high: parseFloat(k.high),
                    low: parseFloat(k.low),
                    close: parseFloat(k.close),
                    volume: parseFloat(k.volume || '0'),
                  },
            )
            .sort((a, b) => a.time - b.time);
        }
      }
      return [];
    }

    return [];
  }

  public async fetchCandlesForTimeframe(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    timeframe: string = '1h',
  ): Promise<CandleData[]> {
    const baseKey = this.getKey(exchange, marketType, symbol);
    const tf = this.normalizeFetchTimeframe(timeframe);
    const cacheKey = `${baseKey}:${tf}`;

    const cached = this.timeframeCandleCache.get(cacheKey);
    const ttl = this.getTimeframeTtlMs(tf);
    if (cached && cached.candles.length >= 2 && Date.now() - cached.fetchedAt < ttl) {
      return cached.candles;
    }

    const existingPromise = this.inFlightFetches.get(cacheKey);
    if (existingPromise) {
      return existingPromise;
    }

    const promise = (async (): Promise<CandleData[]> => {
      try {
        const parsed = await this.fetchExchangeKlines(exchange, marketType, symbol, tf);
        if (parsed.length > 0) {
          if (this.timeframeCandleCache.size > 2000) {
            const oldestKey = this.timeframeCandleCache.keys().next().value;
            if (oldestKey) this.timeframeCandleCache.delete(oldestKey);
          }
          this.timeframeCandleCache.set(cacheKey, { candles: parsed, fetchedAt: Date.now() });
          if (tf === '1h') {
            this.candleStore.set(baseKey, parsed);
          }
          return parsed;
        }
      } catch (err: any) {
        console.warn(`[CandleEngine] Could not fetch ${tf} candles for ${baseKey}:`, err.message);
      } finally {
        this.inFlightFetches.delete(cacheKey);
      }
      return cached?.candles || [];
    })();

    this.inFlightFetches.set(cacheKey, promise);
    return promise;
  }

  public async loadInitialCandles(exchange: ExchangeId, marketType: MarketType, symbol: string): Promise<void> {
    const key = this.getKey(exchange, marketType, symbol);
    const existing = this.candleStore.get(key);
    if (existing && existing.length >= 10) return;
    await this.fetchCandlesForTimeframe(exchange, marketType, symbol, '1h');
  }

  public async getCandlesForTimeframeAsync(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    timeframe: string = '1h',
    count = 60,
  ): Promise<CandleData[]> {
    const tf = timeframe.toLowerCase();
    // Sub-minute timeframes (5s, 15s, 30s) come from live tick history
    if (tf === '5s' || tf === '15s' || tf === '30s') {
      return this.getCandlesForTimeframe(exchange, marketType, symbol, tf, count);
    }

    const fetched = await this.fetchCandlesForTimeframe(exchange, marketType, symbol, tf);
    if (fetched.length > 0) {
      return fetched.slice(-count);
    }

    // Fallback to stored/aggregated candles if exchange kline fetch failed
    return this.getCandlesForTimeframe(exchange, marketType, symbol, tf, count);
  }

  public recordPriceUpdate(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    price: number,
    volume = 0,
    timestamp = Date.now(),
    volumeUsd?: number,
    openInterest?: number
  ): void {
    const key = this.getKey(exchange, marketType, symbol);

    let history = this.priceHistoryStore.get(key);
    if (!history) {
      history = [];
      this.priceHistoryStore.set(key, history);
    }

    let tickVolDelta = 0;
    if (volumeUsd !== undefined && Number.isFinite(volumeUsd) && volumeUsd > 0) {
      const prevVol = this.lastVolumeUsdMap.get(key);
      if (prevVol !== undefined && volumeUsd > prevVol) {
        tickVolDelta = volumeUsd - prevVol;
      }
      this.lastVolumeUsdMap.set(key, volumeUsd);
    }

    const lastPt = history[history.length - 1];
    if (!lastPt || timestamp - lastPt.time >= 1000) {
      history.push({ time: timestamp, price, volumeUsd, volDelta: tickVolDelta, openInterest });
    } else {
      lastPt.price = price;
      if (volumeUsd !== undefined) lastPt.volumeUsd = volumeUsd;
      if (tickVolDelta > 0) lastPt.volDelta = (lastPt.volDelta ?? 0) + tickVolDelta;
      if (openInterest !== undefined) lastPt.openInterest = openInterest;
    }

    const cutoff = timestamp - 24 * 60 * 60 * 1000;
    if (history.length > 900 || (history.length > 0 && history[0].time < cutoff)) {
      const recentCutoff = timestamp - 10 * 60 * 1000; // 1s resolution for last 10m
      const midCutoff = timestamp - 2 * 60 * 60 * 1000; // 1m resolution for 10m..2h
      const compacted: typeof history = [];
      let lastBucket = -1;
      for (let i = 0; i < history.length; i++) {
        const pt = history[i];
        if (pt.time < cutoff) continue;
        if (pt.time >= recentCutoff) {
          compacted.push(pt);
        } else {
          const step = pt.time >= midCutoff ? 60_000 : 300_000;
          const bucket = Math.floor(pt.time / step);
          if (bucket !== lastBucket) {
            compacted.push({ ...pt });
            lastBucket = bucket;
          } else {
            const tail = compacted[compacted.length - 1];
            tail.price = pt.price;
            tail.time = pt.time;
            if (pt.volumeUsd !== undefined) tail.volumeUsd = pt.volumeUsd;
            if (pt.volDelta) tail.volDelta = (tail.volDelta ?? 0) + pt.volDelta;
            if (pt.openInterest !== undefined) tail.openInterest = pt.openInterest;
          }
        }
      }
      this.priceHistoryStore.set(key, compacted);
    }

    const candles = this.candleStore.get(key);
    if (!candles) {
      return;
    }

    const intervalMs = 60 * 60 * 1000; // 1-hour candle interval
    const candleBucket = Math.floor(timestamp / intervalMs) * intervalMs;
    const lastCandle = candles[candles.length - 1];

    if (lastCandle && lastCandle.time === candleBucket) {
      lastCandle.high = Math.max(lastCandle.high, price);
      lastCandle.low = Math.min(lastCandle.low, price);
      lastCandle.close = price;
      lastCandle.volume = (lastCandle.volume || 0) + volume;
    } else if (!lastCandle || timestamp > lastCandle.time) {
      candles.push({
        time: candleBucket,
        open: lastCandle ? lastCandle.close : price,
        high: price,
        low: price,
        close: price,
        volume: volume
      });
      if (candles.length > 250) candles.shift();
    }
  }

  public getCandles(exchange: ExchangeId, marketType: MarketType, symbol: string, count = 60): CandleData[] {
    const key = this.getKey(exchange, marketType, symbol);
    const candles = this.candleStore.get(key);
    if (!candles || candles.length === 0) {
      this.loadInitialCandles(exchange, marketType, symbol);
      return this.buildCandlesFromHistory(key, 60 * 60 * 1000, count);
    }
    return candles.slice(-count);
  }

  public getCandlesForTimeframe(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    timeframe: string = '1h',
    count = 60
  ): CandleData[] {
    const key = this.getKey(exchange, marketType, symbol);
    const tf = timeframe.toLowerCase();

    const subHourMs: Record<string, number> = {
      '5s': 5 * 1000,
      '15s': 15 * 1000,
      '30s': 30 * 1000,
      '1m': 60 * 1000,
      '5m': 5 * 60 * 1000,
      '15m': 15 * 60 * 1000,
      '30m': 30 * 60 * 1000,
    };

    if (subHourMs[tf]) {
      const fromHistory = this.buildCandlesFromHistory(key, subHourMs[tf], count);
      if (fromHistory.length >= 2) return fromHistory;
      return this.getCandles(exchange, marketType, symbol, count);
    }

    const base = this.getCandles(exchange, marketType, symbol, 250);
    if (tf === '1h' || base.length === 0) {
      return base.slice(-count);
    }

    const bucketMs = tf === '4h' ? 4 * 60 * 60 * 1000 : tf === '1d' ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
    const aggregated: CandleData[] = [];
    for (const c of base) {
      const bucket = Math.floor(c.time / bucketMs) * bucketMs;
      const last = aggregated[aggregated.length - 1];
      if (last && last.time === bucket) {
        last.high = Math.max(last.high, c.high);
        last.low = Math.min(last.low, c.low);
        last.close = c.close;
        last.volume += c.volume;
      } else {
        aggregated.push({
          time: bucket,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
        });
      }
    }
    return aggregated.slice(-count);
  }

  private buildCandlesFromHistory(key: string, intervalMs: number, count: number): CandleData[] {
    const history = this.priceHistoryStore.get(key);
    if (!history || history.length === 0) return [];
    const result: CandleData[] = [];
    for (const pt of history) {
      const bucket = Math.floor(pt.time / intervalMs) * intervalMs;
      const last = result[result.length - 1];
      if (last && last.time === bucket) {
        last.high = Math.max(last.high, pt.price);
        last.low = Math.min(last.low, pt.price);
        last.close = pt.price;
      } else {
        result.push({
          time: bucket,
          open: last ? last.close : pt.price,
          high: pt.price,
          low: pt.price,
          close: pt.price,
          volume: 0,
        });
      }
    }
    return result.slice(-count);
  }

  public get24hHighLow(exchange: ExchangeId, marketType: MarketType, symbol: string): { high: number; low: number } | null {
    const key = this.getKey(exchange, marketType, symbol);
    const history = this.priceHistoryStore.get(key);
    if (!history || history.length === 0) return null;
    let high = -Infinity;
    let low = Infinity;
    for (const p of history) {
      if (p.price > high) high = p.price;
      if (p.price < low) low = p.price;
    }
    if (!isFinite(high) || !isFinite(low)) return null;
    return { high, low };
  }

  public computeIndicators(exchange: ExchangeId, marketType: MarketType, symbol: string, currentPrice: number): CalculatedIndicators {
    const key = this.getKey(exchange, marketType, symbol);
    const candles = this.candleStore.get(key);

    if (!candles || candles.length === 0) {
      return {};
    }

    const closes = candles.map(c => c.close);
    if (closes.length > 0) {
      closes[closes.length - 1] = currentPrice;
    }

    const rsi = calculateRSI(closes, 14);
    const atr = calculateATR(candles, 14);
    const bb = calculateBollingerBands(closes, 20, 2);
    const macd = calculateMACD(closes, 12, 26, 9);

    const ma20 = calculateSMA(closes, 20);
    const ma50 = calculateSMA(closes, 50);
    const ma200 = calculateSMA(closes, 200);

    const ma20Distance = ma20 !== undefined && ma20 > 0 
      ? +(((currentPrice - ma20) / ma20) * 100).toFixed(2) 
      : undefined;

    const ma50Distance = ma50 !== undefined && ma50 > 0 
      ? +(((currentPrice - ma50) / ma50) * 100).toFixed(2) 
      : undefined;

    const ma200Distance = ma200 !== undefined && ma200 > 0 
      ? +(((currentPrice - ma200) / ma200) * 100).toFixed(2) 
      : undefined;

    return {
      rsi,
      atr,
      bbWidth: bb?.widthPercent,
      ma20Distance,
      ma50Distance,
      ma200Distance,
      macd
    };
  }

  public computeTimeframeChanges(exchange: ExchangeId, marketType: MarketType, symbol: string, currentPrice: number, change24h: number): {
    '5s'?: number;
    '15s'?: number;
    '30s'?: number;
    '1m'?: number;
    '5m'?: number;
    '15m'?: number;
    '30m'?: number;
    '1h'?: number;
    '4h'?: number;
    '1d'?: number;
  } {
    const key = this.getKey(exchange, marketType, symbol);
    const history = this.priceHistoryStore.get(key);
    const now = Date.now();

    const getExactChange = (ms: number): number | undefined => {
      if (history && history.length >= 2) {
        const targetTime = now - ms;
        const oldest = history[0];
        const span = now - oldest.time;
        const minRequiredSpan = Math.min(ms * 0.2, 5_000);
        if (span >= minRequiredSpan) {
          let closest = history[0];
          let minDiff = Math.abs(closest.time - targetTime);

          for (let i = 1; i < history.length; i++) {
            const diff = Math.abs(history[i].time - targetTime);
            if (diff < minDiff) {
              minDiff = diff;
              closest = history[i];
            }
          }

          if (closest && closest.price > 0) {
            return +(((currentPrice - closest.price) / closest.price) * 100).toFixed(2);
          }
        }
      }

      if (ms >= 60 * 60 * 1000) {
        const candles = this.candleStore.get(key);
        if (candles && candles.length >= 2) {
          const targetTime = now - ms;
          let closest = candles[0];
          let minDiff = Math.abs(closest.time - targetTime);
          for (let i = 1; i < candles.length; i++) {
            const diff = Math.abs(candles[i].time - targetTime);
            if (diff < minDiff) {
              minDiff = diff;
              closest = candles[i];
            }
          }
          if (closest && closest.open > 0) {
            return +(((currentPrice - closest.open) / closest.open) * 100).toFixed(2);
          }
        }
      }
      return undefined;
    };

    return {
      '5s': getExactChange(5 * 1000),
      '15s': getExactChange(15 * 1000),
      '30s': getExactChange(30 * 1000),
      '1m': getExactChange(60 * 1000),
      '5m': getExactChange(5 * 60 * 1000),
      '15m': getExactChange(15 * 60 * 1000),
      '30m': getExactChange(30 * 60 * 1000),
      '1h': getExactChange(60 * 60 * 1000),
      '4h': getExactChange(4 * 60 * 60 * 1000),
      '1d': +change24h.toFixed(2)
    };
  }

  public computeVolumesByTimeframe(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    volume24hUsd: number
  ): {
    '5s'?: number;
    '15s'?: number;
    '30s'?: number;
    '1m'?: number;
    '5m'?: number;
    '15m'?: number;
    '30m'?: number;
    '1h'?: number;
    '4h'?: number;
    '1d'?: number;
  } {
    if (!Number.isFinite(volume24hUsd) || volume24hUsd <= 0) {
      return {};
    }
    const dayMs = 24 * 60 * 60 * 1000;
    const scale = (ms: number) => Math.round((volume24hUsd * ms) / dayMs);
    const key = this.getKey(exchange, marketType, symbol);
    const history = this.priceHistoryStore.get(key);
    const now = Date.now();

    const getRollingVol = (ms: number): number => {
      if (history && history.length >= 2) {
        const oldest = history[0];
        const span = now - oldest.time;
        if (span >= Math.min(ms * 0.5, 30_000)) {
          const cutoff = now - ms;
          let sum = 0;
          for (let i = history.length - 1; i >= 0; i--) {
            const pt = history[i];
            if (pt.time < cutoff) break;
            if (pt.volDelta && pt.volDelta > 0) sum += pt.volDelta;
          }
          if (sum > 0) {
            const covered = Math.min(span, ms);
            const extrapolated = covered < ms ? (sum * ms) / covered : sum;
            return Math.round(extrapolated);
          }
        }
      }
      return scale(ms);
    };

    return {
      '5s': getRollingVol(5 * 1000),
      '15s': getRollingVol(15 * 1000),
      '30s': getRollingVol(30 * 1000),
      '1m': getRollingVol(60 * 1000),
      '5m': getRollingVol(5 * 60 * 1000),
      '15m': getRollingVol(15 * 60 * 1000),
      '30m': getRollingVol(30 * 60 * 1000),
      '1h': getRollingVol(60 * 60 * 1000),
      '4h': getRollingVol(4 * 60 * 60 * 1000),
      '1d': Math.round(volume24hUsd),
    };
  }

  public computeOiChangesByTimeframe(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    currentOi?: number
  ): {
    '5s'?: number;
    '15s'?: number;
    '30s'?: number;
    '1m'?: number;
    '5m'?: number;
    '15m'?: number;
    '30m'?: number;
    '1h'?: number;
    '4h'?: number;
    '1d'?: number;
  } | undefined {
    if (currentOi === undefined || !Number.isFinite(currentOi) || currentOi <= 0) {
      return undefined;
    }
    const key = this.getKey(exchange, marketType, symbol);
    const history = this.priceHistoryStore.get(key);
    if (!history || history.length < 2) return undefined;

    const now = Date.now();
    const getOiChange = (ms: number): number | undefined => {
      const targetTime = now - ms;
      let closest: { time: number; openInterest?: number } | null = null;
      let minDiff = Infinity;
      for (let i = 0; i < history.length; i++) {
        const pt = history[i];
        if (pt.openInterest === undefined || pt.openInterest <= 0) continue;
        const diff = Math.abs(pt.time - targetTime);
        if (diff < minDiff) {
          minDiff = diff;
          closest = pt;
        }
      }
      if (!closest || !closest.openInterest || closest.openInterest <= 0) return undefined;
      if (now - closest.time < ms * 0.5) return undefined;
      return +(((currentOi - closest.openInterest) / closest.openInterest) * 100).toFixed(2);
    };

    return {
      '5s': getOiChange(5 * 1000),
      '15s': getOiChange(15 * 1000),
      '30s': getOiChange(30 * 1000),
      '1m': getOiChange(60 * 1000),
      '5m': getOiChange(5 * 60 * 1000),
      '15m': getOiChange(15 * 60 * 1000),
      '30m': getOiChange(30 * 60 * 1000),
      '1h': getOiChange(60 * 60 * 1000),
      '4h': getOiChange(4 * 60 * 60 * 1000),
      '1d': getOiChange(24 * 60 * 60 * 1000),
    };
  }

  public getSparkline(exchange: ExchangeId, marketType: MarketType, symbol: string): number[] | undefined {
    const key = this.getKey(exchange, marketType, symbol);
    const candles = this.candleStore.get(key);
    if (candles && candles.length >= 4) {
      const slice = candles.slice(-16);
      return slice.map((c) => c.close);
    }
    const history = this.priceHistoryStore.get(key);
    if (history && history.length >= 3) {
      const maxPts = 16;
      if (history.length <= maxPts) return history.map((p) => p.price);
      const step = (history.length - 1) / (maxPts - 1);
      const out: number[] = [];
      for (let i = 0; i < maxPts; i++) {
        out.push(history[Math.round(i * step)].price);
      }
      return out;
    }
    return undefined;
  }
}
