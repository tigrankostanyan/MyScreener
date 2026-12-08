import type { CandlestickData, HistogramData, UTCTimestamp } from 'lightweight-charts';
import type { Candle } from '@/types/index';

export type DrawingTool = 'cursor' | 'measure' | 'trendline' | 'hline';

export interface ChartPoint {
  time: number;
  price: number;
}

export interface TrendlineDrawing {
  id: string;
  p1: ChartPoint;
  p2: ChartPoint;
}

export interface MeasureDrawing {
  p1: ChartPoint;
  p2: ChartPoint;
}

export interface OhlcLegend {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface NormalizedCandle {
  sec: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MeasureStats {
  pct: number;
  delta: number;
  bars: number;
  duration: string;
  totalVolBase: number;
  totalVolUsd: number;
  hlPct: number;
  isPositive: boolean;
}

export function computeNatrPercent(candles: Candle[], period = 14): number | null {
  if (candles.length < 3) return null;
  const start = Math.max(1, candles.length - period);
  let trSum = 0;
  let count = 0;
  for (let i = start; i < candles.length; i++) {
    const c = candles[i];
    const prev = candles[i - 1];
    if (!c || !prev || !Number.isFinite(c.high) || !Number.isFinite(c.low) || !Number.isFinite(prev.close)) {
      continue;
    }
    const tr = Math.max(
      c.high - c.low,
      Math.abs(c.high - prev.close),
      Math.abs(c.low - prev.close),
    );
    trSum += tr;
    count++;
  }
  const lastClose = candles[candles.length - 1]?.close;
  if (count === 0 || !lastClose || lastClose <= 0) return null;
  return (trSum / count / lastClose) * 100;
}

export function formatDuration(
  seconds: number,
  units: { s: string; m: string; h: string; d: string },
): string {
  const abs = Math.max(0, Math.round(seconds));
  if (abs < 60) return `${abs}${units.s}`;
  const mins = Math.floor(abs / 60);
  if (mins < 60) return `${mins}${units.m}`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) return remMins > 0 ? `${hours}${units.h} ${remMins}${units.m}` : `${hours}${units.h}`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}${units.d} ${remHours}${units.h}` : `${days}${units.d}`;
}

export function formatTimeframeLabel(tf: string, locale: 'en' | 'ru'): string {
  if (locale !== 'ru') return tf;
  return tf
    .replace(/s$/, 'с')
    .replace(/m$/, 'м')
    .replace(/h$/, 'ч')
    .replace(/d$/, 'д');
}

export function normalizeCandles(candles: Candle[]): {
  candleData: CandlestickData<UTCTimestamp>[];
  volumeData: HistogramData<UTCTimestamp>[];
  normalizedCandles: NormalizedCandle[];
  latestOhlc: OhlcLegend | null;
} {
  const bySec = new Map<number, Candle>();
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    if (!c || !Number.isFinite(c.time) || !Number.isFinite(c.close)) continue;
    const sec = c.time > 1e12 ? Math.floor(c.time / 1000) : Math.floor(c.time);
    bySec.set(sec, c);
  }
  const sortedSecs = Array.from(bySec.keys()).sort((a, b) => a - b);
  const candleData: CandlestickData<UTCTimestamp>[] = [];
  const volumeData: HistogramData<UTCTimestamp>[] = [];
  const normalizedCandles: NormalizedCandle[] = [];
  for (let i = 0; i < sortedSecs.length; i++) {
    const sec = sortedSecs[i];
    const c = bySec.get(sec)!;
    candleData.push({
      time: sec as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    });
    volumeData.push({
      time: sec as UTCTimestamp,
      value: c.volume || 0,
      color: c.close >= c.open ? 'rgba(14, 203, 129, 0.36)' : 'rgba(246, 70, 93, 0.36)',
    });
    normalizedCandles.push({
      sec,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      volume: c.volume || 0,
    });
  }
  const last = sortedSecs.length > 0 ? bySec.get(sortedSecs[sortedSecs.length - 1])! : null;
  const latestOhlc: OhlcLegend | null = last
    ? { open: last.open, high: last.high, low: last.low, close: last.close, volume: last.volume || 0 }
    : null;
  return { candleData, volumeData, normalizedCandles, latestOhlc };
}

export function computeMeasureStats(
  activeMeasure: MeasureDrawing | null,
  normalizedCandles: NormalizedCandle[],
  units: { s: string; m: string; h: string; d: string },
): MeasureStats | null {
  if (!activeMeasure) return null;
  const { p1, p2 } = activeMeasure;
  const minT = Math.min(p1.time, p2.time);
  const maxT = Math.max(p1.time, p2.time);
  const pct = p1.price > 0 ? ((p2.price - p1.price) / p1.price) * 100 : 0;
  const delta = p2.price - p1.price;

  let bars = 0;
  let totalVolBase = 0;
  let totalVolUsd = 0;
  let rangeHigh = -Infinity;
  let rangeLow = Infinity;
  for (let i = 0; i < normalizedCandles.length; i++) {
    const c = normalizedCandles[i];
    if (c.sec >= minT && c.sec <= maxT) {
      bars++;
      totalVolBase += c.volume;
      totalVolUsd += c.volume * c.close;
      if (c.high > rangeHigh) rangeHigh = c.high;
      if (c.low < rangeLow) rangeLow = c.low;
    }
  }

  const hlPct =
    rangeHigh > rangeLow && rangeLow > 0 && Number.isFinite(rangeHigh) && Number.isFinite(rangeLow)
      ? ((rangeHigh - rangeLow) / rangeLow) * 100
      : Math.abs(pct);

  return {
    pct,
    delta,
    bars,
    duration: formatDuration(maxT - minT, units),
    totalVolBase,
    totalVolUsd,
    hlPct,
    isPositive: pct >= 0,
  };
}
