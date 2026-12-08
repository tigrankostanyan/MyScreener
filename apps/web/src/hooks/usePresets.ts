'use client';

import { useCallback, useEffect, useState } from 'react';
import { deletePreset, fetchPresets, savePreset } from '@/lib/api';
import type { SavedFilterPreset, ScreenerFilters } from '@/types/index';

export interface UsePresetsResult {
  presets: SavedFilterPreset[];
  refreshPresets: () => Promise<void>;
  handleSavePreset: (name: string, filtersOverride?: ScreenerFilters) => Promise<SavedFilterPreset | undefined>;
  handleDeletePreset: (id: string) => Promise<void>;
}

export function usePresets(enabled: boolean, filters: ScreenerFilters): UsePresetsResult {
  const [presets, setPresets] = useState<SavedFilterPreset[]>([]);

  const refreshPresets = useCallback(async (): Promise<void> => {
    try {
      setPresets(await fetchPresets());
    } catch {
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    refreshPresets();
  }, [enabled, refreshPresets]);

  const handleSavePreset = useCallback(
    async (name: string, filtersOverride?: ScreenerFilters): Promise<SavedFilterPreset | undefined> => {
      const trimmed = name?.trim();
      if (!trimmed) return undefined;
      try {
        const snapshot = filtersOverride ?? filters;
        const created = await savePreset({ name: trimmed, filters: snapshot });
        setPresets((prev) => {
          const filtered = prev.filter((p) => p.id !== created.id);
          return [...filtered, created];
        });
        refreshPresets().catch(() => {});
        return created;
      } catch (err) {
        console.error('Save preset failed:', err);
        throw err;
      }
    },
    [filters, refreshPresets],
  );

  const handleDeletePreset = useCallback(async (id: string): Promise<void> => {
    try {
      await deletePreset(id);
      setPresets((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error('Delete preset failed:', err);
    }
  }, []);

  return { presets, refreshPresets, handleSavePreset, handleDeletePreset };
}
