export interface BollingerBandsResult {
  upper: number;
  middle: number;
  lower: number;
  widthPercent: number;
}

export interface MACDResult {
  value: number;
  signal: number;
  histogram: number;
}

export interface CandleLike {
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export function calculateSMA(closes: number[], period: number): number | undefined {
  if (!closes || closes.length < period || period <= 0) return undefined;
  const slice = closes.slice(-period);
  const sum = slice.reduce((acc, v) => acc + v, 0);
  return sum / period;
}

export function calculateEMA(closes: number[], period: number): number | undefined {
  if (!closes || closes.length < period || period <= 0) return undefined;
  const k = 2 / (period + 1);
  let ema = closes.slice(0, period).reduce((acc, v) => acc + v, 0) / period;
  for (let i = period; i < closes.length; i++) {
    ema = closes[i] * k + ema * (1 - k);
  }
  return ema;
}

export function calculateRSI(closes: number[], period = 14): number | undefined {
  if (!closes || closes.length < period + 1) return undefined;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff >= 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  const rsi = 100 - (100 / (1 + rs));
  return +rsi.toFixed(1);
}

export function calculateATR(candles: CandleLike[], period = 14): number | undefined {
  if (!candles || candles.length < period + 1) return undefined;

  const trueRanges: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;

    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    trueRanges.push(tr);
  }

  if (trueRanges.length < period) return undefined;

  let atr = trueRanges.slice(0, period).reduce((acc, v) => acc + v, 0) / period;

  for (let i = period; i < trueRanges.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period;
  }

  return atr;
}

export function calculateNATR(candles: CandleLike[], period = 14): number | undefined {
  const atr = calculateATR(candles, period);
  if (atr === undefined || !Number.isFinite(atr)) return undefined;
  const lastClose = candles[candles.length - 1]?.close;
  if (!lastClose || lastClose <= 0) return undefined;
  return +((atr / lastClose) * 100).toFixed(2);
}

export function calculatePearsonCorrelation(seriesA: number[], seriesB: number[]): number | undefined {
  const n = Math.min(seriesA.length, seriesB.length);
  if (n < 10) return undefined;
  const a = seriesA.slice(-n);
  const b = seriesB.slice(-n);
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < n; i++) {
    sumA += a[i];
    sumB += b[i];
  }
  const meanA = sumA / n;
  const meanB = sumB / n;
  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }
  const denom = Math.sqrt(varA * varB);
  if (denom <= 1e-12) return undefined;
  const r = Math.max(-1, Math.min(1, cov / denom));
  return +r.toFixed(2);
}

export function calculateBollingerBands(closes: number[], period = 20, multiplier = 2): BollingerBandsResult | undefined {
  if (!closes || closes.length < period) return undefined;

  const slice = closes.slice(-period);
  const sma = slice.reduce((acc, v) => acc + v, 0) / period;

  const variance = slice.reduce((acc, v) => acc + Math.pow(v - sma, 2), 0) / period;
  const stdDev = Math.sqrt(variance);

  const upper = sma + multiplier * stdDev;
  const lower = sma - multiplier * stdDev;
  const middle = sma;
  const widthPercent = middle > 0 ? +(((upper - lower) / middle) * 100).toFixed(2) : 0;

  return { upper, middle, lower, widthPercent };
}

export function calculateMACD(
  closes: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): MACDResult | undefined {
  if (!closes || closes.length < slowPeriod + signalPeriod) return undefined;

  const macdLine: number[] = [];
  const kFast = 2 / (fastPeriod + 1);
  const kSlow = 2 / (slowPeriod + 1);

  let emaFast = closes.slice(0, fastPeriod).reduce((acc, v) => acc + v, 0) / fastPeriod;
  let emaSlow = closes.slice(0, slowPeriod).reduce((acc, v) => acc + v, 0) / slowPeriod;

  for (let i = fastPeriod; i < slowPeriod; i++) {
    emaFast = closes[i] * kFast + emaFast * (1 - kFast);
  }

  macdLine.push(emaFast - emaSlow);

  for (let i = slowPeriod; i < closes.length; i++) {
    emaFast = closes[i] * kFast + emaFast * (1 - kFast);
    emaSlow = closes[i] * kSlow + emaSlow * (1 - kSlow);
    macdLine.push(emaFast - emaSlow);
  }

  if (macdLine.length < signalPeriod) return undefined;

  const kSignal = 2 / (signalPeriod + 1);
  let signal = macdLine.slice(0, signalPeriod).reduce((acc, v) => acc + v, 0) / signalPeriod;
  for (let i = signalPeriod; i < macdLine.length; i++) {
    signal = macdLine[i] * kSignal + signal * (1 - kSignal);
  }

  const latestMacd = macdLine[macdLine.length - 1];
  const histogram = latestMacd - signal;

  return {
    value: latestMacd,
    signal,
    histogram
  };
}
