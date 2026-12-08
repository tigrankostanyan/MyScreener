'use client';

import React from 'react';
import type { ScreenerFilters, Timeframe } from '@/types/index';
import { TIMEFRAMES } from '@/lib/constants';
import { FormField } from '@/components/ui/FormField';
import type { NumericFilterKey, TimeframeFilterKey } from './FilterRangeField';

interface FilterNumberFieldProps {
  label: string;
  fieldKey: NumericFilterKey;
  placeholder?: string;
  timeframeKey?: TimeframeFilterKey;
  defaultTimeframe?: Timeframe;
  filters: ScreenerFilters;
  setFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
}

const inputCls =
  'h-9 bg-primary border border-divider rounded-lg px-3 text-main text-xs font-mono placeholder-muted/60 focus:border-accent focus:outline-none';

export const FilterNumberField: React.FC<FilterNumberFieldProps> = ({
  label,
  fieldKey,
  placeholder,
  timeframeKey,
  defaultTimeframe = '5m',
  filters,
  setFilters,
}) => {
  const value = filters[fieldKey] ?? '';
  const onChange = (raw: string) => {
    const parsed = raw !== '' ? parseFloat(raw) : undefined;
    setFilters((prev) => ({ ...prev, [fieldKey]: Number.isFinite(parsed) ? parsed : undefined }));
  };

  const activeTf = timeframeKey ? (filters[timeframeKey] ?? defaultTimeframe) : undefined;

  return (
    <FormField label={label}>
      {timeframeKey && (
        <div className="grid grid-cols-7 gap-1.5 mb-2.5">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, [timeframeKey]: tf }))}
              className={`h-9 text-center font-mono font-semibold rounded-lg text-xs transition cursor-pointer border ${
                activeTf === tf
                  ? 'bg-accent text-white border-accent shadow-sm'
                  : 'bg-primary text-muted hover:text-white hover:border-accent/40 border-divider'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      )}
      <input
        type="number"
        step="any"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onWheel={(e) => e.currentTarget.blur()}
        className={`w-full ${inputCls}`}
      />
    </FormField>
  );
};
