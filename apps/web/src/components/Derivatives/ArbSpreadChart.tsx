'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type AutoscaleInfo,
  type CandlestickData,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import { formatPrice } from '@/lib/format';
import type { DivergingSpreadPoint } from './arbitrageUtils';

interface ArbSpreadChartProps {
  points: DivergingSpreadPoint[];
  upperLabel: string;
  lowerLabel: string;
  height: number;
  isLoading?: boolean;
}

export const ArbSpreadChart: React.FC<ArbSpreadChartProps> = React.memo(({
  points,
  upperLabel,
  lowerLabel,
  height,
  isLoading = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const pointsByTimeRef = useRef<Map<number, DivergingSpreadPoint>>(new Map());
  const dataCountRef = useRef(0);
  const userInteractedRef = useRef(false);

  const [hovered, setHovered] = useState<DivergingSpreadPoint | null>(null);

  const candleData = useMemo(() => {
    const data: CandlestickData<UTCTimestamp>[] = [];
    const byTime = new Map<number, DivergingSpreadPoint>();

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const t = p.time as UTCTimestamp;
      byTime.set(p.time, p);
      data.push({
        time: t,
        open: p.open,
        high: p.high,
        low: p.low,
        close: p.close,
      });
    }

    pointsByTimeRef.current = byTime;
    return data;
  }, [points]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onPointerDown = () => {
      userInteractedRef.current = true;
    };
    const onDoubleClick = () => {
      userInteractedRef.current = false;
      chartRef.current?.timeScale().fitContent();
    };
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('dblclick', onDoubleClick);

    // Keep 1.0000 centered vertically (just like TradingView ratio charts),
    // with at least ±0.02 (±2%) padding so flat 1.0000 runs cleanly through the middle
    // and upward/downward spike wicks pop out sharply.
    const symmetricAroundOne = (original: () => AutoscaleInfo | null): AutoscaleInfo | null => {
      const res = original();
      if (!res || !res.priceRange) return res;
      const dist = Math.max(
        Math.abs(res.priceRange.maxValue - 1),
        Math.abs(1 - res.priceRange.minValue),
        0.02,
      );
      return {
        ...res,
        priceRange: {
          minValue: Math.max(0, 1 - dist),
          maxValue: 1 + dist,
        },
      };
    };

    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: '#000000' },
        textColor: '#9CA3AF',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: 10,
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: 'rgba(255, 255, 255, 0.035)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#787B86', width: 1, style: LineStyle.Dashed, labelBackgroundColor: '#2A2E39' },
        horzLine: { color: '#787B86', width: 1, style: LineStyle.Dashed, labelBackgroundColor: '#2A2E39' },
      },
      handleScroll: {
        mouseWheel: false,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        mouseWheel: false,
        pinch: true,
        axisPressedMouseMove: { time: true, price: true },
        axisDoubleClickReset: { time: true, price: true },
      },
      rightPriceScale: {
        borderColor: '#1E222D',
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      timeScale: {
        borderColor: '#1E222D',
        timeVisible: true,
        secondsVisible: false,
        fixLeftEdge: true,
        rightOffset: 3,
      },
      localization: {
        priceFormatter: (val: number) => val.toFixed(4),
      },
      width: el.clientWidth || 360,
      height,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#089981',
      downColor: '#F23645',
      borderVisible: false,
      wickUpColor: '#089981',
      wickDownColor: '#F23645',
      priceLineVisible: true,
      priceLineWidth: 1,
      priceLineStyle: LineStyle.Dotted,
      lastValueVisible: true,
      priceFormat: {
        type: 'price',
        precision: 4,
        minMove: 0.0001,
      },
      autoscaleInfoProvider: symmetricAroundOne,
    });

    // Subtle horizontal 1.0000 baseline (equal price between Sell and Buy exchanges)
    candleSeries.createPriceLine({
      price: 1,
      color: 'rgba(148, 163, 184, 0.28)',
      lineWidth: 1,
      lineStyle: LineStyle.Solid,
      axisLabelVisible: false,
      title: '',
    });

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || typeof param.time !== 'number') {
        setHovered(null);
        return;
      }
      const pt = pointsByTimeRef.current.get(param.time);
      setHovered(pt ?? null);
    });

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0) {
        chart.applyOptions({ width: Math.floor(rect.width), height });
        if (!userInteractedRef.current && dataCountRef.current > 0) {
          chart.timeScale().fitContent();
        }
      }
    });
    ro.observe(el);

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    dataCountRef.current = 0;
    userInteractedRef.current = false;

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('dblclick', onDoubleClick);
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
    };
  }, [height]);

  useEffect(() => {
    if (!candleSeriesRef.current) return;
    candleSeriesRef.current.setData(candleData);

    const prevCount = dataCountRef.current;
    dataCountRef.current = candleData.length;

    if (candleData.length > 0 && (!userInteractedRef.current || prevCount === 0)) {
      chartRef.current?.timeScale().fitContent();
    }
  }, [candleData]);

  const activePoint = hovered ?? (points.length > 0 ? points[points.length - 1] : null);

  return (
    <div className="relative w-full bg-black" style={{ height }}>
      <div ref={containerRef} className="w-full h-full" />

      {activePoint ? (
        <div className="pointer-events-none absolute top-1.5 left-2 z-10 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono tabular-nums bg-black/75 px-1.5 py-0.5 rounded border border-white/[0.08]">
          <span className="text-white/75 font-semibold">
            {upperLabel} / {lowerLabel}
          </span>
          <span className={activePoint.close >= 1 ? 'text-[#089981] font-bold' : 'text-[#F23645] font-bold'}>
            {activePoint.close.toFixed(4)}
          </span>
          <span className={activePoint.spreadPct >= 0 ? 'text-[#089981] font-semibold' : 'text-[#F23645] font-semibold'}>
            ({activePoint.spreadPct >= 0 ? '+' : ''}
            {activePoint.spreadPct.toFixed(2)}%)
          </span>
          <span className="text-white/50">
            ${formatPrice(activePoint.sellPrice)} / ${formatPrice(activePoint.buyPrice)}
          </span>
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] font-mono text-muted">
          {isLoading ? 'Loading spread history…' : 'Waiting for aligned exchange candles…'}
        </div>
      )}
    </div>
  );
});

ArbSpreadChart.displayName = 'ArbSpreadChart';
