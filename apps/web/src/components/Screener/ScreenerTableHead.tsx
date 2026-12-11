'use client';

import React from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import type { MarketTicker, Timeframe } from '@/types/index';
import { formatTimeframeLabel } from '@/lib/constants';
import { useI18n } from '@/i18n';
import type { VisibleColumns } from './screenerTableUtils';

interface ScreenerTableHeadProps {
  visibleColumns: VisibleColumns;
  activeSortField: keyof MarketTicker;
  isSortAsc: boolean;
  changeTf: Timeframe;
  volumeTf: Timeframe;
  oiTf: Timeframe;
  compactMode?: boolean;
  onSort: (field: keyof MarketTicker) => void;
}

export const ScreenerTableHead: React.FC<ScreenerTableHeadProps> = ({
  visibleColumns,
  activeSortField,
  isSortAsc,
  changeTf,
  volumeTf,
  oiTf,
  compactMode = false,
  onSort,
}) => {
  const { t, locale } = useI18n();

  const renderSortIcon = (field: keyof MarketTicker) => {
    if (activeSortField !== field) return <ArrowUpDown size={12} className="opacity-40" />;
    return isSortAsc ? (
      <ArrowUp size={12} className="text-accent" />
    ) : (
      <ArrowDown size={12} className="text-accent" />
    );
  };

  const sortThCls = (field: keyof MarketTicker) =>
    activeSortField === field
      ? 'text-accent bg-white/[0.02]'
      : 'hover:text-slate-100 hover:bg-white/[0.03]';

  return (
    <thead className="sticky top-0 z-20 bg-[#0E131D]/95 backdrop-blur-sm border-b border-white/[0.06] text-xs font-medium text-slate-400">
      <tr>
        <th className="py-3 px-2 w-8 text-center text-slate-500">★</th>
        <th className={`${compactMode ? 'py-2' : 'py-3'} px-2.5 cursor-pointer transition-colors ${sortThCls('symbol')}`} onClick={() => onSort('symbol')}>
          <div className="flex items-center gap-1.5">
            <span>{t('screener.col.symbol')}</span>
            {renderSortIcon('symbol')}
          </div>
        </th>
        <th className={`${compactMode ? 'py-2' : 'py-3'} px-2 text-left hidden xl:table-cell`}>Venues</th>
        {(visibleColumns.price ?? true) && (
          <th className={`py-3 px-2.5 text-right cursor-pointer transition-colors ${sortThCls('lastPrice')}`} onClick={() => onSort('lastPrice')}>
            <div className="flex items-center justify-end gap-1.5">
              <span>{t('screener.col.price')}</span>
              {renderSortIcon('lastPrice')}
            </div>
          </th>
        )}
        {(visibleColumns.change ?? true) && (
          <th
            className={`py-3 px-2.5 text-right cursor-pointer transition-colors ${sortThCls('percentageChange')}`}
            onClick={() => onSort('percentageChange')}
          >
            <div className="flex items-center justify-end gap-1.5">
              <span>{`${t('screener.col.change')} (${formatTimeframeLabel(changeTf, locale)})`}</span>
              {renderSortIcon('percentageChange')}
            </div>
          </th>
        )}
        {(visibleColumns.chart ?? true) && (
          <th className="py-3 px-3 text-center hidden md:table-cell">{t('screener.col.chart')}</th>
        )}
        {(visibleColumns.volume ?? true) && (
          <th
            className={`py-3 px-2.5 text-right cursor-pointer transition-colors hidden sm:table-cell ${sortThCls('volumeUsd')}`}
            onClick={() => onSort('volumeUsd')}
          >
            <div className="flex items-center justify-end gap-1.5">
              <span>{`${t('screener.col.volume')} (${formatTimeframeLabel(volumeTf, locale)})`}</span>
              {renderSortIcon('volumeUsd')}
            </div>
          </th>
        )}
        {(visibleColumns.natr ?? true) && (
          <th
            className={`py-3 px-3 text-right cursor-pointer transition-colors hidden md:table-cell ${sortThCls('natr')}`}
            onClick={() => onSort('natr')}
            title="Normalized Average True Range (5m NATR %)"
          >
            <div className="flex items-center justify-end gap-1">
              <span>NATR</span>
              {renderSortIcon('natr')}
            </div>
          </th>
        )}
        {(visibleColumns.btcCorr ?? true) && (
          <th
            className={`py-3 px-3 text-right cursor-pointer transition-colors hidden xl:table-cell ${sortThCls('btcCorrelation')}`}
            onClick={() => onSort('btcCorrelation')}
            title="Rolling correlation vs BTCUSDT (-1 to +1)"
          >
            <div className="flex items-center justify-end gap-1">
              <span>BTC ρ</span>
              {renderSortIcon('btcCorrelation')}
            </div>
          </th>
        )}
        {(visibleColumns.spread ?? true) && (
          <th
            className={`py-3 px-2.5 text-right cursor-pointer transition-colors hidden lg:table-cell ${sortThCls('spreadPercent')}`}
            onClick={() => onSort('spreadPercent')}
          >
            <div className="flex items-center justify-end gap-1.5">
              <span>{t('screener.col.spread')}</span>
              {renderSortIcon('spreadPercent')}
            </div>
          </th>
        )}
        {(visibleColumns.funding ?? true) && (
          <th
            className={`py-3 px-2.5 text-right cursor-pointer transition-colors hidden lg:table-cell ${sortThCls('fundingRate')}`}
            onClick={() => onSort('fundingRate')}
          >
            <div className="flex items-center justify-end gap-1.5">
              <span>{t('screener.col.funding')}</span>
              {renderSortIcon('fundingRate')}
            </div>
          </th>
        )}
        {(visibleColumns.oi ?? true) && (
          <th
            className={`py-3 px-2.5 text-right cursor-pointer transition-colors hidden xl:table-cell ${sortThCls('openInterest')}`}
            onClick={() => onSort('openInterest')}
          >
            <div className="flex items-center justify-end gap-1.5">
              <span>{t('screener.col.oi', { tf: oiTf })}</span>
              {renderSortIcon('openInterest')}
            </div>
          </th>
        )}
        {(visibleColumns.walls ?? true) && (
          <th className="py-3 px-2.5 text-center">{t('screener.col.walls')}</th>
        )}
        {(visibleColumns.blacklist ?? true) && (
          <th className="py-3 px-2 text-center w-9"></th>
        )}
      </tr>
    </thead>
  );
};
