'use client';

import React from 'react';
import { X, Ban, Search } from 'lucide-react';
import type { ScreenerFilters } from '@/types/index';
import { FormField } from '@/components/ui/FormField';
import { useI18n } from '@/i18n';
import { FilterToggleRow } from './FilterToggleRow';
import { FILTER_INPUT_CLS, FilterSection } from './FilterSection';

interface FilterBlacklistDisplaySectionsProps {
  draft: ScreenerFilters;
  updateFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
  symbolOptions: string[];
  symQuery: string;
  setSymQuery: React.Dispatch<React.SetStateAction<string>>;
}

export const FilterBlacklistDisplaySections = React.memo<FilterBlacklistDisplaySectionsProps>(({
  draft,
  updateFilters,
  symbolOptions,
  symQuery,
  setSymQuery,
}) => {
  const { t } = useI18n();
  const excludedSymbols = draft.excludedSymbols ?? [];

  const toggleExcludedSymbol = (sym: string) => {
    const upper = sym.toUpperCase().trim();
    if (!upper) return;
    updateFilters((prev) => {
      const cur = prev.excludedSymbols ?? [];
      return {
        ...prev,
        excludedSymbols: cur.includes(upper) ? cur.filter((s) => s !== upper) : [...cur, upper],
      };
    });
  };

  const q = symQuery.trim().toUpperCase();
  const filteredSymbols = q ? symbolOptions.filter((s) => s.includes(q)) : symbolOptions;
  const visibleSymbols = filteredSymbols.slice(0, 100);

  return (
    <>
      <FilterSection
        title={t('screener.drawer.section.blacklist')}
        activeCount={
          excludedSymbols.length +
          (draft.onlyWithWalls ? 1 : 0) +
          (draft.onlyWatchlist ? 1 : 0)
        }
      >
        <div className="space-y-2.5">
          <FilterToggleRow
            label={t('screener.drawer.onlyWalls')}
            checked={draft.onlyWithWalls ?? false}
            onChange={(checked) => updateFilters((prev) => ({ ...prev, onlyWithWalls: checked }))}
          />
          <FilterToggleRow
            label={t('screener.drawer.onlyWatchlist')}
            checked={draft.onlyWatchlist ?? false}
            onChange={(checked) => updateFilters((prev) => ({ ...prev, onlyWatchlist: checked }))}
          />
          <FilterToggleRow
            label={t('screener.drawer.hideBlacklisted')}
            checked={draft.hideBlacklisted ?? true}
            onChange={(checked) => updateFilters((prev) => ({ ...prev, hideBlacklisted: checked }))}
          />
        </div>

        <FormField
          label={`${t('screener.drawer.coinBlacklist')}${excludedSymbols.length > 0 ? ` (${excludedSymbols.length})` : ''}`}
          hint={t('screener.drawer.coinBlacklistHint')}
        >
          {excludedSymbols.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2.5">
              {excludedSymbols.map((sym) => (
                <span
                  key={sym}
                  className="flex items-center space-x-1.5 pl-2.5 pr-1.5 h-8 rounded-lg bg-ask/15 border border-ask/40 text-ask font-mono font-semibold text-xs"
                >
                  <span>{sym}</span>
                  <button
                    type="button"
                    onClick={() => toggleExcludedSymbol(sym)}
                    className="p-1 rounded hover:bg-ask/30 text-current cursor-pointer"
                    aria-label={t('screener.drawer.unblockAria', { symbol: sym })}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder={t('screener.drawer.searchCoinPh')}
              value={symQuery}
              onChange={(e) => setSymQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && q) {
                  e.preventDefault();
                  toggleExcludedSymbol(q);
                  setSymQuery('');
                }
              }}
              className="w-full h-10 bg-primary border border-divider rounded-lg px-3.5 pl-9 text-main text-[13px] font-mono focus:border-accent focus:outline-none"
            />
          </div>

          <div className="mt-2 max-h-40 overflow-y-auto border border-divider rounded-lg bg-primary">
            {visibleSymbols.length === 0 ? (
              <div className="p-3.5 text-center text-muted text-xs">
                {q ? t('screener.drawer.pressEnterHide', { query: q }) : t('screener.drawer.loadingInstruments')}
              </div>
            ) : (
              visibleSymbols.map((sym) => {
                const isBlacklisted = excludedSymbols.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleExcludedSymbol(sym)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left transition cursor-pointer hover:bg-surface ${
                      isBlacklisted ? 'bg-ask/10 text-ask' : 'text-main'
                    }`}
                  >
                    <span className="font-mono text-xs font-semibold">{sym}</span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition ${
                        isBlacklisted ? 'bg-ask border-ask text-white' : 'border-divider text-muted'
                      }`}
                    >
                      <Ban size={11} />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </FormField>
      </FilterSection>

      <FilterSection title={t('screener.drawer.section.display')} defaultOpen>
        <FormField label={t('screener.drawer.notificationsLabel')}>
          <div className="space-y-2.5">
            <FilterToggleRow
              label={t('screener.drawer.soundAlert')}
              checked={draft.soundAlert ?? false}
              onChange={(checked) => updateFilters((prev) => ({ ...prev, soundAlert: checked }))}
            />
            <FilterToggleRow
              label={t('screener.drawer.highlightRows')}
              checked={draft.highlightRows ?? true}
              onChange={(checked) => updateFilters((prev) => ({ ...prev, highlightRows: checked }))}
            />
            <FilterToggleRow
              label={t('screener.drawer.ignoreCooldown')}
              checked={draft.ignoreTickerEnabled ?? true}
              onChange={(checked) => updateFilters((prev) => ({ ...prev, ignoreTickerEnabled: checked }))}
            />
            {(draft.ignoreTickerEnabled ?? true) && (
              <input
                type="number"
                min={0}
                step={1}
                placeholder="10"
                value={draft.ignoreTickerSec ?? 10}
                onChange={(e) => {
                  const val = e.target.value !== '' ? Math.max(0, parseInt(e.target.value, 10)) : 10;
                  updateFilters((prev) => ({ ...prev, ignoreTickerSec: Number.isFinite(val) ? val : 10 }));
                }}
                onWheel={(e) => e.currentTarget.blur()}
                className={FILTER_INPUT_CLS}
              />
            )}
          </div>
        </FormField>

        <FormField label={t('screener.drawer.visibleColumns')}>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: 'price', label: t('screener.drawer.colPrice') },
                { key: 'change', label: t('screener.drawer.colChange') },
                { key: 'chart', label: t('screener.drawer.colChart') },
                { key: 'volume', label: t('screener.drawer.colVolume') },
                { key: 'spread', label: t('screener.drawer.colSpread') },
                { key: 'funding', label: t('screener.drawer.colFunding') },
                { key: 'oi', label: t('screener.drawer.colOi') },
                { key: 'walls', label: t('screener.drawer.colWalls') },
                { key: 'blacklist', label: t('screener.drawer.colBlacklist') },
              ] as const
            ).map(({ key, label }) => {
              const checked = draft.visibleColumns?.[key] ?? true;
              return (
                <FilterToggleRow
                  key={key}
                  label={label}
                  checked={checked}
                  onChange={(nextVal) =>
                    updateFilters((prev) => ({
                      ...prev,
                      visibleColumns: { ...(prev.visibleColumns ?? {}), [key]: nextVal },
                    }))
                  }
                />
              );
            })}
          </div>
        </FormField>

        <div className="space-y-2.5 pt-1 border-t border-divider/60">
          <FilterToggleRow
            label={t('screener.drawer.freezeOnHover')}
            checked={draft.freezeOnHover ?? false}
            onChange={(checked) => updateFilters((prev) => ({ ...prev, freezeOnHover: checked }))}
          />
          <FormField label={t('screener.drawer.maxCoins')}>
            <input
              type="number"
              min={1}
              step={1}
              placeholder={t('screener.drawer.unlimited')}
              value={draft.maxCoins ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                const val = raw !== '' ? Math.max(1, parseInt(raw, 10)) : undefined;
                updateFilters((prev) => ({ ...prev, maxCoins: val && Number.isFinite(val) ? val : undefined }));
              }}
              onWheel={(e) => e.currentTarget.blur()}
              className={FILTER_INPUT_CLS}
            />
          </FormField>
        </div>
      </FilterSection>
    </>
  );
});
FilterBlacklistDisplaySections.displayName = 'FilterBlacklistDisplaySections';
