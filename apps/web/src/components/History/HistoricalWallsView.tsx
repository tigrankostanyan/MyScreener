import React, { useState, useEffect } from 'react';
import { History, Filter } from 'lucide-react';
import type { DailyWallAggregate, HistoricalWallRecord } from '@/types/index';
import { fetchDailyAggregates, fetchWallHistory } from '@/lib/api';
import { formatUsd, formatUsdCompact, formatPercent } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { useI18n } from '@/i18n';

export const HistoricalWallsView: React.FC = () => {
  const { t, locale } = useI18n();
  const [history, setHistory] = useState<HistoricalWallRecord[]>([]);
  const [aggregates, setAggregates] = useState<DailyWallAggregate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSymbol, setFilterSymbol] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [hist, aggs] = await Promise.all([
          fetchWallHistory(filterSymbol || undefined),
          fetchDailyAggregates(30)
        ]);
        setHistory(hist);
        setAggregates(aggs);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filterSymbol]);

  const totalHistoricalWalls = aggregates.reduce((sum, a) => sum + a.wallCount, 0);
  const totalHistoricalVolume = aggregates.reduce((sum, a) => sum + a.wallCount * a.avgVolumeUsd, 0);
  const totalFilled = aggregates.reduce((sum, a) => sum + a.filledCount, 0);
  const totalRemoved = aggregates.reduce((sum, a) => sum + a.removedCount, 0);
  const fillRate = totalHistoricalWalls > 0 ? (totalFilled / totalHistoricalWalls) * 100 : 0;
  const spoofRate = totalHistoricalWalls > 0 ? (totalRemoved / totalHistoricalWalls) * 100 : 0;

  const outcomeFor = (item: HistoricalWallRecord): 'FILLED' | 'SPOOFED' | 'CONFIRMED' => {
    if (item.state === 'FILLED') return 'FILLED';
    if (item.state === 'REMOVED') return 'SPOOFED';
    return 'CONFIRMED';
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary select-none text-xs">
      <div className="flex-none">
        <PageHeader
          icon={<History size={18} />}
          title={t('history.title')}
          subtitle={t('history.subtitle')}
          actions={
            <input
              type="text"
              placeholder={t('history.filterPlaceholder')}
              value={filterSymbol}
              onChange={(e) => setFilterSymbol(e.target.value)}
              className="bg-primary border border-divider rounded-md px-3 py-1.5 text-white uppercase font-mono focus:border-accent focus:outline-none w-56"
            />
          }
        />
      </div>

      <div className="p-4 bg-card border-b border-divider grid grid-cols-2 sm:grid-cols-4 gap-3 flex-none">
        <StatCard label={t('history.kpi.wallsRecorded')} value={totalHistoricalWalls.toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US')} />
        <StatCard label={t('history.kpi.trackedLiquidity')} value={formatUsdCompact(totalHistoricalVolume, 1)} accent="text-accent" />
        <StatCard label={t('history.kpi.fillRate')} value={formatPercent(fillRate, 1)} accent="text-bid" />
        <StatCard label={t('history.kpi.spoofRate')} value={formatPercent(spoofRate, 1)} accent="text-ask" />
      </div>

      <div className="flex-1 overflow-auto min-h-0">
        <table className="w-full text-left border-collapse text-xs select-none">
          <thead className="sticky top-0 z-10 bg-card border-b border-divider text-[11px] font-bold text-muted uppercase tracking-wider">
            <tr>
              <th className="py-2.5 px-4">{t('history.col.instrument')}</th>
              <th className="py-2.5 px-4">{t('history.col.side')}</th>
              <th className="py-2.5 px-4 text-right">{t('history.col.price')}</th>
              <th className="py-2.5 px-4 text-right">{t('history.col.initialVol')}</th>
              <th className="py-2.5 px-4 text-right">{t('history.col.peakVol')}</th>
              <th className="py-2.5 px-4 text-center">{t('history.col.duration')}</th>
              <th className="py-2.5 px-4 text-center">{t('history.col.outcome')}</th>
              <th className="py-2.5 px-4 text-right">{t('history.col.fillRatio')}</th>
              <th className="py-2.5 px-4 text-right">{t('history.col.endedAt')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider font-mono text-[11px]">
            {history.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16 text-center text-muted font-sans text-xs">
                  {t('history.empty')}
                </td>
              </tr>
            ) : (
              history.map(item => {
                const outcome = outcomeFor(item);
                const outcomeLabel =
                  outcome === 'FILLED'
                    ? t('history.outcome.filled')
                    : outcome === 'SPOOFED'
                      ? t('history.outcome.spoofed')
                      : t('history.outcome.confirmed');
                return (
                <tr key={item.id} className="hover:bg-surface transition">
                  <td className="py-3 px-4 font-sans">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white">{item.symbol}</span>
                      <Badge tone="neutral">{item.exchange}</Badge>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <Badge tone={item.side === 'BID' ? 'green' : 'red'}>
                      {item.side === 'BID' ? t('walls.side.bid') : t('walls.side.ask')}
                    </Badge>
                  </td>

                  <td className="py-3 px-4 text-right font-bold text-main">
                    {formatUsd(item.price)}
                  </td>

                  <td className="py-3 px-4 text-right text-muted">
                    {formatUsdCompact(item.initialVolumeUsd, 0)}
                  </td>

                  <td className="py-3 px-4 text-right text-accent font-bold">
                    {formatUsdCompact(item.peakVolumeUsd, 0)}
                  </td>

                  <td className="py-3 px-4 text-center text-muted">
                    {item.durationSeconds}{t('chart.unit.s')}
                  </td>

                  <td className="py-3 px-4 text-center">
                    <Badge
                      tone={outcome === 'FILLED' ? 'green' : outcome === 'SPOOFED' ? 'red' : 'neutral'}
                      bordered={outcome !== 'CONFIRMED'}
                    >
                      {outcomeLabel}
                    </Badge>
                  </td>

                  <td className="py-3 px-4 text-right font-bold text-accent">
                    {item.fillPercentage ? formatPercent(item.fillPercentage, 1) : '--'}
                  </td>

                  <td className="py-3 px-4 text-right text-muted">
                    {new Date(item.createdAt).toLocaleTimeString(locale === 'ru' ? 'ru-RU' : 'en-US')}
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
