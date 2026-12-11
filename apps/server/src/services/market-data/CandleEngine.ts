import fs from 'node:fs';
import { CandleData, ExchangeId, MarketType } from '../../types/index.js';
import {
  calculateATR,
  calculateBollingerBands,
  calculateMACD,
  calculateNATR,
  calculatePearsonCorrelation,
  calculateRSI,
  calculateSMA
} from './TechnicalIndicators.js';

export interface CalculatedIndicators {
  rsi?: number;
  atr?: number;
  natr?: number;
  btcCorrelation?: number;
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

export interface MinuteBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  quoteVolume: number;
  isExact?: boolean;
}

export class CandleEngine {
  private static instance: CandleEngine;
  
  private candleStore = new Map<string, CandleData[]>();
  private minuteBarsStore = new Map<string, MinuteBar[]>();
  private timeframeCandleCache = new Map<string, { candles: CandleData[]; fetchedAt: number }>();
  private priceHistoryStore = new Map<string, { time: number; price: number; volumeUsd?: number; volDelta?: number; openInterest?: number }[]>();
  // Running high/low seen for each instrument (loaded candles + live ticks). Backs ATH/ATL distance.
  private extremesStore = new Map<string, { hi: number; lo: number }>();

  /** % distance from the highest (<=0) and lowest (>=0) price known for the instrument. */
  public computeExtremes(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    currentPrice: number,
    high24h?: number,
    low24h?: number,
  ): { athDistance?: number; atlDistance?: number } {
    if (!(currentPrice > 0)) return {};
    const key = this.getKey(exchange, marketType, symbol);
    let ex = this.extremesStore.get(key);
    if (!ex) {
      ex = { hi: currentPrice, lo: currentPrice };
      const candles = this.candleStore.get(key);
      if (candles) {
        for (let i = 0; i < candles.length; i++) {
          if (candles[i].high > ex.hi) ex.hi = candles[i].high;
          if (candles[i].low > 0 && candles[i].low < ex.lo) ex.lo = candles[i].low;
        }
      }
      this.extremesStore.set(key, ex);
    }
    if (high24h && high24h > ex.hi) ex.hi = high24h;
    if (low24h && low24h > 0 && low24h < ex.lo) ex.lo = low24h;
    if (currentPrice > ex.hi) ex.hi = currentPrice;
    if (currentPrice < ex.lo) ex.lo = currentPrice;
    return {
      athDistance: +(((currentPrice - ex.hi) / ex.hi) * 100).toFixed(2),
      atlDistance: +(((currentPrice - ex.lo) / ex.lo) * 100).toFixed(2),
    };
  }
  private lastVolumeUsdMap = new Map<string, number>();
  private inFlightFetches = new Map<string, Promise<CandleData[]>>();
  private binanceAlphaSymbols = new Map<string, string>();

  public registerBinanceAlphaSymbol(symbol: string, alphaTradeSymbol: string): void {
    this.binanceAlphaSymbols.set(symbol.toUpperCase(), alphaTradeSymbol);
  }

  public seedMinuteBars(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    bars: MinuteBar[],
  ): void {
    if (!bars || bars.length === 0) return;
    const key = this.getKey(exchange, marketType, symbol);

    const sorted = [...bars]
      .filter((b) => Number.isFinite(b.time) && Number.isFinite(b.close) && b.close > 0)
      .map((b) => ({ ...b, isExact: b.isExact ?? true }))
      .sort((a, b) => a.time - b.time);
    if (sorted.length === 0) return;

    const existingBars = this.minuteBarsStore.get(key);
    if (existingBars && existingBars.length > 0) {
      const byTime = new Map<number, MinuteBar>();
      for (const b of existingBars) byTime.set(b.time, b);
      for (const b of sorted) byTime.set(b.time, b);
      const merged = Array.from(byTime.values()).sort((a, b) => a.time - b.time);
      this.minuteBarsStore.set(key, merged.slice(-250));
    } else {
      this.minuteBarsStore.set(key, sorted.slice(-250));
    }

    const existingHistory = this.priceHistoryStore.get(key) || [];
    const firstLiveTime = existingHistory.length > 0 ? existingHistory[0].time : Infinity;
    const historicalPts: { time: number; price: number }[] = [];

    for (let i = 0; i < sorted.length; i++) {
      const b = sorted[i];
      if (i === 0 && b.open > 0 && b.time < firstLiveTime) {
        historicalPts.push({ time: b.time, price: b.open });
      }
      const closeTime = b.time + 60_000;
      if (closeTime < firstLiveTime) {
        historicalPts.push({ time: closeTime, price: b.close });
      }
    }

    if (historicalPts.length > 0) {
      this.priceHistoryStore.set(key, [...historicalPts, ...existingHistory]);
    }
  }

