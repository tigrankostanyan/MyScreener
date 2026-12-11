'use client';

import { useCallback, useEffect, useState } from 'react';
import { deletePreset, fetchPresets, savePreset } from '@/lib/api';
import type { SavedFilterPreset, ScreenerFilters } from '@/types/index';

const LOCAL_PRESETS_KEY = 'myscreener:filter_presets';

function readLocalPresets(): SavedFilterPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalPresets(list: SavedFilterPreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_PRESETS_KEY, JSON.stringify(list));
  } catch {
  }
}

export interface UsePresetsResult {
  presets: SavedFilterPreset[];
  refreshPresets: () => Promise<void>;
  handleSavePreset: (name: string, filtersOverride?: ScreenerFilters) => Promise<SavedFilterPreset | undefined>;
  handleDeletePreset: (id: string) => Promise<void>;
}

export function usePresets(enabled: boolean, filters: ScreenerFilters): UsePresetsResult {
  const [presets, setPresets] = useState<SavedFilterPreset[]>(() => readLocalPresets());

  const refreshPresets = useCallback(async (): Promise<void> => {
    if (!enabled) {
      setPresets(readLocalPresets());
      return;
    }
    try {
      const serverPresets = await fetchPresets();
      setPresets(serverPresets);
      writeLocalPresets(serverPresets);
    } catch {
      // Keep existing presets on transient fetch errors instead of wiping them.
    }
  }, [enabled]);

  useEffect(() => {
    void refreshPresets();
  }, [refreshPresets]);

  const handleSavePreset = useCallback(
    async (name: string, filtersOverride?: ScreenerFilters): Promise<SavedFilterPreset | undefined> => {
      const trimmed = name?.trim();
      if (!trimmed) return undefined;
      const snapshot = filtersOverride ?? filters;

      if (!enabled) {
        const localPreset: SavedFilterPreset = {
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: trimmed,
          isDefault: false,
          filters: { ...snapshot },
          createdAt: Date.now(),
        };
        setPresets((prev) => {
          const next = [...prev, localPreset];
          writeLocalPresets(next);
          return next;
        });
        return localPreset;
      }

      try {
        const created = await savePreset({ name: trimmed, filters: snapshot });
        setPresets((prev) => {
          const filtered = prev.filter((p) => p.id !== created.id);
          const next = [...filtered, created];
          writeLocalPresets(next);
          return next;
        });
        return created;
      } catch (err) {
        console.error('Save preset failed:', err);
        throw err;
      }
    },
    [enabled, filters],
  );

  const handleDeletePreset = useCallback(
    async (id: string): Promise<void> => {
      if (!enabled || id.startsWith('local_')) {
        setPresets((prev) => {
          const next = prev.filter((p) => p.id !== id);
          writeLocalPresets(next);
          return next;
        });
        return;
      }

      try {
        await deletePreset(id);
        setPresets((prev) => {
          const next = prev.filter((p) => p.id !== id);
          writeLocalPresets(next);
          return next;
        });
      } catch (err) {
        console.error('Delete preset failed:', err);
      }
    },
    [enabled],
  );

  return { presets, refreshPresets, handleSavePreset, handleDeletePreset };
}
