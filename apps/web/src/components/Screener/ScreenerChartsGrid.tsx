'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import type { MarketTicker, ScreenerFilters, ExchangeId, MarketType, Timeframe } from '@/types/index';
import type { WallSummary } from './ScreenerTable';
import { WhaleTracerModal } from './WhaleTracerModal';
import { ScreenerChartTile } from './ScreenerChartTile';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';

interface ScreenerChartsGridProps {
  tickers: MarketTicker[];
  filters: ScreenerFilters;
  watchlistedKeys: Set<string>;
  wallsBySymbol: Map<string, WallSummary>;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol: (symbol: string) => void;
  onHoverCoinEnter?: (ticker: MarketTicker, index: number) => void;
  onHoverCoinLeave?: (key: string) => void;
}

const CHART_COUNT_OPTIONS = [2, 4, 6, 8, 9, 12, 16, 20, 24] as const;
type ChartCount = (typeof CHART_COUNT_OPTIONS)[number];

function getGridConfig(count: ChartCount): { cols: string; chartHeight: number } {
  if (count === 2) return { cols: 'grid-cols-1 lg:grid-cols-2', chartHeight: 380 };
  if (count === 4) return { cols: 'grid-cols-1 lg:grid-cols-2', chartHeight: 310 };
  if (count === 6) return { cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3', chartHeight: 265 };
  if (count === 8) return { cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4', chartHeight: 245 };
  if (count === 9) return { cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3', chartHeight: 225 };
  if (count <= 12) return { cols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', chartHeight: 220 };
  return { cols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', chartHeight: 205 };
}

const GRID_TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];

export const ScreenerChartsGrid: React.FC<ScreenerChartsGridProps> = React.memo(
  ({
    tickers,
    filters,
    watchlistedKeys,
    wallsBySymbol,
    onSelectSymbol,
    onToggleWatchlist,
    onBlacklistSymbol,
    onHoverCoinEnter,
    onHoverCoinLeave,
  }) => {
    const { t } = useI18n();
    const [chartCount, setChartCount] = useState<ChartCount>(8);
    const [gridTimeframe, setGridTimeframe] = useState<Timeframe>('1h');
    const [page, setPage] = useState(0);
    const [whaleSymbol, setWhaleSymbol] = useState<string | null>(null);

    const cfg = getGridConfig(chartCount);
    const totalPages = Math.max(1, Math.ceil(tickers.length / chartCount));
    const safePage = Math.min(page, totalPages - 1);
    const visible = tickers.slice(safePage * chartCount, (safePage + 1) * chartCount);

    const updateChartCount = (next: ChartCount) => {
      setChartCount(next);
      setPage(0);
    };

    const countIndex = CHART_COUNT_OPTIONS.indexOf(chartCount);
    const changeTf = filters.changeTimeframe || filters.timeframe || '5m';
    const volTf = filters.volumeTimeframe || changeTf;

    if (tickers.length === 0) {
      return (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState message={t('screener.empty')} />
        </div>
      );
    }

    return (
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#05080D]">
        <div className="px-3 py-1.5 border-b border-divider bg-card flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-primary rounded border border-divider p-0.5 gap-0.5">
              <button
                type="button"
                disabled={countIndex <= 0}
                onClick={() => updateChartCount(CHART_COUNT_OPTIONS[Math.max(0, countIndex - 1)])}
                className="p-1 rounded text-muted hover:text-white hover:bg-panel disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer transition"
                title={t('screener.charts.decreaseCharts')}
              >
                <Minus size={11} />
              </button>
              <select
                value={chartCount}
                onChange={(e) => updateChartCount(Number(e.target.value) as ChartCount)}
                aria-label={t('screener.charts.perPageAria')}
                className="bg-panel text-accent font-mono text-[11px] font-bold px-2 py-0.5 rounded outline-none cursor-pointer"
              >
                {CHART_COUNT_OPTIONS.map((count) => (
                  <option key={count} value={count} className="bg-[#0B0F17] text-white">
                    {t('screener.charts.countOption', { count })}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={countIndex >= CHART_COUNT_OPTIONS.length - 1}
                onClick={() =>
                  updateChartCount(CHART_COUNT_OPTIONS[Math.min(CHART_COUNT_OPTIONS.length - 1, countIndex + 1)])
                }
                className="p-1 rounded text-muted hover:text-white hover:bg-panel disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer transition"
                title={t('screener.charts.increaseCharts')}
              >
                <Plus size={11} />
              </button>
            </div>

            <div className="flex items-center gap-1">
              {GRID_TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setGridTimeframe(tf)}
                  className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold cursor-pointer border transition ${
                    gridTimeframe === tf
                      ? 'bg-accent/15 text-accent border-accent/40'
                      : 'bg-primary text-muted hover:text-white border-divider'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>

            <span className="text-[11px] text-muted hidden md:inline">
              <span className="text-[#38BDF8] font-medium">{t('screener.charts.dragHighlight')}</span>{' '}
              {t('screener.charts.dragHint')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="p-1 rounded bg-primary border border-divider text-main hover:bg-surface disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="text-muted">
              {t('screener.charts.page')} <strong className="text-white">{safePage + 1}</strong> / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="p-1 rounded bg-primary border border-divider text-main hover:bg-surface disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-1.5">
          <div className={`grid ${cfg.cols} gap-1.5`}>
            {visible.map((ticker, localIdx) => {
              const key = `${ticker.exchange}:${ticker.marketType}:${ticker.symbol}`;
              const tileIndex = safePage * chartCount + localIdx;
              return (
                <ScreenerChartTile
                  key={key}
                  tileKey={key}
                  tileIndex={tileIndex}
                  ticker={ticker}
                  timeframe={gridTimeframe}
                  changeTf={changeTf}
                  volTf={volTf}
                  chartHeight={cfg.chartHeight}
                  isWatchlisted={watchlistedKeys.has(key)}
                  wallData={wallsBySymbol.get(key)}
                  onSelectSymbol={onSelectSymbol}
                  onToggleWatchlist={onToggleWatchlist}
                  onBlacklistSymbol={onBlacklistSymbol}
                  onOpenWhales={setWhaleSymbol}
                  onHoverCoinEnter={onHoverCoinEnter}
                  onHoverCoinLeave={onHoverCoinLeave}
                />
              );
            })}
          </div>
        </div>

        <WhaleTracerModal symbol={whaleSymbol} onClose={() => setWhaleSymbol(null)} />
      </div>
    );
  },
);

ScreenerChartsGrid.displayName = 'ScreenerChartsGrid';