  public seedPriceHistory(
    exchange: ExchangeId,
    marketType: MarketType,
    symbol: string,
    points: Array<{ time: number; price: number }>,
  ): void {
    if (!points || points.length === 0) return;
    const key = this.getKey(exchange, marketType, symbol);
    const valid = points
      .filter((p) => Number.isFinite(p.time) && Number.isFinite(p.price) && p.price > 0)
      .sort((a, b) => a.time - b.time);
    if (valid.length === 0) return;

    const existing = this.priceHistoryStore.get(key) || [];
    const firstLiveTime = existing.length > 0 ? existing[0].time : Infinity;
    const older = valid.filter((p) => p.time < firstLiveTime);
    if (older.length > 0) {
      this.priceHistoryStore.set(key, [...older, ...existing]);
    }
  }

  private static readonly HISTORY_CACHE_PATH = '/tmp/myscreener-price-history.json';
  private persistTimer: NodeJS.Timeout | null = null;

  private savingHistory = false;

  private constructor() {
    this.loadPersistedHistory();
    this.persistTimer = setInterval(() => {
      void this.savePersistedHistory();
    }, 300_000);
    if (this.persistTimer.unref) this.persistTimer.unref();
  }

  private loadPersistedHistory(): void {
    try {
      if (!fs.existsSync(CandleEngine.HISTORY_CACHE_PATH)) return;
      const raw = JSON.parse(fs.readFileSync(CandleEngine.HISTORY_CACHE_PATH, 'utf8'));
      if (!raw || typeof raw !== 'object') return;
      const cutoff = Date.now() - 4.5 * 60 * 60 * 1000;
      let loaded = 0;
      for (const [key, pts] of Object.entries(raw)) {
        if (!Array.isArray(pts)) continue;
        const valid: Array<{ time: number; price: number }> = [];
        for (const p of pts as Array<[number, number]>) {
          if (Array.isArray(p) && p.length >= 2 && p[0] >= cutoff && p[1] > 0) {
            valid.push({ time: p[0], price: p[1] });
          }
        }
        if (valid.length > 0) {
          this.priceHistoryStore.set(key, valid);
          loaded++;
        }
      }
      if (loaded > 0) {
        console.log(`[CandleEngine] Restored price history for ${loaded} instruments from cache`);
      }
    } catch {
      // Ignore corrupt or unreadable cache
    }
  }

