'use client';

import React, { useState, useEffect, useCallback, useRef, startTransition } from 'react';
import { createPortal } from 'react-dom';
import { X, RotateCcw } from 'lucide-react';
import type { SavedFilterPreset, ScreenerFilters } from '@/types/index';
import { DEFAULT_SCREENER_FILTERS } from '@/lib/constants';
import { FilterPresets } from './FilterPresets';
import { FilterMarketSection } from './FilterMarketSection';
import { FilterPriceTechSections } from './FilterPriceTechSections';
import { FilterBlacklistDisplaySections } from './FilterBlacklistDisplaySections';
import { useI18n } from '@/i18n';

interface FilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: ScreenerFilters;
  setFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
  presets: SavedFilterPreset[];
  activePresetId?: string | null;
  onApplyPreset: (preset: SavedFilterPreset) => void;
  onSaveCurrentPreset: (name: string, filtersOverride?: ScreenerFilters) => void | Promise<unknown>;
  onDeletePreset?: (id: string) => void | Promise<void>;
  symbolOptions?: string[];
  matchedCount?: number;
}

export const FilterDrawer: React.FC<FilterDrawerProps> = ({
  isOpen,
  onClose,
  filters,
  setFilters,
  presets,
  activePresetId,
  onApplyPreset,
  onSaveCurrentPreset,
  onDeletePreset,
  symbolOptions = [],
  matchedCount,
}) => {
  const { t } = useI18n();
  const [symQuery, setSymQuery] = useState('');
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState<ScreenerFilters>(filters);
  const draftRef = useRef<ScreenerFilters>(filters);

  useEffect(() => {
    draftRef.current = filters;
    setDraft(filters);
  }, [filters]);

  const updateFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>> = useCallback(
    (updater) => {
      const next = typeof updater === 'function' ? updater(draftRef.current) : updater;
      draftRef.current = next;
      setDraft(next);
      startTransition(() => {
        setFilters(next);
      });
    },
    [setFilters],
  );

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRendered(false), 280);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!rendered) return null;

  const handleReset = () => {
    setSymQuery('');
    updateFilters({ ...DEFAULT_SCREENER_FILTERS });
  };

  const drawerContent = (
    <>
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[115] transition-opacity duration-250 ease-out ${
          visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`fixed inset-y-0 right-0 w-full sm:w-[480px] bg-card border-l border-divider shadow-2xl z-[120] flex flex-col text-xs select-none transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-divider flex items-center justify-between bg-surface">
          <span className="font-bold text-white text-sm">{t('screener.drawer.title')}</span>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-panel text-muted hover:text-white transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <FilterPresets
          presets={presets}
          activePresetId={activePresetId}
          onApplyPreset={(preset) => {
            let rawFilters: Partial<ScreenerFilters> = {};
            if (typeof preset.filters === 'string') {
              try {
                rawFilters = JSON.parse(preset.filters) || {};
              } catch {
                rawFilters = {};
              }
            } else if (preset.filters && typeof preset.filters === 'object') {
              rawFilters = preset.filters;
            }
            const next: ScreenerFilters = {
              ...DEFAULT_SCREENER_FILTERS,
              ...rawFilters,
              visibleColumns: {
                ...DEFAULT_SCREENER_FILTERS.visibleColumns,
                ...(rawFilters.visibleColumns || {}),
              },
            };
            draftRef.current = next;
            setDraft(next);
            onApplyPreset(preset);
          }}
          onSaveCurrentPreset={(name) => onSaveCurrentPreset(name, draftRef.current)}
          onDeletePreset={onDeletePreset}
        />

        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-card">
          <FilterMarketSection draft={draft} updateFilters={updateFilters} />
          <FilterPriceTechSections draft={draft} updateFilters={updateFilters} />
          <FilterBlacklistDisplaySections
            draft={draft}
            updateFilters={updateFilters}
            symbolOptions={symbolOptions}
            symQuery={symQuery}
            setSymQuery={setSymQuery}
          />
        </div>

        <div className="p-3.5 border-t border-divider bg-surface flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="h-9 px-3 rounded-lg flex items-center gap-1.5 text-muted hover:text-white hover:bg-panel text-xs font-semibold transition cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>{t('screener.drawer.resetAll')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg bg-accent hover:bg-accent/90 text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm"
          >
            {matchedCount !== undefined
              ? t('screener.drawer.showInstruments', { count: matchedCount.toLocaleString() })
              : t('screener.drawer.applyFilters')}
          </button>
        </div>
      </div>
    </>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(drawerContent, document.body);
};
