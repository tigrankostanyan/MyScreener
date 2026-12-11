'use client';

import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { MarketTicker, ScreenerFilters, ExchangeId, MarketType, Timeframe } from '@/types/index';
import type { WallSummary } from './ScreenerTable';
import { WhaleTracerModal } from './WhaleTracerModal';
import { ScreenerChartTile } from './ScreenerChartTile';
import { EmptyState } from '@/components/ui/EmptyState';
import { fetchCandles, getCachedCandles } from '@/lib/api-market';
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

const CHART_COUNT_OPTIONS = [2, 4, 6, 8, 9, 12, 16, 20, 24, 36, 48, 0] as const;
type ChartCount = (typeof CHART_COUNT_OPTIONS)[number];

function getGridConfig(count: ChartCount): { cols: string; chartHeight: number } {
  if (count === 2) return { cols: 'grid-cols-1 lg:grid-cols-2', chartHeight: 380 };
  if (count === 4) return { cols: 'grid-cols-1 lg:grid-cols-2', chartHeight: 310 };
  if (count === 6) return { cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3', chartHeight: 265 };
  if (count === 8) return { cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4', chartHeight: 245 };
  if (count === 9) return { cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3', chartHeight: 225 };
  if (count > 0 && count <= 12) return { cols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', chartHeight: 220 };
  return { cols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', chartHeight: 205 };
}

const GRID_TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];

function resolveGridTimeframe(tf?: Timeframe): Timeframe {
  if (!tf) return '5m';
  if (GRID_TIMEFRAMES.includes(tf)) return tf;
  if (tf === '5s' || tf === '15s' || tf === '30s') return '1m';
  if (tf === '30m') return '15m';
  return '5m';
}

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
    const filterGridTf = resolveGridTimeframe(filters.changeTimeframe || filters.timeframe);
    const [chartCount, setChartCount] = useState<ChartCount>(8);
    const [gridTimeframe, setGridTimeframe] = useState<Timeframe>(filterGridTf);
    const [whaleSymbol, setWhaleSymbol] = useState<string | null>(null);

    useEffect(() => {
      setGridTimeframe(filterGridTf);
    }, [filterGridTf]);

    const cfg = getGridConfig(chartCount);
    // Single-page live grid: always shows the top N matched coins in sort priority order,
    // automatically swapping in new leaders as coins move.
    const isShowAll = chartCount === 0;
    const limit = isShowAll ? 100 : chartCount;
    const visible = tickers.slice(0, limit);

    // Pre-warm the next 4 standby coins right outside the visible top-N so swaps are instant.
    const standbyKey = isShowAll
      ? ''
      : tickers
          .slice(limit, limit + 4)
          .map((tk) => `${tk.exchange}:${tk.marketType}:${tk.symbol}`)
          .join('|');

    useEffect(() => {
      if (!standbyKey) return;
      const standby = tickers.slice(limit, limit + 4);
      const timer = window.setTimeout(() => {
        for (const tk of standby) {
          if (!getCachedCandles(tk.symbol, tk.exchange, tk.marketType, gridTimeframe, 80)) {
            fetchCandles(tk.symbol, tk.exchange, tk.marketType, gridTimeframe, 80).catch(() => {});
          }
        }
      }, 1500);
      return () => window.clearTimeout(timer);
    }, [standbyKey, gridTimeframe, limit]);

    const updateChartCount = (next: ChartCount) => {
      setChartCount(next);
    };

    const countIndex = CHART_COUNT_OPTIONS.indexOf(chartCount);
    const changeTf = filters.changeTimeframe || filters.timeframe || '5m';
    const volTf = filters.volumeTimeframe || changeTf;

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
                    {count === 0 ? `All (${Math.min(tickers.length, 100)})` : t('screener.charts.countOption', { count })}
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

          <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
            <span>
              Top <strong className="text-white">{visible.length}</strong> / {tickers.length}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-1.5">
          {visible.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <EmptyState message={t('screener.empty')} />
            </div>
          ) : (
            <div className={`grid ${cfg.cols} gap-1.5`}>
              {visible.map((ticker, localIdx) => {
                const key = `${ticker.exchange}:${ticker.marketType}:${ticker.symbol}`;
                const tileIndex = localIdx;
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
          )}
        </div>

        <WhaleTracerModal symbol={whaleSymbol} onClose={() => setWhaleSymbol(null)} />
      </div>
    );
  },
);

ScreenerChartsGrid.displayName = 'ScreenerChartsGrid';