  private async savePersistedHistory(): Promise<void> {
    if (this.savingHistory) return;
    this.savingHistory = true;
    try {
      const cutoff = Date.now() - 4.5 * 60 * 60 * 1000;
      const out: Record<string, Array<[number, number]>> = {};
      let processed = 0;
      for (const [key, pts] of this.priceHistoryStore.entries()) {
        processed++;
        if (processed % 2000 === 0) {
          await new Promise<void>((r) => setImmediate(r));
        }
        if (!pts || pts.length < 2) continue;
        const recent = pts.filter((p) => p.time >= cutoff && p.price > 0);
        if (recent.length < 2) continue;
        // Downsample to at most 18 points per instrument to keep file compact & fast.
        const maxPts = 18;
        if (recent.length <= maxPts) {
          out[key] = recent.map((p) => [p.time, p.price]);
        } else {
          const sampled: Array<[number, number]> = [];
          const step = (recent.length - 1) / (maxPts - 1);
          for (let i = 0; i < maxPts; i++) {
            const p = recent[Math.round(i * step)];
            sampled.push([p.time, p.price]);
          }
          out[key] = sampled;
        }
      }
      const tmpPath = `${CandleEngine.HISTORY_CACHE_PATH}.${process.pid}.tmp`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(out));
      await fs.promises.rename(tmpPath, CandleEngine.HISTORY_CACHE_PATH);
    } catch {
      // Non-fatal
    } finally {
      this.savingHistory = false;
    }
  }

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
    if (!lastPt || timestamp - lastPt.time >= 2000) {
      history.push({ time: timestamp, price, volumeUsd, volDelta: tickVolDelta, openInterest });
    } else {
      lastPt.price = price;
      if (volumeUsd !== undefined) lastPt.volumeUsd = volumeUsd;
      if (tickVolDelta > 0) lastPt.volDelta = (lastPt.volDelta ?? 0) + tickVolDelta;
      if (openInterest !== undefined) lastPt.openInterest = openInterest;
    }

    const cutoff = timestamp - 4.5 * 60 * 60 * 1000;
    if (history.length > 360 || (history.length > 0 && history[0].time < cutoff)) {
      const recentCutoff = timestamp - 3 * 60 * 1000; // 2s resolution for last 3m
      const midCutoff = timestamp - 30 * 60 * 1000; // 30s resolution for 3m..30m
      const compacted: typeof history = [];
      let lastBucket = -1;
      for (let i = 0; i < history.length; i++) {
        const pt = history[i];
        if (pt.time < cutoff) continue;
        if (pt.time >= recentCutoff) {
          compacted.push(pt);
        } else {
          const step = pt.time >= midCutoff ? 30_000 : 300_000;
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

    const minuteBars = this.minuteBarsStore.get(key);
    if (minuteBars && minuteBars.length > 0) {
      const minBucket = Math.floor(timestamp / 60_000) * 60_000;
      const lastBar = minuteBars[minuteBars.length - 1];
      if (lastBar.time === minBucket) {
        lastBar.high = Math.max(lastBar.high, price);
        lastBar.low = Math.min(lastBar.low, price);
        lastBar.close = price;
        if (tickVolDelta > 0) lastBar.quoteVolume += tickVolDelta;
      } else if (minBucket > lastBar.time) {
        minuteBars.push({
          time: minBucket,
          open: lastBar.close,
          high: price,
          low: price,
          close: price,
          quoteVolume: tickVolDelta > 0 ? tickVolDelta : 0,
          isExact: false,
        });
        if (minuteBars.length > 250) minuteBars.shift();
      }
    }

    const candles = this.candleStore.get(key);
    if (!candles) {
      return;
    }

    const intervalMs = 60 * 60 * 1000; // 1-hour candle interval
    const candleBucket = Math.floor(timestamp / intervalMs) * intervalMs;
    const lastCandle = candles[candles.length - 1];
    const baseVolDelta = tickVolDelta > 0 && price > 0 ? tickVolDelta / price : 0;

    if (lastCandle && lastCandle.time === candleBucket) {
      lastCandle.high = Math.max(lastCandle.high, price);
      lastCandle.low = Math.min(lastCandle.low, price);
      lastCandle.close = price;
      if (baseVolDelta > 0) {
        lastCandle.volume = (lastCandle.volume || 0) + baseVolDelta;
      }
    } else if (!lastCandle || timestamp > lastCandle.time) {
      candles.push({
        time: candleBucket,
        open: lastCandle ? lastCandle.close : price,
        high: price,
        low: price,
        close: price,
        volume: baseVolDelta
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

  private aggregateMinuteBars(bars: MinuteBar[], stepMinutes: number): MinuteBar[] {
    const stepMs = stepMinutes * 60_000;
    const out: MinuteBar[] = [];
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      const bucket = Math.floor(b.time / stepMs) * stepMs;
      const last = out[out.length - 1];
      if (last && last.time === bucket) {
        if (b.high > last.high) last.high = b.high;
        if (b.low < last.low) last.low = b.low;
        last.close = b.close;
        last.quoteVolume += b.quoteVolume;
      } else {
        out.push({
          time: bucket,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
          quoteVolume: b.quoteVolume,
        });
      }
    }
    return out;
  }

  private computeBtcCorrelation(key: string, symbol: string): number | undefined {
    const upper = symbol.toUpperCase();
    if (upper === 'BTCUSDT' || upper === 'BTCUSDC' || upper === 'BTC-USDT' || upper === 'BTC-USDT-SWAP' || upper === 'BTC') {
      return 1;
    }
    const btcKey = 'BINANCE:FUTURES:BTCUSDT';
    const btcBars = this.minuteBarsStore.get(btcKey);
    const symBars = this.minuteBarsStore.get(key);

    if (btcBars && btcBars.length >= 16 && symBars && symBars.length >= 16) {
      const btcByTime = new Map<number, number>();
      const btcStart = Math.max(0, btcBars.length - 65);
      for (let i = btcStart + 1; i < btcBars.length; i++) {
        const prev = btcBars[i - 1].close;
        const curr = btcBars[i].close;
        if (prev > 0 && curr > 0) {
          btcByTime.set(btcBars[i].time, (curr - prev) / prev);
        }
      }
      const symRet: number[] = [];
      const btcRet: number[] = [];
      const symStart = Math.max(0, symBars.length - 65);
      for (let i = symStart + 1; i < symBars.length; i++) {
        const br = btcByTime.get(symBars[i].time);
        if (br === undefined) continue;
        const prev = symBars[i - 1].close;
        const curr = symBars[i].close;
        if (prev > 0 && curr > 0) {
          symRet.push((curr - prev) / prev);
          btcRet.push(br);
        }
      }
      if (symRet.length >= 12) {
        return calculatePearsonCorrelation(symRet, btcRet);
      }
    }

    const btcCandles = this.candleStore.get(btcKey);
    const symCandles = this.candleStore.get(key);
    if (btcCandles && btcCandles.length >= 16 && symCandles && symCandles.length >= 16) {
      const btcByTime = new Map<number, number>();
      const btcStart = Math.max(0, btcCandles.length - 48);
      for (let i = btcStart + 1; i < btcCandles.length; i++) {
        const prev = btcCandles[i - 1].close;
        const curr = btcCandles[i].close;
        if (prev > 0 && curr > 0) {
          btcByTime.set(btcCandles[i].time, (curr - prev) / prev);
        }
      }
      const symRet: number[] = [];
      const btcRet: number[] = [];
      const symStart = Math.max(0, symCandles.length - 48);
      for (let i = symStart + 1; i < symCandles.length; i++) {
        const br = btcByTime.get(symCandles[i].time);
        if (br === undefined) continue;
        const prev = symCandles[i - 1].close;
        const curr = symCandles[i].close;
        if (prev > 0 && curr > 0) {
          symRet.push((curr - prev) / prev);
          btcRet.push(br);
        }
      }
      if (symRet.length >= 12) {
        return calculatePearsonCorrelation(symRet, btcRet);
      }
    }
    return undefined;
  }

  public computeIndicators(exchange: ExchangeId, marketType: MarketType, symbol: string, currentPrice: number): CalculatedIndicators {
    const key = this.getKey(exchange, marketType, symbol);
    const candles = this.candleStore.get(key);
    const minuteBars = this.minuteBarsStore.get(key);

    // Compute strictly consistent 5m NATR(14) from minute bars.
    // Never fall back to raw 1m or 1h NATR in the same column, otherwise 1h NATR (3-8x larger)
    // corrupts sorting and filtering against active 5m NATR instruments.
    let natr: number | undefined;
    if (minuteBars && minuteBars.length >= 75) {
      const bars5m = this.aggregateMinuteBars(minuteBars, 5);
      if (bars5m.length >= 15) {
        natr = calculateNATR(bars5m, 14);
      }
    }

    const btcCorrelation = this.computeBtcCorrelation(key, symbol);

    if (!candles || candles.length === 0) {
      const history = this.priceHistoryStore.get(key);
      if (!history || history.length < 20) {
        return natr !== undefined || btcCorrelation !== undefined ? { natr, btcCorrelation } : {};
      }
      const closes = history.map((p) => p.price);
      closes[closes.length - 1] = currentPrice;
      const ma20 = calculateSMA(closes, 20);
      const ma50 = calculateSMA(closes, 50);
      const ma200 = calculateSMA(closes, 200);
      return {
        rsi: calculateRSI(closes, 14),
        natr,
        btcCorrelation,
        ma20Distance: ma20 !== undefined && ma20 > 0 ? +(((currentPrice - ma20) / ma20) * 100).toFixed(2) : undefined,
        ma50Distance: ma50 !== undefined && ma50 > 0 ? +(((currentPrice - ma50) / ma50) * 100).toFixed(2) : undefined,
        ma200Distance: ma200 !== undefined && ma200 > 0 ? +(((currentPrice - ma200) / ma200) * 100).toFixed(2) : undefined,
      };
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
      natr,
      btcCorrelation,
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
    const minuteBars = this.minuteBarsStore.get(key);
    const now = Date.now();

    const getExactChange = (ms: number): number | undefined => {
      const targetTime = now - ms;

      // 1. Prefer high-resolution live priceHistoryStore when it covers targetTime accurately.
      if (history && history.length >= 2) {
        const oldest = history[0];
        const maxAllowedSkewMs = Math.min(Math.max(10_000, ms * 0.1), 60_000);
        if (oldest.time <= targetTime + maxAllowedSkewMs) {
          let lo = 0;
          let hi = history.length - 1;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (history[mid].time < targetTime) lo = mid + 1;
            else hi = mid;
          }
          let closest = history[lo];
          if (lo > 0 && Math.abs(history[lo - 1].time - targetTime) <= Math.abs(closest.time - targetTime)) {
            closest = history[lo - 1];
          }
          if (closest && closest.price > 0 && Math.abs(closest.time - targetTime) <= maxAllowedSkewMs) {
            return +(((currentPrice - closest.price) / closest.price) * 100).toFixed(2);
          }
        }
      }

      // 2. For >= 1m windows, use exact exchange-seeded minute bars with intra-bar interpolation
      // so 1m/5m changes don't suffer up to ±30s open-timestamp snapping error.
      if (ms >= 60_000 && minuteBars && minuteBars.length >= 2) {
        const oldestBar = minuteBars[0];
        if (oldestBar.time <= targetTime + 60_000) {
          let lo = 0;
          let hi = minuteBars.length - 1;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (minuteBars[mid].time < targetTime) lo = mid + 1;
            else hi = mid;
          }
          // Find the bar containing targetTime (bar.time <= targetTime < bar.time + 60_000)
          let bar = minuteBars[lo];
          if (bar.time > targetTime && lo > 0) {
            bar = minuteBars[lo - 1];
          }
          if (bar && bar.open > 0 && bar.close > 0) {
            const frac = Math.max(0, Math.min(1, (targetTime - bar.time) / 60_000));
            const refPrice = bar.open + (bar.close - bar.open) * frac;
            if (refPrice > 0) {
              return +(((currentPrice - refPrice) / refPrice) * 100).toFixed(2);
            }
          }
        }
      }

      // 3. Fallback to partial live history span for short windows shortly after startup.
      if (history && history.length >= 2) {
        const oldest = history[0];
        const span = now - oldest.time;
        const minRequiredSpan = Math.min(ms * 0.2, 5_000);
        if (span >= minRequiredSpan) {
          let lo = 0;
          let hi = history.length - 1;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (history[mid].time < targetTime) lo = mid + 1;
            else hi = mid;
          }
          let closest = history[lo];
          if (lo > 0 && Math.abs(history[lo - 1].time - targetTime) <= Math.abs(closest.time - targetTime)) {
            closest = history[lo - 1];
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
    const minuteBars = this.minuteBarsStore.get(key);
    const now = Date.now();

    const getRollingVol = (ms: number): number => {
      if (ms >= 60_000 && minuteBars && minuteBars.length >= 2) {
        const latestBar = minuteBars[minuteBars.length - 1];
        const oldestBar = minuteBars[0];
        if (now - latestBar.time <= 180_000 && now - oldestBar.time >= ms * 0.75) {
          const cutoff = now - ms;
          let sum = 0;
          let exactCount = 0;
          let totalCount = 0;
          for (let i = minuteBars.length - 1; i >= 0; i--) {
            const b = minuteBars[i];
            const barEnd = b.time + 60_000;
            if (barEnd <= cutoff) break;
            totalCount++;
            if (b.isExact) exactCount++;
            if (b.quoteVolume <= 0) continue;
            if (b.time >= cutoff) {
              sum += b.quoteVolume;
            } else {
              const overlapFraction = Math.max(0, Math.min(1, (barEnd - cutoff) / 60_000));
              sum += b.quoteVolume * overlapFraction;
            }
          }
          if (sum > 0 && totalCount > 0 && exactCount / totalCount >= 0.75) {
            return Math.round(sum);
          }
        }
      }

      const baseline = (volume24hUsd * ms) / dayMs;
      if (history && history.length >= 2) {
        const cutoff = now - ms;
        let startPt: { time: number; volumeUsd?: number } | null = null;
        for (let i = history.length - 1; i >= 0; i--) {
          const pt = history[i];
          if (pt.volumeUsd !== undefined && pt.volumeUsd > 0) {
            startPt = pt;
            if (pt.time <= cutoff) break;
          }
        }
        if (startPt && startPt.volumeUsd && startPt.volumeUsd > 0) {
          const covered = now - startPt.time;
          if (covered >= Math.min(ms * 0.5, 30_000)) {
            const deltaQ = volume24hUsd - startPt.volumeUsd;
            const scaledDelta = covered < ms ? (deltaQ * ms) / covered : deltaQ;
            const estimated = baseline + scaledDelta;
            const floor = baseline * 0.15;
            return Math.round(Math.max(floor, estimated));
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
      if (now - closest.time < ms * 0.25) return undefined;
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
    const roundPt = (v: number) => Number(v.toPrecision(5));
    const candles = this.candleStore.get(key);
    if (candles && candles.length >= 4) {
      const slice = candles.slice(-12);
      return slice.map((c) => roundPt(c.close));
    }
    const history = this.priceHistoryStore.get(key);
    if (history && history.length >= 3) {
      const maxPts = 12;
      if (history.length <= maxPts) return history.map((p) => roundPt(p.price));
      const step = (history.length - 1) / (maxPts - 1);
      const out: number[] = [];
      for (let i = 0; i < maxPts; i++) {
        out.push(roundPt(history[Math.round(i * step)].price));
      }
      return out;
    }
    return undefined;
  }
}
