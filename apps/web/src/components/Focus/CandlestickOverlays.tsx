import React from 'react';
import { formatUsdPrice, formatCompact, formatSignedPercent } from '@/lib/format';
import { useI18n } from '@/i18n';
import type {
  ChartPoint,
  DrawingTool,
  MeasureStats,
  OhlcLegend,
  TrendlineDrawing,
} from './candlestickUtils';

interface CandlestickOverlaysProps {
  compact: boolean;
  height: number;
  chartWidth: number;
  legend: OhlcLegend | null;
  activeTool: DrawingTool;
  trendlines: TrendlineDrawing[];
  draftStart: ChartPoint | null;
  draftEnd: ChartPoint | null;
  projMeasure: { p1: { x: number; y: number } | null; p2: { x: number; y: number } | null } | null;
  measureStats: MeasureStats | null;
  projectPoint: (pt: ChartPoint) => { x: number; y: number } | null;
}

export const CandlestickOverlays: React.FC<CandlestickOverlaysProps> = ({
  compact,
  height,
  chartWidth,
  legend,
  activeTool,
  trendlines,
  draftStart,
  draftEnd,
  projMeasure,
  measureStats,
  projectPoint,
}) => {
  const { t } = useI18n();
  const legendUp = legend ? legend.close >= legend.open : true;

  return (
    <>
      {legend && (
        <div
          className={`absolute top-1 left-1.5 z-10 pointer-events-none flex items-center gap-1.5 whitespace-nowrap overflow-hidden max-w-[calc(100%-86px)] ${
            compact ? 'text-[9px]' : 'text-[11px]'
          } font-mono tabular-nums bg-[#070A0F]/80 px-1.5 py-0.5 rounded`}
        >
          <span className="text-muted">O <span className={legendUp ? 'text-bid' : 'text-ask'}>{formatUsdPrice(legend.open)}</span></span>
          <span className="text-muted">H <span className={legendUp ? 'text-bid' : 'text-ask'}>{formatUsdPrice(legend.high)}</span></span>
          <span className="text-muted">L <span className={legendUp ? 'text-bid' : 'text-ask'}>{formatUsdPrice(legend.low)}</span></span>
          <span className="text-muted">C <span className={legendUp ? 'text-bid' : 'text-ask'}>{formatUsdPrice(legend.close)}</span></span>
          {legend.volume > 0 && (
            <span className="text-muted">V <span className="text-main">{formatCompact(legend.volume, 1)}</span></span>
          )}
        </div>
      )}

      <svg className="absolute inset-0 w-full h-full z-20 pointer-events-none">
        {trendlines.map((tl) => {
          const a = projectPoint(tl.p1);
          const b = projectPoint(tl.p2);
          if (!a || !b) return null;
          return (
            <g key={tl.id}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#38BDF8" strokeWidth={1.8} />
              <circle cx={a.x} cy={a.y} r={2.8} fill="#38BDF8" />
              <circle cx={b.x} cy={b.y} r={2.8} fill="#38BDF8" />
            </g>
          );
        })}

        {activeTool === 'trendline' && draftStart && draftEnd && (() => {
          const a = projectPoint(draftStart);
          const b = projectPoint(draftEnd);
          if (!a || !b) return null;
          return (
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#38BDF8" strokeWidth={1.5} strokeDasharray="4 3" />
          );
        })()}

        {projMeasure && projMeasure.p1 && projMeasure.p2 && measureStats && (() => {
          const { p1, p2 } = projMeasure;
          const x = Math.min(p1.x, p2.x);
          const y = Math.min(p1.y, p2.y);
          const w = Math.max(2, Math.abs(p2.x - p1.x));
          const h = Math.max(2, Math.abs(p2.y - p1.y));
          const boxStroke = '#38BDF8';
          const boxFill = 'rgba(37, 150, 235, 0.18)';
          const vecColor = measureStats.isPositive ? '#0ECB81' : '#F6465D';
          return (
            <g>
              <rect x={x} y={y} width={w} height={h} fill={boxFill} stroke={boxStroke} strokeWidth={1.2} />
              <line
                x1={x}
                y1={y + h / 2}
                x2={x + w}
                y2={y + h / 2}
                stroke="rgba(56, 189, 248, 0.35)"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <line
                x1={x + w / 2}
                y1={y}
                x2={x + w / 2}
                y2={y + h}
                stroke="rgba(56, 189, 248, 0.35)"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={vecColor} strokeWidth={1.6} />
              <circle cx={p1.x} cy={p1.y} r={3} fill={boxStroke} />
              <circle cx={p2.x} cy={p2.y} r={3.5} fill={vecColor} stroke="#070A0F" strokeWidth={1} />
            </g>
          );
        })()}
      </svg>

      {projMeasure && projMeasure.p1 && projMeasure.p2 && measureStats && (() => {
        const boxWidth = 178;
        const boxHeight = 64;
        const midX = (projMeasure.p1.x + projMeasure.p2.x) / 2;
        const maxLeft = Math.max(8, chartWidth - boxWidth - 58);
        const left = Math.min(Math.max(compact ? 30 : 8, midX - boxWidth / 2), maxLeft);
        const preferTop = Math.min(projMeasure.p1.y, projMeasure.p2.y) - boxHeight - 8;
        const fallbackTop = Math.max(projMeasure.p1.y, projMeasure.p2.y) + 8;
        const top = preferTop >= 22 ? preferTop : Math.min(Math.max(22, fallbackTop), Math.max(22, height - boxHeight - 24));

        return (
          <div
            className={`absolute z-30 pointer-events-none px-2.5 py-1.5 rounded-lg border shadow-2xl font-mono text-[10px] tabular-nums backdrop-blur-md ${
              measureStats.isPositive
                ? 'bg-[#081A24]/95 border-[#38BDF8]/65 text-bid'
                : 'bg-[#1D0D14]/95 border-[#F6465D]/65 text-ask'
            }`}
            style={{ left, top, minWidth: boxWidth }}
          >
            <div className="flex items-center justify-between gap-2 font-bold text-[11px]">
              <span>{formatSignedPercent(measureStats.pct)}</span>
              <span className="text-[10px] opacity-90">
                ({measureStats.delta >= 0 ? '+' : '-'}{formatUsdPrice(Math.abs(measureStats.delta))})
              </span>
            </div>
            <div className="text-[9.5px] text-slate-300 mt-0.5 flex items-center justify-between gap-2">
              <span>{t('chart.measure.bars', { count: measureStats.bars })} · {measureStats.duration}</span>
              <span className="text-[#38BDF8]">H-L {measureStats.hlPct.toFixed(2)}%</span>
            </div>
            <div className="text-[9.5px] text-slate-400 mt-0.5 flex items-center justify-between gap-2">
              <span>{t('chart.measure.vol')} <span className="font-semibold text-white">${formatCompact(measureStats.totalVolUsd, 2)}</span></span>
              <span>{t('chart.measure.qty')} <span className="font-semibold text-slate-200">{formatCompact(measureStats.totalVolBase, 1)}</span></span>
            </div>
          </div>
        );
      })()}
    </>
  );
};
