import React from 'react';
import { Crosshair, Ruler, TrendingUp, Minus, Trash2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { TIMEFRAMES } from '@/lib/constants';
import { useI18n } from '@/i18n';
import { formatTimeframeLabel, type DrawingTool } from './candlestickUtils';

interface CandlestickToolbarProps {
  chartTimeframe: string;
  onChangeTimeframe?: (tf: '30s' | '1m' | '5m' | '15m' | '1h' | '4h' | '1d') => void;
  activeTool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
  onResetZoom: () => void;
  onClearDrawings: () => void;
  hasDrawings: boolean;
  bidWallCount: number;
  askWallCount: number;
}

export const CandlestickToolbar: React.FC<CandlestickToolbarProps> = React.memo(({
  chartTimeframe,
  onChangeTimeframe,
  activeTool,
  onSelectTool,
  onResetZoom,
  onClearDrawings,
  hasDrawings,
  bidWallCount,
  askWallCount,
}) => {
  const { t, locale } = useI18n();

  return (
    <div className="px-3 py-2 border-b border-divider bg-card flex flex-wrap items-center justify-between gap-1.5 shrink-0">
      <div className="flex items-center gap-1 flex-wrap">
        {onChangeTimeframe && (TIMEFRAMES as string[]).map((tf) => (
          <button
            key={tf}
            type="button"
            onClick={() => onChangeTimeframe(tf as any)}
            className={`px-2 py-1 text-[11px] rounded font-mono font-semibold transition-colors cursor-pointer ${
              chartTimeframe === tf
                ? 'bg-accent/15 text-accent border border-accent/40'
                : 'text-muted hover:text-main bg-primary border border-divider'
            }`}
          >
            {formatTimeframeLabel(tf, locale)}
          </button>
        ))}

        <div className="flex items-center gap-0.5 bg-primary border border-divider rounded p-0.5 ml-1">
          <button
            type="button"
            onClick={() => onSelectTool('cursor')}
            className={`p-1 rounded transition cursor-pointer ${activeTool === 'cursor' ? 'bg-panel text-accent' : 'text-muted hover:text-white'}`}
            title={t('chart.tool.crosshairTitle')}
          >
            <Crosshair size={13} />
          </button>
          <button
            type="button"
            onClick={() => onSelectTool('measure')}
            className={`flex items-center gap-1 px-1.5 py-1 rounded text-[10px] font-semibold transition cursor-pointer ${activeTool === 'measure' ? 'bg-accent text-white' : 'text-muted hover:text-white'}`}
            title={t('chart.tool.measureTitle')}
          >
            <Ruler size={13} />
            <span>{t('chart.tool.measure')}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTool('trendline')}
            className={`p-1 rounded transition cursor-pointer ${activeTool === 'trendline' ? 'bg-accent text-white' : 'text-muted hover:text-white'}`}
            title={t('chart.tool.trendlineTitle')}
          >
            <TrendingUp size={13} />
          </button>
          <button
            type="button"
            onClick={() => onSelectTool('hline')}
            className={`p-1 rounded transition cursor-pointer ${activeTool === 'hline' ? 'bg-accent text-white' : 'text-muted hover:text-white'}`}
            title={t('chart.tool.hlineTitle')}
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            onClick={onResetZoom}
            className="p-1 rounded text-muted hover:text-white transition cursor-pointer"
            title={t('chart.tool.resetZoomTitle')}
          >
            <RotateCcw size={13} />
          </button>
          {hasDrawings && (
            <button
              type="button"
              onClick={onClearDrawings}
              className="p-1 rounded text-ask/80 hover:text-ask hover:bg-ask/10 transition cursor-pointer"
              title={t('chart.tool.clearDrawingsTitle')}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 text-[11px] text-muted">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-sm bg-bid inline-block" />
          <span className="tabular-nums">{t('chart.bidWalls', { count: bidWallCount })}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-sm bg-ask inline-block" />
          <span className="tabular-nums">{t('chart.askWalls', { count: askWallCount })}</span>
        </div>
      </div>
    </div>
  );
});

CandlestickToolbar.displayName = 'CandlestickToolbar';

interface CompactChartToolbarProps {
  activeTool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
  onZoomBy: (factor: number) => void;
  onResetZoom: () => void;
  onClearDrawings: () => void;
  hasDrawings: boolean;
}

export const CompactChartToolbar: React.FC<CompactChartToolbarProps> = React.memo(({
  activeTool,
  onSelectTool,
  onZoomBy,
  onResetZoom,
  onClearDrawings,
  hasDrawings,
}) => {
  const { t } = useI18n();

  return (
    <div className="absolute left-1.5 top-7 z-30 flex flex-col gap-0.5 bg-[#0A0F18]/85 backdrop-blur-sm border border-white/[0.08] rounded-md p-0.5 shadow-lg">
      <button
        type="button"
        onClick={() => onSelectTool('measure')}
        className={`p-1 rounded transition cursor-pointer ${activeTool === 'measure' ? 'bg-[#2596EB] text-white' : 'text-slate-500 hover:text-white'}`}
        title={t('chart.compact.measureTitle')}
      >
        <Ruler size={11} />
      </button>
      <button
        type="button"
        onClick={() => onSelectTool('cursor')}
        className={`p-1 rounded transition cursor-pointer ${activeTool === 'cursor' ? 'bg-[#24C4E8]/20 text-[#24C4E8]' : 'text-slate-500 hover:text-white'}`}
        title={t('chart.compact.panTitle')}
      >
        <Crosshair size={11} />
      </button>
      <button
        type="button"
        onClick={() => onZoomBy(0.75)}
        className="p-1 rounded text-slate-500 hover:text-white transition cursor-pointer"
        title={t('chart.compact.zoomInTitle')}
      >
        <ZoomIn size={11} />
      </button>
      <button
        type="button"
        onClick={() => onZoomBy(1.33)}
        className="p-1 rounded text-slate-500 hover:text-white transition cursor-pointer"
        title={t('chart.compact.zoomOutTitle')}
      >
        <ZoomOut size={11} />
      </button>
      <button
        type="button"
        onClick={onResetZoom}
        className="p-1 rounded text-slate-500 hover:text-white transition cursor-pointer"
        title={t('chart.compact.resetZoomTitle')}
      >
        <RotateCcw size={11} />
      </button>
      {hasDrawings && (
        <button
          type="button"
          onClick={onClearDrawings}
          className="p-1 rounded text-ask/80 hover:text-ask hover:bg-ask/15 transition cursor-pointer"
          title={t('chart.compact.clearSelectionTitle')}
        >
          <Trash2 size={11} />
        </button>
      )}
    </div>
  );
});

CompactChartToolbar.displayName = 'CompactChartToolbar';
