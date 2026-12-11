'use client';

import React from 'react';
import type { ScreenerFilters } from '@/types/index';
import { QUOTE_ASSETS } from '@/lib/constants';
import { FormField } from '@/components/ui/FormField';
import { useI18n } from '@/i18n';
import { FilterSection } from './FilterSection';
import { FilterVenuePicker } from './FilterVenuePicker';

interface FilterMarketSectionProps {
  draft: ScreenerFilters;
  updateFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
}

export const FilterMarketSection = React.memo<FilterMarketSectionProps>(({
  draft,
  updateFilters,
}) => {
  const { t } = useI18n();
  const selectedExchanges = draft.exchanges ?? [];
  const excludedExchanges = draft.excludedExchanges ?? [];
  const excludedVenues = draft.excludedVenues ?? [];
  const requiredVenues = draft.requiredVenues ?? [];
  const selectedQuotes = draft.quoteAssets ?? [];

  const toggleQuoteAsset = (quote: string) => {
    updateFilters((prev) => {
      const cur = prev.quoteAssets ?? [];
      return {
        ...prev,
        quoteAssets: cur.includes(quote) ? cur.filter((q) => q !== quote) : [...cur, quote],
      };
    });
  };

  return (
    <FilterSection
      title={t('screener.drawer.section.marketExchanges')}
      defaultOpen
      activeCount={
        (draft.marketType !== 'ALL' ? 1 : 0) +
        (selectedExchanges.length > 0 ? 1 : 0) +
        (excludedExchanges.length > 0 || excludedVenues.length > 0 ? 1 : 0) +
        (requiredVenues.length > 0 ? 1 : 0) +
        (selectedQuotes.length > 0 ? 1 : 0)
      }
    >
      <FormField label={t('screener.drawer.marketTypeLabel')}>
        <div className="grid grid-cols-3 gap-2">
          {(['ALL', 'SPOT', 'FUTURES'] as const).map((mt) => (
            <button
              key={mt}
              type="button"
              onClick={() =>
                updateFilters((prev) => ({
                  ...prev,
                  marketType: mt,
                  requiredVenues:
                    mt === 'ALL'
                      ? prev.requiredVenues
                      : (prev.requiredVenues ?? []).filter((v) => v.marketType === mt),
                }))
              }
              className={`h-9 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                draft.marketType === mt
                  ? 'bg-accent text-white border-accent shadow-sm'
                  : 'bg-primary text-muted hover:text-white hover:border-accent/40 border-divider'
              }`}
            >
              {mt === 'ALL'
                ? t('screener.market.all')
                : mt === 'SPOT'
                  ? t('screener.market.spot')
                  : t('screener.market.futures')}
            </button>
          ))}
        </div>
      </FormField>

      <FilterVenuePicker draft={draft} updateFilters={updateFilters} />

      <FormField
        label={t('screener.drawer.quoteCurrencyLabel')}
        hint={
          selectedQuotes.length === 0
            ? t('screener.drawer.quoteCurrencyHintAll')
            : t('screener.drawer.quoteCurrencyHintFiltered', { quotes: selectedQuotes.join(', ') })
        }
      >
        <div className="flex flex-wrap gap-2">
          {QUOTE_ASSETS.map((quote) => {
            const active = selectedQuotes.includes(quote);
            return (
              <button
                key={quote}
                type="button"
                onClick={() => toggleQuoteAsset(quote)}
                className={`h-9 px-3.5 rounded-lg text-xs font-mono font-semibold transition cursor-pointer border ${
                  active
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'bg-primary text-muted hover:text-white hover:border-accent/40 border-divider'
                }`}
              >
                {quote}
              </button>
            );
          })}
        </div>
      </FormField>
    </FilterSection>
  );
});
FilterMarketSection.displayName = 'FilterMarketSection';
