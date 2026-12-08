'use client';

import React from 'react';
import { X } from 'lucide-react';
import type { ExchangeId, MarketType, ScreenerFilters } from '@/types/index';
import { ALL_EXCHANGES, EXCHANGE_LABELS } from '@/lib/constants';
import { FormField } from '@/components/ui/FormField';
import { useI18n } from '@/i18n';

interface FilterVenuePickerProps {
  draft: ScreenerFilters;
  updateFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
}

export const FilterVenuePicker: React.FC<FilterVenuePickerProps> = ({
  draft,
  updateFilters,
}) => {
  const { t } = useI18n();
  const excludedExchanges = draft.excludedExchanges ?? [];
  const requiredVenues = draft.requiredVenues ?? [];

  const toggleRequiredVenue = (ex: ExchangeId, marketType: MarketType) => {
    updateFilters((prev) => {
      const cur = prev.requiredVenues ?? [];
      const curExcl = prev.excludedExchanges ?? [];
      const exists = cur.some((v) => v.exchange === ex && v.marketType === marketType);
      const next = exists
        ? cur.filter((v) => !(v.exchange === ex && v.marketType === marketType))
        : [...cur, { exchange: ex, marketType }];
      return {
        ...prev,
        requiredVenues: next,
        exchanges: [],
        excludedExchanges: exists ? curExcl : curExcl.filter((x) => x !== ex),
        marketType: next.length > 0 ? 'ALL' : prev.marketType,
      };
    });
  };

  const toggleExcludeExchange = (ex: ExchangeId) => {
    updateFilters((prev) => {
      const curExcl = prev.excludedExchanges ?? [];
      const curIncl = prev.exchanges ?? [];
      const curVenues = prev.requiredVenues ?? [];
      const nextExcl = curExcl.includes(ex) ? curExcl.filter((x) => x !== ex) : [...curExcl, ex];
      return {
        ...prev,
        excludedExchanges: nextExcl,
        exchanges: curIncl.filter((x) => x !== ex),
        requiredVenues: curVenues.filter((v) => v.exchange !== ex),
      };
    });
  };

  const hint =
    requiredVenues.length === 0
      ? t('screener.drawer.exchangesHintEmpty')
      : requiredVenues.length === 1
        ? t('screener.drawer.exchangesHintSingle', {
            venue: `${EXCHANGE_LABELS[requiredVenues[0].exchange]} ${
              requiredVenues[0].marketType === 'FUTURES'
                ? t('screener.market.futures')
                : t('screener.market.spot')
            }`,
          })
        : (draft.venueMatchMode ?? 'ALL') === 'ALL'
          ? t('screener.drawer.exchangesHintAll', { count: requiredVenues.length })
          : t('screener.drawer.exchangesHintAny', { count: requiredVenues.length });

  return (
    <FormField label={t('screener.drawer.exchangesLabel')} hint={hint}>
      {requiredVenues.length > 0 && (
        <div className="mb-2.5 p-2 rounded-lg bg-primary/90 border border-[#24C4E8]/30 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {requiredVenues.map((v, idx) => (
              <React.Fragment key={`${v.exchange}:${v.marketType}`}>
                {idx > 0 && (draft.venueMatchMode ?? 'ALL') === 'ALL' && (
                  <span className="text-[10px] font-mono font-bold text-[#24C4E8]">+</span>
                )}
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${
                    v.marketType === 'FUTURES'
                      ? 'bg-purple-500/20 border-purple-400/50 text-purple-200'
                      : 'bg-[#24C4E8]/15 border-[#24C4E8]/45 text-[#BCEFFF]'
                  }`}
                >
                  {EXCHANGE_LABELS[v.exchange]}{' '}
                  {v.marketType === 'FUTURES' ? t('screener.market.futures') : t('screener.market.spot')}
                  <button
                    type="button"
                    onClick={() => toggleRequiredVenue(v.exchange, v.marketType)}
                    className="hover:text-white cursor-pointer"
                    aria-label={t('screener.drawer.removeVenueAria', {
                      exchange: v.exchange,
                      market: v.marketType,
                    })}
                  >
                    <X size={10} />
                  </button>
                </span>
              </React.Fragment>
            ))}
            <button
              type="button"
              onClick={() => updateFilters((prev) => ({ ...prev, requiredVenues: [] }))}
              className="text-[10px] text-muted hover:text-white underline cursor-pointer ml-auto"
            >
              {t('screener.drawer.clear')}
            </button>
          </div>

          {requiredVenues.length >= 2 && (
            <div className="grid grid-cols-2 gap-1 pt-1 border-t border-divider/60">
              <button
                type="button"
                onClick={() => updateFilters((prev) => ({ ...prev, venueMatchMode: 'ALL' }))}
                className={`h-7 rounded-md text-[10px] font-semibold transition cursor-pointer border ${
                  (draft.venueMatchMode ?? 'ALL') === 'ALL'
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface/60 text-muted hover:text-white border-divider'
                }`}
              >
                {t('screener.drawer.mustExistAll')}
              </button>
              <button
                type="button"
                onClick={() => updateFilters((prev) => ({ ...prev, venueMatchMode: 'ANY' }))}
                className={`h-7 rounded-md text-[10px] font-semibold transition cursor-pointer border ${
                  (draft.venueMatchMode ?? 'ALL') === 'ANY'
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface/60 text-muted hover:text-white border-divider'
                }`}
              >
                {t('screener.drawer.showAnySelected')}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        {ALL_EXCHANGES.map((ex) => {
          const spotOn = requiredVenues.some((v) => v.exchange === ex && v.marketType === 'SPOT');
          const futOn = requiredVenues.some((v) => v.exchange === ex && v.marketType === 'FUTURES');
          const isExcluded = excludedExchanges.includes(ex);
          const isStock = ex === 'STOCK_EXCHANGE';
          return (
            <div
              key={ex}
              className={`flex items-center justify-between gap-2 px-2.5 h-9 rounded-lg border text-xs transition ${
                isExcluded
                  ? 'bg-ask/12 border-ask/55 text-ask'
                  : spotOn || futOn
                    ? 'bg-[#0D2136]/85 border-[#24C4E8]/45 text-white'
                    : 'bg-primary border-divider text-main'
              }`}
            >
              <span className="font-semibold truncate">{EXCHANGE_LABELS[ex]}</span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleRequiredVenue(ex, 'SPOT')}
                  className={`px-2 py-1 rounded text-[10px] font-mono font-bold transition cursor-pointer border ${
                    spotOn
                      ? 'bg-[#24C4E8] text-[#03050A] border-[#24C4E8] shadow-sm'
                      : 'bg-surface/70 text-muted hover:text-white border-divider'
                  }`}
                  title={t('screener.drawer.selectVenue', {
                    exchange: EXCHANGE_LABELS[ex],
                    market: t('screener.market.spot'),
                  })}
                >
                  {t('screener.market.spot')}
                </button>
                {!isStock && (
                  <button
                    type="button"
                    onClick={() => toggleRequiredVenue(ex, 'FUTURES')}
                    className={`px-2 py-1 rounded text-[10px] font-mono font-bold transition cursor-pointer border ${
                      futOn
                        ? 'bg-purple-500 text-white border-purple-400 shadow-sm'
                        : 'bg-surface/70 text-muted hover:text-white border-divider'
                    }`}
                    title={t('screener.drawer.selectVenue', {
                      exchange: EXCHANGE_LABELS[ex],
                      market: t('screener.market.futures'),
                    })}
                  >
                    {t('screener.market.futures')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => toggleExcludeExchange(ex)}
                  className={`w-7 h-[26px] rounded flex items-center justify-center border transition cursor-pointer ${
                    isExcluded
                      ? 'bg-ask text-white border-ask'
                      : 'bg-surface/40 border-divider text-muted hover:bg-ask/20 hover:text-ask hover:border-ask/50'
                  }`}
                  title={t('screener.drawer.excludeExchange', { exchange: EXCHANGE_LABELS[ex] })}
                  aria-label={t('screener.drawer.excludeExchangeAria', { exchange: EXCHANGE_LABELS[ex] })}
                >
                  <X size={12} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </FormField>
  );
};
