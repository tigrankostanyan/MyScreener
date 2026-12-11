'use client';

import React from 'react';
import type { ScreenerFilters } from '@/types/index';
import { TIMEFRAMES, SCREENER_CHANGE_TIMEFRAMES } from '@/lib/constants';
import { FormField } from '@/components/ui/FormField';
import { useI18n } from '@/i18n';
import { FilterRangeField } from './FilterRangeField';
import { FilterNumberField } from './FilterNumberField';
import { FILTER_INPUT_CLS, FilterSection } from './FilterSection';

interface FilterPriceTechSectionsProps {
  draft: ScreenerFilters;
  updateFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
}

export const FilterPriceTechSections = React.memo<FilterPriceTechSectionsProps>(({
  draft,
  updateFilters,
}) => {
  const { t } = useI18n();
  const maTf = draft.maTimeframe ?? '1h';
  const volaTf = draft.volatilityTimeframe ?? '1d';
  const spikeTf = draft.volumeSpikeTimeframe ?? '5m';

  return (
    <>
      <FilterSection
        title={t('screener.drawer.section.priceVolume')}
        defaultOpen
        activeCount={
          (draft.changeMin !== undefined || draft.changeMax !== undefined ? 1 : 0) +
          (draft.volume24hMinUsd !== undefined || draft.volume24hMaxUsd !== undefined ? 1 : 0) +
          (draft.volumeMinUsd !== undefined || draft.volumeMaxUsd !== undefined ? 1 : 0) +
          (draft.priceMin !== undefined || draft.priceMax !== undefined ? 1 : 0) +
          (draft.spreadMin !== undefined || draft.spreadMax !== undefined ? 1 : 0) +
          (draft.fundingRateMin !== undefined || draft.fundingRateMax !== undefined ? 1 : 0) +
          (draft.oiChangeMin !== undefined || draft.oiChangeMax !== undefined ? 1 : 0) +
          (draft.volumeSpikeMinPercent !== undefined ? 1 : 0)
        }
      >
        <div className="space-y-2">
          <FilterRangeField
            label={t('screener.drawer.movementLabel')}
            minKey="changeMin"
            maxKey="changeMax"
            placeholderMin={t('screener.drawer.notSet')}
            placeholderMax={t('screener.drawer.notSet')}
            timeframeKey="changeTimeframe"
            defaultTimeframe="5m"
            timeframes={SCREENER_CHANGE_TIMEFRAMES}
            filters={draft}
            setFilters={updateFilters}
          />
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'ANY', label: t('screener.drawer.dirBoth') },
                { id: 'UP', label: t('screener.drawer.dirUp') },
                { id: 'DOWN', label: t('screener.drawer.dirDown') },
              ] as const
            ).map((opt) => {
              const active = (draft.changeDirection ?? 'ANY') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateFilters((prev) => ({ ...prev, changeDirection: opt.id }))}
                  className={`h-7 rounded-md text-[11px] font-semibold transition cursor-pointer border ${
                    active
                      ? opt.id === 'UP'
                        ? 'bg-bid/20 text-bid border-bid/50'
                        : opt.id === 'DOWN'
                          ? 'bg-ask/20 text-ask border-ask/50'
                          : 'bg-accent text-white border-accent'
                      : 'bg-primary text-muted hover:text-white border-divider'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <FilterRangeField
          label="24h Liquidity Floor (USD)"
          minKey="volume24hMinUsd"
          maxKey="volume24hMaxUsd"
          placeholderMin="20000000"
          placeholderMax={t('screener.drawer.notSet')}
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterRangeField
          label={t('screener.drawer.volumeLabel')}
          minKey="volumeMinUsd"
          maxKey="volumeMaxUsd"
          placeholderMin={t('screener.drawer.notSet')}
          placeholderMax={t('screener.drawer.notSet')}
          timeframeKey="volumeTimeframe"
          defaultTimeframe="5m"
          timeframes={SCREENER_CHANGE_TIMEFRAMES}
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterRangeField
          label={t('screener.drawer.priceLabel')}
          minKey="priceMin"
          maxKey="priceMax"
          placeholderMin={t('screener.drawer.priceMinPh')}
          placeholderMax={t('screener.drawer.priceMaxPh')}
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterRangeField
          label={t('screener.drawer.spreadLabel')}
          minKey="spreadMin"
          maxKey="spreadMax"
          placeholderMin={t('screener.drawer.spreadMinPh')}
          placeholderMax={t('screener.drawer.spreadMaxPh')}
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterRangeField
          label="Funding Rate (%)"
          minKey="fundingRateMin"
          maxKey="fundingRateMax"
          placeholderMin="-0.05"
          placeholderMax="+0.05"
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterRangeField
          label="Open Interest Change (%)"
          minKey="oiChangeMin"
          maxKey="oiChangeMax"
          timeframeKey="oiChangeTimeframe"
          defaultTimeframe="5m"
          timeframes={SCREENER_CHANGE_TIMEFRAMES}
          placeholderMin="-5"
          placeholderMax="+5"
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterNumberField
          label={t('screener.drawer.volumeSpikeLabel', { tf: spikeTf })}
          fieldKey="volumeSpikeMinPercent"
          timeframeKey="volumeSpikeTimeframe"
          defaultTimeframe="5m"
          placeholder={t('screener.drawer.volumeSpikePh')}
          filters={draft}
          setFilters={updateFilters}
        />
      </FilterSection>

      <FilterSection
        title={t('screener.drawer.section.technicals')}
        activeCount={
          (draft.natrMin !== undefined || draft.natrMax !== undefined ? 1 : 0) +
          (draft.btcCorrelationMin !== undefined || draft.btcCorrelationMax !== undefined ? 1 : 0) +
          (draft.maDistanceMin !== undefined || draft.maDistanceMax !== undefined ? 1 : 0) +
          (draft.athDistanceMin !== undefined || draft.athDistanceMax !== undefined ? 1 : 0) +
          (draft.atlDistanceMin !== undefined || draft.atlDistanceMax !== undefined ? 1 : 0) +
          (draft.volatilityMin !== undefined || draft.volatilityMax !== undefined ? 1 : 0)
        }
      >
        <FilterRangeField
          label="NATR (5m Volatility %)"
          minKey="natrMin"
          maxKey="natrMax"
          placeholderMin="0.5"
          placeholderMax="5.0"
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterRangeField
          label="BTC Correlation (-1 to +1)"
          minKey="btcCorrelationMin"
          maxKey="btcCorrelationMax"
          placeholderMin="-1.0"
          placeholderMax="0.4"
          filters={draft}
          setFilters={updateFilters}
        />

        <FormField label={t('screener.drawer.maDistanceLabel', { tf: maTf })}>
          <div className="grid grid-cols-7 gap-1.5 mb-2.5">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => updateFilters((prev) => ({ ...prev, maTimeframe: tf }))}
                className={`h-9 text-center font-mono font-semibold rounded-lg text-xs transition cursor-pointer border ${
                  maTf === tf
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'bg-primary text-muted hover:text-white border-divider'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 mb-2.5">
            {(['MA20', 'MA50', 'MA200'] as const).map((ma) => (
              <button
                key={ma}
                type="button"
                onClick={() => updateFilters((prev) => ({ ...prev, maDistanceType: ma }))}
                className={`h-9 rounded-lg font-mono font-semibold text-xs transition cursor-pointer border ${
                  draft.maDistanceType === ma
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'bg-primary text-muted hover:text-white border-divider'
                }`}
              >
                {ma}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              step="any"
              placeholder={t('screener.drawer.maMinPh')}
              value={draft.maDistanceMin ?? ''}
              onChange={(e) =>
                updateFilters((prev) => ({
                  ...prev,
                  maDistanceType: prev.maDistanceType ?? 'MA20',
                  maDistanceMin: e.target.value !== '' ? parseFloat(e.target.value) : undefined,
                }))
              }
              onWheel={(e) => e.currentTarget.blur()}
              className={FILTER_INPUT_CLS}
            />
            <input
              type="number"
              step="any"
              placeholder={t('screener.drawer.maMaxPh')}
              value={draft.maDistanceMax ?? ''}
              onChange={(e) =>
                updateFilters((prev) => ({
                  ...prev,
                  maDistanceType: prev.maDistanceType ?? 'MA20',
                  maDistanceMax: e.target.value !== '' ? parseFloat(e.target.value) : undefined,
                }))
              }
              onWheel={(e) => e.currentTarget.blur()}
              className={FILTER_INPUT_CLS}
            />
          </div>
        </FormField>

        <FilterRangeField
          label={t('screener.drawer.athLabel')}
          minKey="athDistanceMin"
          maxKey="athDistanceMax"
          placeholderMin={t('screener.drawer.athMinPh')}
          placeholderMax={t('screener.drawer.athMaxPh')}
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterRangeField
          label={t('screener.drawer.atlLabel')}
          minKey="atlDistanceMin"
          maxKey="atlDistanceMax"
          placeholderMin={t('screener.drawer.atlMinPh')}
          placeholderMax={t('screener.drawer.atlMaxPh')}
          filters={draft}
          setFilters={updateFilters}
        />

        <FilterRangeField
          label={t('screener.drawer.volatilityLabel', { tf: volaTf })}
          minKey="volatilityMin"
          maxKey="volatilityMax"
          timeframeKey="volatilityTimeframe"
          defaultTimeframe="1d"
          placeholderMin={t('screener.drawer.volatilityMinPh')}
          placeholderMax={t('screener.drawer.volatilityMaxPh')}
          filters={draft}
          setFilters={updateFilters}
        />
      </FilterSection>
    </>
  );
});
FilterPriceTechSections.displayName = 'FilterPriceTechSections';
