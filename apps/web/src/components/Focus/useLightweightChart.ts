import { useEffect, useRef, useState, useCallback } from 'react';
import type React from 'react';
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  LineStyle,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type IPriceLine,
  type UTCTimestamp,
  type CandlestickData,
  type HistogramData,
} from 'lightweight-charts';
import type { DetectedWall } from '@/types/index';
import { formatCompact } from '@/lib/format';
import type { ChartPoint, NormalizedCandle, OhlcLegend } from './candlestickUtils';

interface UseLightweightChartParams {
  stageRef: React.RefObject<HTMLDivElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  height: number;
  compact: boolean;
  chartTimeframe: string;
  symbol?: string;
  lastPrice?: number;
  candleData: CandlestickData<UTCTimestamp>[];
  volumeData: HistogramData<UTCTimestamp>[];
  normalizedCandles: NormalizedCandle[];
  symbolWalls: DetectedWall[];
  userHLines: number[];
  hasOverlays?: boolean;
  labels: { bid: string; ask: string; levelTitle: string };
}

export function useLightweightChart({
  stageRef,
  containerRef,
  height,
  compact,
  chartTimeframe,
  symbol,
  lastPrice,
  candleData,
  volumeData,
  normalizedCandles,
  symbolWalls,
  userHLines,
  hasOverlays = false,
  labels,
}: UseLightweightChartParams) {
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const wallLinesRef = useRef<IPriceLine[]>([]);
  const userHLinesRef = useRef<IPriceLine[]>([]);
  const lastFittedCountRef = useRef(0);
  const lastPrecisionRef = useRef<number | null>(null);
  const lastPriceRef = useRef(lastPrice);
  const liveBarRef = useRef<CandlestickData<UTCTimestamp> | null>(null);
  const hasOverlaysRef = useRef(hasOverlays);
  const chartWidthRef = useRef(400);

  lastPriceRef.current = lastPrice;
  hasOverlaysRef.current = hasOverlays;

  const [hoveredOhlc, setHoveredOhlc] = useState<OhlcLegend | null>(null);
  const [, setRenderTick] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const initialWidth = el.clientWidth || 400;
    chartWidthRef.current = initialWidth;

    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: '#070A0F' },
        textColor: '#8B97AA',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: compact ? 10 : 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: 'rgba(35, 44, 59, 0.35)' },
        horzLines: { color: 'rgba(35, 44, 59, 0.35)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#38BDF8', width: 1, style: LineStyle.Dashed, labelBackgroundColor: '#1D2533' },
        horzLine: { color: '#38BDF8', width: 1, style: LineStyle.Dashed, labelBackgroundColor: '#1D2533' },
      },
      handleScroll: {
        mouseWheel: !compact,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        mouseWheel: !compact,
        pinch: true,
        axisPressedMouseMove: { time: true, price: true },
        axisDoubleClickReset: { time: true, price: true },
      },
      rightPriceScale: {
        borderColor: '#1E2736',
        scaleMargins: { top: 0.08, bottom: 0.22 },
      },
      timeScale: {
        borderColor: '#1E2736',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
      },
      width: initialWidth,
      height,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#0ECB81',
      downColor: '#F6465D',
      borderVisible: false,
      wickUpColor: '#0ECB81',
      wickDownColor: '#F6465D',
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.80, bottom: 0 },
    });

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setHoveredOhlc(null);
        return;
      }
      const cVal = param.seriesData.get(candleSeries) as CandlestickData<UTCTimestamp> | undefined;
      const vVal = param.seriesData.get(volumeSeries) as HistogramData<UTCTimestamp> | undefined;
      if (cVal) {
        setHoveredOhlc({
          open: cVal.open,
          high: cVal.high,
          low: cVal.low,
          close: cVal.close,
          volume: vVal?.value ?? 0,
        });
      }
    });

    chart.timeScale().subscribeVisibleLogicalRangeChange(() => {
      if (hasOverlaysRef.current) {
        setRenderTick((tick) => (tick + 1) % 100000);
      }
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;
    lastFittedCountRef.current = 0;
    lastPrecisionRef.current = null;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          const w = Math.floor(entry.contentRect.width);
          if (w !== chartWidthRef.current) {
            chartWidthRef.current = w;
            chart.applyOptions({ width: w });
            if (hasOverlaysRef.current) {
              setRenderTick((tick) => (tick + 1) % 100000);
            }
          }
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      wallLinesRef.current = [];
      userHLinesRef.current = [];
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
    };
  }, [containerRef, compact]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.applyOptions({ height });
  }, [height]);

  useEffect(() => {
    lastFittedCountRef.current = 0;
  }, [chartTimeframe, symbol]);

  useEffect(() => {
    const cs = candleSeriesRef.current;
    const vs = volumeSeriesRef.current;
    const chart = chartRef.current;
    if (!cs || !vs || !chart) return;

    cs.setData(candleData);
    vs.setData(volumeData);
    liveBarRef.current = candleData.length > 0 ? { ...candleData[candleData.length - 1] } : null;

    if (candleData.length === 0) {
      lastFittedCountRef.current = 0;
      return;
    }

    const refPrice = candleData[candleData.length - 1]?.close || lastPriceRef.current || 1;
    const precision = refPrice < 0.0001 ? 8 : refPrice < 0.001 ? 7 : refPrice < 0.01 ? 6 : refPrice < 1 ? 4 : refPrice < 100 ? 3 : 2;
    if (lastPrecisionRef.current !== precision) {
      lastPrecisionRef.current = precision;
      cs.applyOptions({
        priceFormat: {
          type: 'price',
          precision,
          minMove: Number((1 / Math.pow(10, precision)).toFixed(precision)),
        },
      });
    }

    if (
      lastFittedCountRef.current === 0 ||
      (lastFittedCountRef.current < 10 && candleData.length >= 10)
    ) {
      chart.timeScale().fitContent();
      lastFittedCountRef.current = candleData.length;
    }
  }, [candleData, volumeData]);

  // Live-update the latest forming candle on every ticker price tick, accumulating intra-bar
  // high/low wicks and rolling over to a new bar automatically when the timeframe bucket advances.
  useEffect(() => {
    const cs = candleSeriesRef.current;
    if (!cs || lastPrice === undefined || !Number.isFinite(lastPrice) || lastPrice <= 0) return;
    if (candleData.length === 0) return;

    const tfSecMap: Record<string, number> = {
      '30s': 30,
      '1m': 60,
      '5m': 300,
      '15m': 900,
      '30m': 1800,
      '1h': 3600,
      '4h': 14400,
      '1d': 86400,
    };
    const tfSec = tfSecMap[chartTimeframe] ?? 300;
    const nowBucket = (Math.floor(Date.now() / 1000 / tfSec) * tfSec) as UTCTimestamp;
    const cur = liveBarRef.current ?? candleData[candleData.length - 1];

    let nextBar: CandlestickData<UTCTimestamp>;
    if (nowBucket > cur.time) {
      const open = cur.close;
      nextBar = {
        time: nowBucket,
        open,
        high: Math.max(open, lastPrice),
        low: Math.min(open, lastPrice),
        close: lastPrice,
      };
    } else {
      nextBar = {
        time: cur.time,
        open: cur.open,
        high: Math.max(cur.high, lastPrice),
        low: Math.min(cur.low, lastPrice),
        close: lastPrice,
      };
    }
    liveBarRef.current = nextBar;
    try {
      cs.update(nextBar);
    } catch {
      // Ignore out-of-order updates while timeframe/symbol is switching.
    }
  }, [lastPrice, candleData, chartTimeframe]);

  useEffect(() => {
    const cs = candleSeriesRef.current;
    if (!cs) return;

    for (const line of wallLinesRef.current) {
      try { cs.removePriceLine(line); } catch {}
    }
    wallLinesRef.current = [];

    const topWalls = [...symbolWalls]
      .sort((a, b) => b.volumeUsd - a.volumeUsd)
      .slice(0, compact ? 4 : 10);

    for (const w of topWalls) {
      const isBid = w.side === 'BID';
      const line = cs.createPriceLine({
        price: w.price,
        color: isBid ? '#0ECB81' : '#F6465D',
        lineWidth: w.state === 'CONFIRMED' ? 2 : 1,
        lineStyle: w.state === 'CONFIRMED' ? LineStyle.Dashed : LineStyle.Dotted,
        axisLabelVisible: !compact,
        title: `${isBid ? labels.bid : labels.ask} $${formatCompact(w.volumeUsd, 1)}`,
      });
      wallLinesRef.current.push(line);
    }
  }, [symbolWalls, compact, labels.bid, labels.ask]);

  useEffect(() => {
    const cs = candleSeriesRef.current;
    if (!cs) return;

    for (const line of userHLinesRef.current) {
      try { cs.removePriceLine(line); } catch {}
    }
    userHLinesRef.current = [];

    for (const price of userHLines) {
      const line = cs.createPriceLine({
        price,
        color: '#F59E0B',
        lineWidth: 2,
        lineStyle: LineStyle.Solid,
        axisLabelVisible: true,
        title: labels.levelTitle,
      });
      userHLinesRef.current.push(line);
    }
  }, [userHLines, labels.levelTitle]);

  const getPointFromClient = useCallback((clientX: number, clientY: number): ChartPoint | null => {
    const chart = chartRef.current;
    const cs = candleSeriesRef.current;
    const el = containerRef.current;
    if (!chart || !cs || !el || normalizedCandles.length === 0) return null;

    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));

    const price = cs.coordinateToPrice(y);
    if (price === null || !Number.isFinite(price)) return null;

    let time = chart.timeScale().coordinateToTime(x) as number | null;
    if (time === null) {
      const logical = chart.timeScale().coordinateToLogical(x);
      if (logical !== null && Number.isFinite(logical)) {
        const idx = Math.max(0, Math.min(normalizedCandles.length - 1, Math.round(logical)));
        time = normalizedCandles[idx].sec;
      } else {
        const idx = Math.max(
          0,
          Math.min(normalizedCandles.length - 1, Math.round((x / Math.max(1, rect.width)) * (normalizedCandles.length - 1))),
        );
        time = normalizedCandles[idx].sec;
      }
    }
    if (time === null || !Number.isFinite(time)) return null;
    return { time, price };
  }, [containerRef, normalizedCandles]);

  const projectPoint = useCallback((pt: ChartPoint): { x: number; y: number } | null => {
    const chart = chartRef.current;
    const cs = candleSeriesRef.current;
    if (!chart || !cs) return null;
    let x = chart.timeScale().timeToCoordinate(pt.time as UTCTimestamp);
    if (x === null && normalizedCandles.length > 0) {
      let bestIdx = 0;
      let bestDiff = Infinity;
      for (let i = 0; i < normalizedCandles.length; i++) {
        const diff = Math.abs(normalizedCandles[i].sec - pt.time);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestIdx = i;
        }
      }
      x = chart.timeScale().logicalToCoordinate(bestIdx as any);
    }
    const y = cs.priceToCoordinate(pt.price);
    if (x === null || y === null) return null;
    return { x, y };
  }, [normalizedCandles]);

  const handleResetZoom = useCallback(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.priceScale('right').setAutoScale(true);
    chart.timeScale().fitContent();
  }, []);

  const handleZoomBy = useCallback((factor: number) => {
    const ts = chartRef.current?.timeScale();
    if (!ts) return;
    const range = ts.getVisibleLogicalRange();
    if (!range) return;
    const span = range.to - range.from;
    const nextSpan = Math.max(8, Math.min(300, span * factor));
    const center = (range.from + range.to) / 2;
    ts.setVisibleLogicalRange({
      from: center - nextSpan / 2,
      to: center + nextSpan / 2,
    });
  }, []);

  const handlePriceScaleZoomBy = useCallback((factor: number) => {
    const chart = chartRef.current;
    if (!chart) return;
    const ps = chart.priceScale('right');
    const range = ps.getVisibleRange();
    if (!range || !Number.isFinite(range.from) || !Number.isFinite(range.to)) return;
    const span = range.to - range.from;
    if (span <= 0) return;
    const mid = (range.from + range.to) / 2;
    const nextHalf = (span / 2) * factor;
    if (!Number.isFinite(nextHalf) || nextHalf <= 0) return;
    ps.setAutoScale(false);
    ps.setVisibleRange({ from: mid - nextHalf, to: mid + nextHalf });
    setRenderTick((tick) => (tick + 1) % 100000);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      const chart = chartRef.current;
      if (!chart) return;
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      const psWidth = Math.max(chart.priceScale('right').width(), 64);

      if (relX >= rect.width - psWidth) {
        e.preventDefault();
        e.stopPropagation();
        const intensity = Math.min(Math.abs(e.deltaY), 120) / 100;
        const step = 0.14 * Math.max(0.18, intensity);
        handlePriceScaleZoomBy(e.deltaY > 0 ? 1 + step : 1 / (1 + step));
        return;
      }

      if (e.ctrlKey || e.metaKey || relY >= rect.height - 26) {
        e.preventDefault();
        e.stopPropagation();
        handleZoomBy(e.deltaY > 0 ? 1.18 : 0.84);
      }
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false, capture: true });
    return () => el.removeEventListener('wheel', onNativeWheel, { capture: true });
  }, [stageRef, handleZoomBy, handlePriceScaleZoomBy]);

  return {
    hoveredOhlc,
    chartWidthRef,
    getPointFromClient,
    projectPoint,
    handleResetZoom,
    handleZoomBy,
  };
}
