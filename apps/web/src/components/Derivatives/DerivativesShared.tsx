'use client';

import React, { useState } from 'react';
import {
  ArrowDown, ArrowUp, ArrowUpDown, Ban, Check, ChevronLeft, ChevronRight,
  Copy, LayoutGrid, Search, Star, Table2, X,
} from 'lucide-react';
import type { Timeframe } from '@/types/index';
import { useI18n } from '@/i18n';
import { CHART_COUNTS, type ChartCount, type DerivativesViewMode } from './derivativesUtils';

export * from './derivativesUtils';

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  variant = 'panel',
  mono = false,
  compact = false,
}: {
  options: ReadonlyArray<{ id: T; label: React.ReactNode }>;
  value: T;
  onChange: (value: T) => void;
  variant?: 'panel' | 'accent';
  mono?: boolean;
  compact?: boolean;
}) {
  const activeCls =
    variant === 'accent'
      ? 'bg-accent/20 text-accent font-semibold'
      : 'bg-panel text-white font-semibold';
  const sizeCls = compact ? 'px-2 py-0.5' : 'px-2.5 py-1';
  const fontCls = mono ? 'font-mono' : 'font-medium';

  return (
    <div className="flex items-center bg-primary rounded-lg border border-divider p-0.5">
      {options.map((opt) => (
        <button
          key={String(opt.id)}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`${sizeCls} text-xs ${fontCls} rounded-md transition-colors cursor-pointer ${
            value === opt.id ? activeCls : 'text-muted hover:text-main'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export const SearchFilterInput: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  widthClass?: string;
}> = ({ value, onChange, placeholder, widthClass = 'w-40' }) => (
  <div
    className={`relative flex items-center bg-primary border border-divider rounded-lg px-2.5 h-8 focus-within:border-accent ${widthClass}`}
  >
    <Search size={13} className="text-muted shrink-0 mr-1.5" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-transparent text-main placeholder-muted/70 focus:outline-none text-xs font-mono"
    />
    {value && (
      <button type="button" onClick={() => onChange('')} className="text-muted hover:text-white cursor-pointer">
        <X size={12} />
      </button>
    )}
  </div>
);

export const ViewModeToggle: React.FC<{
  viewMode: DerivativesViewMode;
  onChange: (mode: DerivativesViewMode) => void;
  chartsLabel: string;
  tableLabel: string;
}> = ({ viewMode, onChange, chartsLabel, tableLabel }) => (
  <div className="flex items-center bg-primary rounded-lg border border-divider p-0.5">
    <button
      type="button"
      onClick={() => onChange('charts')}
      className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
        viewMode === 'charts' ? 'bg-panel text-white font-semibold' : 'text-muted hover:text-main'
      }`}
    >
      <LayoutGrid size={12} />
      <span>{chartsLabel}</span>
    </button>
    <button
      type="button"
      onClick={() => onChange('table')}
      className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
        viewMode === 'table' ? 'bg-panel text-white font-semibold' : 'text-muted hover:text-main'
      }`}
    >
      <Table2 size={12} />
      <span>{tableLabel}</span>
    </button>
  </div>
);

export const ChartGridControls: React.FC<{
  chartCount: ChartCount;
  onChartCountChange: (count: ChartCount) => void;
  chartPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  countLabel: string;
  chartTf?: Timeframe;
  chartTfs?: readonly Timeframe[];
  onChartTfChange?: (tf: Timeframe) => void;
}> = ({
  chartCount,
  onChartCountChange,
  chartPage,
  totalItems,
  onPageChange,
  countLabel,
  chartTf,
  chartTfs,
  onChartTfChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / chartCount));
  const safePage = Math.min(chartPage, totalPages - 1);

  return (
    <div className="flex items-center gap-1.5 text-[11px] text-muted">
      {chartTf && chartTfs && onChartTfChange && (
        <SegmentedControl
          options={chartTfs.map((tf) => ({ id: tf, label: tf }))}
          value={chartTf}
          onChange={onChartTfChange}
          variant="accent"
          mono
          compact
        />
      )}
      <span>{countLabel}</span>
      <SegmentedControl
        options={CHART_COUNTS.map((cnt) => ({ id: cnt, label: cnt }))}
        value={chartCount}
        onChange={(cnt) => {
          onChartCountChange(cnt);
          onPageChange(0);
        }}
        variant="accent"
        mono
        compact
      />
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => onPageChange(Math.max(0, safePage - 1))}
            className="h-7 w-7 rounded-md bg-primary border border-divider flex items-center justify-center text-muted hover:text-white disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft size={13} />
          </button>
          <span className="font-mono text-[11px] text-main px-1">
            {safePage + 1}/{totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => onPageChange(Math.min(totalPages - 1, safePage + 1))}
            className="h-7 w-7 rounded-md bg-primary border border-divider flex items-center justify-center text-muted hover:text-white disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <ChevronRight size={13} />
          </button>
        </div>
      )}
    </div>
  );
};

export function SortableHeader<F extends string>({
  label,
  field,
  sortBy,
  sortOrder,
  onSort,
  className = 'py-2.5 px-2 text-right',
}: {
  label: React.ReactNode;
  field: F;
  sortBy: F;
  sortOrder: 'asc' | 'desc';
  onSort: (field: F) => void;
  className?: string;
}) {
  return (
    <th className={className}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
      >
        {label}{' '}
        {sortBy !== field ? (
          <ArrowUpDown size={11} className="text-muted/60" />
        ) : sortOrder === 'asc' ? (
          <ArrowUp size={11} className="text-accent" />
        ) : (
          <ArrowDown size={11} className="text-accent" />
        )}
      </button>
    </th>
  );
}

export const WatchlistStarButton: React.FC<{
  isWatchlisted: boolean;
  onClick: (e: React.MouseEvent) => void;
  size?: number;
  className?: string;
}> = ({ isWatchlisted, onClick, size = 13, className = '' }) => {
  const { t: i18n } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-muted hover:text-[#F0B90B] cursor-pointer ${className}`}
      title={isWatchlisted ? i18n('funding.removeFromWatchlist') : i18n('funding.addToWatchlist')}
    >
      <Star size={size} className={isWatchlisted ? 'fill-[#F0B90B] text-[#F0B90B]' : ''} />
    </button>
  );
};

export const CopySymbolButton: React.FC<{
  symbol: string;
  size?: number;
}> = ({ symbol, size = 11 }) => {
  const { t: i18n } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(symbol).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`p-0.5 rounded cursor-pointer shrink-0 transition ${
        copied ? 'text-bid' : 'text-muted hover:text-white hover:bg-white/[0.06]'
      }`}
      title={copied ? i18n('screener.charts.copied', { symbol }) : i18n('screener.charts.copy', { symbol })}
      aria-label={i18n('screener.charts.copy', { symbol })}
    >
      {copied ? <Check size={size} /> : <Copy size={size} />}
    </button>
  );
};

export const BlacklistButton: React.FC<{
  symbol: string;
  onBlacklist: (symbol: string) => void;
  size?: number;
  padded?: boolean;
}> = ({ symbol, onBlacklist, size = 11, padded = false }) => {
  const { t: i18n } = useI18n();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onBlacklist(symbol);
      }}
      className={
        padded
          ? 'p-0.5 rounded text-muted hover:text-ask hover:bg-ask/10 cursor-pointer transition'
          : 'text-muted hover:text-ask cursor-pointer'
      }
      title={i18n('derivatives.blacklist', { symbol })}
      aria-label={i18n('derivatives.blacklist', { symbol })}
    >
      <Ban size={size} />
    </button>
  );
};
