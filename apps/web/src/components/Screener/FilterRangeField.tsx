'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import type { ScreenerFilters, Timeframe } from '@/types/index';
import { TIMEFRAMES, formatTimeframeLabel } from '@/lib/constants';
import { FormField } from '@/components/ui/FormField';
import { useI18n } from '@/i18n';

export type NumericFilterKey =
  | 'priceMin'
  | 'priceMax'
  | 'changeMin'
  | 'changeMax'
  | 'volumeMinUsd'
  | 'volumeMaxUsd'
  | 'volume24hMinUsd'
  | 'volume24hMaxUsd'
  | 'spreadMin'
  | 'spreadMax'
  | 'fundingRateMin'
  | 'fundingRateMax'
  | 'oiChangeMin'
  | 'oiChangeMax'
  | 'maDistanceMin'
  | 'maDistanceMax'
  | 'athDistanceMin'
  | 'athDistanceMax'
  | 'atlDistanceMin'
  | 'atlDistanceMax'
  | 'volatilityMin'
  | 'volatilityMax'
  | 'natrMin'
  | 'natrMax'
  | 'btcCorrelationMin'
  | 'btcCorrelationMax'
  | 'volumeSpikeMinPercent';

export type TimeframeFilterKey =
  | 'changeTimeframe'
  | 'volumeTimeframe'
  | 'oiChangeTimeframe'
  | 'maTimeframe'
  | 'volatilityTimeframe'
  | 'volumeSpikeTimeframe';

interface FilterRangeFieldProps {
  label: string;
  minKey: NumericFilterKey;
  maxKey: NumericFilterKey;
  placeholderMin?: string;
  placeholderMax?: string;
  timeframeKey?: TimeframeFilterKey;
  defaultTimeframe?: Timeframe;
  timeframes?: Timeframe[];
  filters: ScreenerFilters;
  setFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
}

const inputCls =
  'h-9 bg-primary border border-divider rounded-lg px-3 text-main text-xs font-mono placeholder-muted/60 focus:border-accent focus:outline-none w-full min-w-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

export const FilterRangeField: React.FC<FilterRangeFieldProps> = ({
  label,
  minKey,
  maxKey,
  placeholderMin,
  placeholderMax,
  timeframeKey,
  defaultTimeframe = '1d',
  timeframes = TIMEFRAMES,
  filters,
  setFilters,
}) => {
  const { t, locale } = useI18n();
  const [isTfOpen, setIsTfOpen] = useState(false);
  const tfRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isTfOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (tfRef.current && !tfRef.current.contains(e.target as Node)) {
        setIsTfOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsTfOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isTfOpen]);

  const update = (key: NumericFilterKey, raw: string) => {
    const value = raw !== '' ? parseFloat(raw) : undefined;
    setFilters((prev) => ({ ...prev, [key]: Number.isFinite(value) ? value : undefined }));
  };

  const activeTf = timeframeKey ? (filters[timeframeKey] ?? defaultTimeframe) : undefined;

  const handleSelectTf = (tf: Timeframe) => {
    if (!timeframeKey) return;
    setFilters((prev) =>
      timeframeKey === 'changeTimeframe'
        ? { ...prev, changeTimeframe: tf, timeframe: tf }
        : { ...prev, [timeframeKey]: tf },
    );
    setIsTfOpen(false);
  };

  const notSetPh = t('screener.drawer.notSet');

  return (
    <FormField label={label}>
      <div className={`grid ${timeframeKey ? 'grid-cols-3' : 'grid-cols-2'} gap-2.5`}>
        {timeframeKey && activeTf && (
          <div ref={tfRef} className="relative flex flex-col gap-1.5 min-w-0">
            <span className="text-[11px] font-medium text-muted leading-none">
              {t('screener.drawer.timeframe')}
            </span>
            <button
              type="button"
              onClick={() => setIsTfOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={isTfOpen}
              className="h-9 w-full px-3 flex items-center justify-between gap-1.5 bg-primary border border-divider hover:border-accent/50 rounded-lg text-xs font-mono font-medium text-white transition cursor-pointer"
            >
              <span className="tabular-nums truncate">{formatTimeframeLabel(activeTf, locale)}</span>
              <ChevronDown
                size={14}
                className={`text-muted shrink-0 transition-transform ${isTfOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isTfOpen && (
              <div
                role="listbox"
                className="absolute left-0 top-full mt-1.5 z-50 min-w-[128px] w-full rounded-xl bg-[#111318] border border-white/10 shadow-2xl p-1 flex flex-col gap-0.5"
              >
                {timeframes.map((tf) => {
                  const isSelected = activeTf === tf;
                  return (
                    <button
                      key={tf}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectTf(tf)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-white/10 text-white font-semibold'
                          : 'text-main/90 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span>{formatTimeframeLabel(tf, locale)}</span>
                      {isSelected && <Check size={14} className="text-bid shrink-0" strokeWidth={2.5} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1.5 min-w-0">
          <span className="text-[11px] font-medium text-muted leading-none">
            {t('screener.drawer.min')}
          </span>
          <input
            type="number"
            step="any"
            placeholder={placeholderMin || notSetPh}
            value={filters[minKey] ?? ''}
            onChange={(e) => update(minKey, e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            className={inputCls}
          />
        </div>

        <div className="flex flex-col gap-1.5 min-w-0">
          <span className="text-[11px] font-medium text-muted leading-none">
            {t('screener.drawer.max')}
          </span>
          <input
            type="number"
            step="any"
            placeholder={placeholderMax || notSetPh}
            value={filters[maxKey] ?? ''}
            onChange={(e) => update(maxKey, e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            className={inputCls}
          />
        </div>
      </div>
    </FormField>
  );
};
