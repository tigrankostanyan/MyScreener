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
  const excludedVenues = draft.excludedVenues ?? [];
  const requiredVenues = draft.requiredVenues ?? [];

  const toggleRequiredVenue = (ex: ExchangeId, marketType: MarketType) => {
    updateFilters((prev) => {
      const cur = prev.requiredVenues ?? [];
      const curExclEx = prev.excludedExchanges ?? [];
      const curExclVenues = prev.excludedVenues ?? [];
      const exists = cur.some((v) => v.exchange === ex && v.marketType === marketType);
      const next = exists
        ? cur.filter((v) => !(v.exchange === ex && v.marketType === marketType))
        : [...cur, { exchange: ex, marketType }];

      // If this exchange was fully excluded and user includes Spot (or Futures), keep the OTHER side excluded.
      let nextExclEx = curExclEx;
      let nextExclVenues = curExclVenues.filter((v) => !(v.exchange === ex && v.marketType === marketType));
      if (!exists && curExclEx.includes(ex)) {
        nextExclEx = curExclEx.filter((x) => x !== ex);
        if (ex !== 'STOCK_EXCHANGE') {
          const otherMarket: MarketType = marketType === 'SPOT' ? 'FUTURES' : 'SPOT';
          if (!nextExclVenues.some((v) => v.exchange === ex && v.marketType === otherMarket)) {
            nextExclVenues = [...nextExclVenues, { exchange: ex, marketType: otherMarket }];
          }
        }
      }

      return {
        ...prev,
        requiredVenues: next,
        exchanges: [],
        excludedExchanges: nextExclEx,
        excludedVenues: nextExclVenues,
        marketType: next.length > 0 ? 'ALL' : prev.marketType,
      };
    });
  };

  const toggleExcludedVenue = (ex: ExchangeId, marketType: MarketType) => {
    updateFilters((prev) => {
      const curExclEx = prev.excludedExchanges ?? [];
      const curExclVenues = prev.excludedVenues ?? [];
      const curReq = prev.requiredVenues ?? [];

      // If whole exchange is currently excluded, un-excluding one side keeps the other side excluded.
      if (curExclEx.includes(ex)) {
        const nextExclEx = curExclEx.filter((x) => x !== ex);
        const otherMarket: MarketType = marketType === 'SPOT' ? 'FUTURES' : 'SPOT';
        const nextExclVenues =
          ex === 'STOCK_EXCHANGE'
            ? curExclVenues.filter((v) => v.exchange !== ex)
            : [
                ...curExclVenues.filter((v) => v.exchange !== ex),
                { exchange: ex, marketType: otherMarket },
              ];
        return {
          ...prev,
          excludedExchanges: nextExclEx,
          excludedVenues: nextExclVenues,
        };
      }

      const isVenueExcluded = curExclVenues.some((v) => v.exchange === ex && v.marketType === marketType);
      const nextExclVenues = isVenueExcluded
        ? curExclVenues.filter((v) => !(v.exchange === ex && v.marketType === marketType))
        : [...curExclVenues, { exchange: ex, marketType }];

      return {
        ...prev,
        excludedVenues: nextExclVenues,
        requiredVenues: isVenueExcluded
          ? curReq
          : curReq.filter((v) => !(v.exchange === ex && v.marketType === marketType)),
      };
    });
  };

  const toggleExcludeExchange = (ex: ExchangeId) => {
    updateFilters((prev) => {
      const curExcl = prev.excludedExchanges ?? [];
      const curExclVenues = prev.excludedVenues ?? [];
      const curIncl = prev.exchanges ?? [];
      const curVenues = prev.requiredVenues ?? [];
      const isStock = ex === 'STOCK_EXCHANGE';
      const spotExcl = curExclVenues.some((v) => v.exchange === ex && v.marketType === 'SPOT');
      const futExcl = curExclVenues.some((v) => v.exchange === ex && v.marketType === 'FUTURES');
      const isFullyExcluded = curExcl.includes(ex) || (spotExcl && (isStock || futExcl));

      if (isFullyExcluded) {
        return {
          ...prev,
          excludedExchanges: curExcl.filter((x) => x !== ex),
          excludedVenues: curExclVenues.filter((v) => v.exchange !== ex),
        };
      }

      return {
        ...prev,
        excludedExchanges: [...curExcl, ex],
        excludedVenues: curExclVenues.filter((v) => v.exchange !== ex),
        exchanges: curIncl.filter((x) => x !== ex),
        requiredVenues: curVenues.filter((v) => v.exchange !== ex),
      };
    });
  };

  const hasAnySelection = requiredVenues.length > 0 || excludedVenues.length > 0 || excludedExchanges.length > 0;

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
      {hasAnySelection && (
        <div className="mb-2.5 p-2 rounded-lg bg-primary/90 border border-[#24C4E8]/30 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {requiredVenues.map((v, idx) => (
              <React.Fragment key={`req:${v.exchange}:${v.marketType}`}>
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

            {excludedVenues.map((v) => (
              <span
                key={`excl:${v.exchange}:${v.marketType}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border bg-ask/15 border-ask/50 text-ask"
              >
                <span>− {EXCHANGE_LABELS[v.exchange]} {v.marketType === 'FUTURES' ? t('screener.market.futures') : t('screener.market.spot')}</span>
                <button
                  type="button"
                  onClick={() => toggleExcludedVenue(v.exchange, v.marketType)}
                  className="hover:text-white cursor-pointer"
                  aria-label={t('screener.drawer.removeVenueAria', {
                    exchange: v.exchange,
                    market: v.marketType,
                  })}
                >
                  <X size={10} />
                </button>
              </span>
            ))}

            {excludedExchanges.map((ex) => (
              <span
                key={`excl-ex:${ex}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border bg-ask/15 border-ask/50 text-ask"
              >
                <span>− {EXCHANGE_LABELS[ex]}</span>
                <button
                  type="button"
                  onClick={() => toggleExcludeExchange(ex)}
                  className="hover:text-white cursor-pointer"
                  aria-label={t('screener.drawer.excludeExchangeAria', { exchange: EXCHANGE_LABELS[ex] })}
                >
                  <X size={10} />
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={() =>
                updateFilters((prev) => ({
                  ...prev,
                  requiredVenues: [],
                  excludedVenues: [],
                  excludedExchanges: [],
                }))
              }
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
          const isStock = ex === 'STOCK_EXCHANGE';
          const spotOn = requiredVenues.some((v) => v.exchange === ex && v.marketType === 'SPOT');
          const futOn = requiredVenues.some((v) => v.exchange === ex && v.marketType === 'FUTURES');
          const isExclAll = excludedExchanges.includes(ex);
          const spotExcl = isExclAll || excludedVenues.some((v) => v.exchange === ex && v.marketType === 'SPOT');
          const futExcl = !isStock && (isExclAll || excludedVenues.some((v) => v.exchange === ex && v.marketType === 'FUTURES'));
          const isFullyExcluded = isExclAll || (spotExcl && (isStock || futExcl));
          const hasAnyExcluded = spotExcl || futExcl;

          return (
            <div
              key={ex}
              className={`flex items-center justify-between gap-2 px-2.5 h-9 rounded-lg border text-xs transition ${
                isFullyExcluded
                  ? 'bg-ask/12 border-ask/55 text-ask'
                  : spotOn || futOn
                    ? 'bg-[#0D2136]/85 border-[#24C4E8]/45 text-white'
                    : hasAnyExcluded
                      ? 'bg-ask/6 border-ask/35 text-main'
                      : 'bg-primary border-divider text-main'
              }`}
            >
              <span className="font-semibold truncate">{EXCHANGE_LABELS[ex]}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center rounded overflow-hidden border border-divider">
                  <button
                    type="button"
                    onClick={() => toggleRequiredVenue(ex, 'SPOT')}
                    className={`px-2 py-1 text-[10px] font-mono font-bold transition cursor-pointer ${
                      spotOn
                        ? 'bg-[#24C4E8] text-[#03050A]'
                        : spotExcl
                          ? 'bg-ask/15 text-ask line-through hover:bg-ask/25'
                          : 'bg-surface/70 text-muted hover:text-white'
                    }`}
                    title={t('screener.drawer.selectVenue', {
                      exchange: EXCHANGE_LABELS[ex],
                      market: t('screener.market.spot'),
                    })}
                  >
                    {t('screener.market.spot')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleExcludedVenue(ex, 'SPOT')}
                    className={`px-1 py-1 border-l border-divider/70 flex items-center justify-center transition cursor-pointer ${
                      spotExcl
                        ? 'bg-ask text-white'
                        : 'bg-surface/40 text-muted hover:bg-ask/20 hover:text-ask'
                    }`}
                    title={`${t('screener.drawer.excludeExchange', { exchange: `${EXCHANGE_LABELS[ex]} ${t('screener.market.spot')}` })}`}
                    aria-label={`${t('screener.drawer.excludeExchangeAria', { exchange: `${EXCHANGE_LABELS[ex]} ${t('screener.market.spot')}` })}`}
                  >
                    <X size={10} strokeWidth={2.5} />
                  </button>
                </div>

                {!isStock && (
                  <div className="inline-flex items-center rounded overflow-hidden border border-divider">
                    <button
                      type="button"
                      onClick={() => toggleRequiredVenue(ex, 'FUTURES')}
                      className={`px-2 py-1 text-[10px] font-mono font-bold transition cursor-pointer ${
                        futOn
                          ? 'bg-purple-500 text-white'
                          : futExcl
                            ? 'bg-ask/15 text-ask line-through hover:bg-ask/25'
                            : 'bg-surface/70 text-muted hover:text-white'
                      }`}
                      title={t('screener.drawer.selectVenue', {
                        exchange: EXCHANGE_LABELS[ex],
                        market: t('screener.market.futures'),
                      })}
                    >
                      {t('screener.market.futures')}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExcludedVenue(ex, 'FUTURES')}
                      className={`px-1 py-1 border-l border-divider/70 flex items-center justify-center transition cursor-pointer ${
                        futExcl
                          ? 'bg-ask text-white'
                          : 'bg-surface/40 text-muted hover:bg-ask/20 hover:text-ask'
                      }`}
                      title={`${t('screener.drawer.excludeExchange', { exchange: `${EXCHANGE_LABELS[ex]} ${t('screener.market.futures')}` })}`}
                      aria-label={`${t('screener.drawer.excludeExchangeAria', { exchange: `${EXCHANGE_LABELS[ex]} ${t('screener.market.futures')}` })}`}
                    >
                      <X size={10} strokeWidth={2.5} />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => toggleExcludeExchange(ex)}
                  className={`w-6 h-[26px] rounded flex items-center justify-center border transition cursor-pointer ${
                    isFullyExcluded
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

      {(excludedVenues.length > 0 || excludedExchanges.length > 0) && (
        <label className="mt-2.5 flex items-start gap-2.5 p-2.5 rounded-lg bg-ask/[0.06] border border-ask/25 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={Boolean(draft.excludeBaseAcrossVenues)}
            onChange={(e) =>
              updateFilters((prev) => ({ ...prev, excludeBaseAcrossVenues: e.target.checked }))
            }
            className="mt-0.5 accent-ask cursor-pointer"
          />
          <span className="text-[11px] leading-snug text-slate-200">
            <strong className="text-white block">Not listed on excluded venues (Cross-exchange)</strong>
            <span className="text-slate-400">
              Hide a coin everywhere if it also trades on any excluded exchange/market above.
            </span>
          </span>
        </label>
      )}
    </FormField>
  );
};
