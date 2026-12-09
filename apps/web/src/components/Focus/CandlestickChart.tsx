import React, { useMemo, useRef, useCallback } from 'react';
import type { Candle, DetectedWall, MarketTicker } from '@/types/index';
import { useI18n } from '@/i18n';
import {
  computeMeasureStats,
  computeNatrPercent,
  normalizeCandles,
  type ChartPoint,
  type DrawingTool,
} from './candlestickUtils';
import { useCandlestickDrawings } from './useCandlestickDrawings';
import { useLightweightChart } from './useLightweightChart';
import { CandlestickToolbar, CompactChartToolbar } from './CandlestickToolbar';
import { CandlestickOverlays } from './CandlestickOverlays';

export type { DrawingTool };
export { computeNatrPercent };

interface CandlestickChartProps {
  candles: Candle[];
  symbolWalls: DetectedWall[];
  chartTimeframe: string;
  ticker: MarketTicker | null;
  onChangeTimeframe?: (tf: '30s' | '1m' | '5m' | '15m' | '1h' | '4h' | '1d') => void;
  height?: number;
  compact?: boolean;
  watermarkText?: string;
}

export const CandlestickChart: React.FC<CandlestickChartProps> = React.memo(({
  candles,
  symbolWalls,
  chartTimeframe,
  ticker,
  onChangeTimeframe,
  height = 360,
  compact = false,
  watermarkText,
}) => {
  const { t } = useI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const getPointRef = useRef<(clientX: number, clientY: number) => ChartPoint | null>(() => null);

  const getPointProxy = useCallback(
    (clientX: number, clientY: number) => getPointRef.current(clientX, clientY),
    [],
  );

  const { bidWallCount, askWallCount } = useMemo(() => {
    let bid = 0;
    let ask = 0;
    for (let i = 0; i < symbolWalls.length; i++) {
      if (symbolWalls[i].side === 'BID') bid++;
      else ask++;
    }
    return { bidWallCount: bid, askWallCount: ask };
  }, [symbolWalls]);

  const { candleData, volumeData, normalizedCandles, latestOhlc } = useMemo(
    () => normalizeCandles(candles),
    [candles],
  );

  const drawings = useCandlestickDrawings({
    compact,
    chartTimeframe,
    symbol: ticker?.symbol,
    getPointFromClient: getPointProxy,
  });

  const chart = useLightweightChart({
    stageRef,
    containerRef,
    height,
    compact,
    chartTimeframe,
    symbol: ticker?.symbol,
    lastPrice: ticker?.lastPrice,
    candleData,
    volumeData,
    normalizedCandles,
    symbolWalls,
    userHLines: drawings.userHLines,
    hasOverlays: drawings.trendlines.length > 0 || Boolean(drawings.draftStart) || Boolean(drawings.activeMeasure),
    labels: {
      bid: t('walls.side.bid'),
      ask: t('walls.side.ask'),
      levelTitle: t('chart.levelTitle'),
    },
  });

  getPointRef.current = chart.getPointFromClient;

  const measureStats = useMemo(
    () =>
      computeMeasureStats(drawings.activeMeasure, normalizedCandles, {
        s: t('chart.unit.s'),
        m: t('chart.unit.m'),
        h: t('chart.unit.h'),
        d: t('chart.unit.d'),
      }),
    [drawings.activeMeasure, normalizedCandles, t],
  );

  const legend = chart.hoveredOhlc ?? latestOhlc;
  const projMeasure = drawings.activeMeasure
    ? {
        p1: chart.projectPoint(drawings.activeMeasure.p1),
        p2: chart.projectPoint(drawings.activeMeasure.p2),
      }
    : null;

  const displayWatermark = useMemo(() => {
    if (watermarkText) return watermarkText;
    if (!ticker?.symbol) return '';
    return ticker.symbol.replace(/(USDT|USDC|USD|PERP|-PERP|_USDT)$/i, '') || ticker.symbol;
  }, [watermarkText, ticker?.symbol]);

  return (
    <div className="flex flex-col min-w-0">
      {!compact && (
        <CandlestickToolbar
          chartTimeframe={chartTimeframe}
          onChangeTimeframe={onChangeTimeframe}
          activeTool={drawings.activeTool}
          onSelectTool={drawings.selectTool}
          onResetZoom={chart.handleResetZoom}
          onClearDrawings={drawings.handleClearDrawings}
          hasDrawings={drawings.hasDrawings}
          bidWallCount={bidWallCount}
          askWallCount={askWallCount}
        />
      )}

      <div
        ref={stageRef}
        className="relative bg-[#070A0F] shrink-0 border-b border-divider select-none overscroll-contain touch-pan-y"
        onMouseDownCapture={drawings.handleStageMouseDownCapture}
        onDoubleClick={() => {
          if (drawings.activeTool === 'cursor') chart.handleResetZoom();
        }}
      >
        {displayWatermark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden"
          >
            <span
              className={`font-bold tracking-[0.14em] uppercase text-white/[0.055] select-none ${
                compact ? 'text-2xl sm:text-3xl' : 'text-5xl sm:text-6xl'
              }`}
            >
              {displayWatermark}
            </span>
          </div>
        )}

        {compact && (
          <CompactChartToolbar
            activeTool={drawings.activeTool}
            onSelectTool={drawings.selectTool}
            onZoomBy={chart.handleZoomBy}
            onResetZoom={chart.handleResetZoom}
            onClearDrawings={drawings.handleClearDrawings}
            hasDrawings={drawings.hasDrawings}
          />
        )}

        <div ref={containerRef} className="w-full relative z-[2]" style={{ height }} />

        {drawings.overlayInteractive && (
          <div
            className="absolute top-0 left-0 right-[76px] bottom-[26px] z-20 cursor-crosshair"
            onMouseDown={drawings.handleOverlayMouseDown}
            onMouseMove={drawings.handleOverlayMouseMove}
          />
        )}

        <CandlestickOverlays
          compact={compact}
          height={height}
          chartWidth={chart.chartWidthRef.current}
          legend={legend}
          activeTool={drawings.activeTool}
          trendlines={drawings.trendlines}
          draftStart={drawings.draftStart}
          draftEnd={drawings.draftEnd}
          projMeasure={projMeasure}
          measureStats={measureStats}
          projectPoint={chart.projectPoint}
        />

        {candleData.length === 0 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none text-muted text-xs">
            {t('chart.loading')}
          </div>
        )}
      </div>
    </div>
  );
});

CandlestickChart.displayName = 'CandlestickChart';
