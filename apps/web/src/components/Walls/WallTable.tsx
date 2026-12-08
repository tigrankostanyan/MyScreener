import React, { useRef } from 'react';
import { Layers, Clock, ArrowRight, Ban } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { DetectedWall, ExchangeId, MarketType } from '@/types/index';
import { formatUsdCompact, formatUsdPrice, formatPercent } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

interface WallTableProps {
  walls: DetectedWall[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

export const WallTable: React.FC<WallTableProps> = ({
  walls,
  onSelectSymbol,
  onBlacklistSymbol,
}) => {
  const { t } = useI18n();
  const scrollParentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: walls.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 50,
    overscan: 8,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();
  const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
  const paddingBottom =
    virtualItems.length > 0
      ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end
      : 0;

  return (
    <div className="flex-1 overflow-auto min-h-0 bg-card" ref={scrollParentRef}>
      <table className="w-full text-left border-collapse text-xs select-none">
        <thead className="sticky top-0 z-10 bg-card border-b border-divider text-[11px] font-semibold text-muted uppercase tracking-wider">
          <tr>
            <th className="py-3 px-4">{t('walls.col.instrument')}</th>
            <th className="py-3 px-4">{t('walls.col.side')}</th>
            <th className="py-3 px-4 text-right">{t('walls.col.wallPrice')}</th>
            <th className="py-3 px-4 text-right">{t('walls.col.refPrice')}</th>
            <th className="py-3 px-4 text-right">{t('walls.col.distance')}</th>
            <th className="py-3 px-4 text-right">{t('walls.col.volume')}</th>
            <th className="py-3 px-4 text-center">{t('walls.col.state')}</th>
            <th className="py-3 px-4 text-center">{t('walls.col.duration')}</th>
            <th className="py-3 px-4 text-center">{t('walls.col.source')}</th>
            <th className="py-3 px-4 text-center w-12"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-divider/60 font-mono text-xs">
          {walls.length === 0 ? (
            <tr>
              <td colSpan={10} className="py-16 text-center text-muted font-sans text-xs">
                <Layers size={22} className="mx-auto mb-2 opacity-40 text-accent" />
                <div>{t('walls.empty')}</div>
              </td>
            </tr>
          ) : (
            <>
              {paddingTop > 0 && (
                <tr>
                  <td colSpan={10} style={{ height: `${paddingTop}px`, padding: 0, border: 0 }} />
                </tr>
              )}
              {virtualItems.map((virtualRow) => {
                const wall = walls[virtualRow.index];
                const isBid = wall.side === 'BID';
                return (
                  <tr
                    key={wall.id}
                    onClick={() => onSelectSymbol(wall.symbol, wall.exchange, wall.marketType)}
                    className="hover:bg-surface/80 transition-colors cursor-pointer group"
                  >
                    <td className="py-2.5 px-4 font-sans">
                      <div className="flex items-center gap-2">
                        {onBlacklistSymbol && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onBlacklistSymbol(wall.symbol);
                            }}
                            className="text-muted hover:text-ask cursor-pointer transition-colors"
                            title={t('derivatives.blacklist', { symbol: wall.symbol })}
                            aria-label={t('derivatives.blacklist', { symbol: wall.symbol })}
                          >
                            <Ban size={12} />
                          </button>
                        )}
                        <span className="font-semibold text-main group-hover:text-accent transition-colors text-xs">
                          {wall.symbol}
                        </span>
                        <Badge tone="neutral">{wall.exchange}</Badge>
                        <Badge tone={wall.marketType === 'FUTURES' ? 'purple' : 'sky'}>
                          {wall.marketType === 'FUTURES' ? t('focus.nav.marketPerp') : t('focus.nav.marketSpot')}
                        </Badge>
                      </div>
                    </td>

                    <td className="py-2.5 px-4">
                      <Badge tone={isBid ? 'green' : 'red'} bordered>
                        {isBid ? t('walls.side.bid') : t('walls.side.ask')}
                      </Badge>
                    </td>

                    <td className="py-2.5 px-4 text-right font-semibold text-main tabular-nums">
                      {formatUsdPrice(wall.price)}
                    </td>

                    <td className="py-2.5 px-4 text-right text-muted tabular-nums">
                      <div>{formatUsdPrice(wall.referencePrice)}</div>
                    </td>

                    <td className="py-2.5 px-4 text-right font-semibold text-accent tabular-nums">
                      {formatPercent(wall.distancePercent)}
                    </td>

                    <td className="py-2.5 px-4 text-right font-semibold text-main tabular-nums">
                      {formatUsdCompact(wall.volumeUsd, 2)}
                    </td>

                    <td className="py-2.5 px-4 text-center">
                      <Badge tone={wall.state === 'CONFIRMED' ? 'green' : 'yellow'} bordered>
                        {wall.state === 'CONFIRMED'
                          ? t('walls.state.confirmed')
                          : wall.state === 'FORMING'
                            ? t('walls.state.forming')
                            : wall.state === 'FILLED'
                              ? t('walls.state.filled')
                              : wall.state === 'REMOVED'
                                ? t('walls.state.removed')
                                : wall.state}
                      </Badge>
                    </td>

                    <td className="py-2.5 px-4 text-center text-muted tabular-nums">
                      <div className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        <span>{Math.max(0, wall.durationSeconds)}{t('chart.unit.s')}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-4 text-center">
                      {wall.isAggregated ? (
                        <Badge tone="cyan">{t('walls.source.aggregated')}</Badge>
                      ) : (
                        <span className="text-[10px] text-muted">{t('walls.source.single')}</span>
                      )}
                    </td>

                    <td className="py-2.5 px-4 text-center">
                      <ArrowRight size={13} className="inline text-muted group-hover:text-accent transition-colors" />
                    </td>
                  </tr>
                );
              })}
              {paddingBottom > 0 && (
                <tr>
                  <td colSpan={10} style={{ height: `${paddingBottom}px`, padding: 0, border: 0 }} />
                </tr>
              )}
            </>
          )}
        </tbody>
      </table>
    </div>
  );
};
