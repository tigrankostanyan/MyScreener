'use client';

import React, { useState } from 'react';
import { Bookmark, Loader2, X } from 'lucide-react';
import type { SavedFilterPreset } from '@/types/index';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n';

interface FilterPresetsProps {
  presets: SavedFilterPreset[];
  activePresetId?: string | null;
  onApplyPreset: (preset: SavedFilterPreset) => void;
  onSaveCurrentPreset: (name: string) => void | Promise<unknown>;
  onDeletePreset?: (id: string) => void | Promise<void>;
}

const inputCls =
  'w-full h-10 bg-primary border border-divider rounded-lg px-3.5 text-white text-[13px] focus:border-accent focus:outline-none';

export const FilterPresets: React.FC<FilterPresetsProps> = ({
  presets,
  activePresetId,
  onApplyPreset,
  onSaveCurrentPreset,
  onDeletePreset,
}) => {
  const { t } = useI18n();
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState(() => t('screener.presets.defaultName'));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const openSave = () => {
    setPresetName(t('screener.presets.defaultName'));
    setSaveError(null);
    setIsSaveOpen(true);
  };

  const confirmSave = async () => {
    const name = presetName.trim();
    if (!name) {
      setSaveError(t('screener.presets.errorEmpty'));
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      await onSaveCurrentPreset(name);
      setIsSaveOpen(false);
    } catch (err: any) {
      setSaveError(err.message || t('screener.presets.errorFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 border-b border-divider bg-card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
          {t('screener.presets.title')}
        </span>
        <button
          onClick={openSave}
          className="flex items-center space-x-1 text-accent hover:text-[#24C4E8] font-semibold text-[11px] transition cursor-pointer"
        >
          <Bookmark size={12} />
          <span>{t('screener.presets.saveCurrent')}</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {presets.length === 0 ? (
          <span className="text-[11px] text-muted/70">{t('screener.presets.empty')}</span>
        ) : (
          presets.map((p) => {
            const isActive = activePresetId === p.id;
            return (
              <div
                key={p.id}
                className={`inline-flex items-center rounded-lg border transition overflow-hidden ${
                  isActive
                    ? 'bg-accent/20 border-accent text-white shadow-sm'
                    : 'bg-surface hover:bg-panel text-main border-divider hover:border-accent/40'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onApplyPreset(p)}
                  className="h-9 px-3 text-xs font-medium hover:text-white transition cursor-pointer"
                >
                  {p.name}
                </button>
                {onDeletePreset && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePreset(p.id);
                    }}
                    className="h-9 px-2 border-l border-divider/60 text-muted hover:text-ask hover:bg-ask/15 transition cursor-pointer flex items-center justify-center"
                    title={t('screener.presets.deleteTitle', { name: p.name })}
                    aria-label={t('screener.presets.deleteAria', { name: p.name })}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      <Modal
        open={isSaveOpen}
        onClose={() => setIsSaveOpen(false)}
        title={t('screener.presets.modalTitle')}
        description={t('screener.presets.modalDesc')}
        footer={
          <>
            <button
              onClick={() => setIsSaveOpen(false)}
              className="h-9 px-4 rounded-lg bg-surface hover:bg-panel border border-divider text-main text-xs font-semibold transition cursor-pointer"
            >
              {t('screener.presets.cancel')}
            </button>
            <button
              onClick={confirmSave}
              disabled={saving}
              className="h-9 px-4 rounded-lg bg-accent hover:bg-accent/90 text-white text-xs font-semibold transition flex items-center space-x-1.5 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 size={13} className="animate-spin" />}
              <span>{t('screener.presets.save')}</span>
            </button>
          </>
        }
      >
        <input
          autoFocus
          type="text"
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') confirmSave();
          }}
          placeholder={t('screener.presets.defaultName')}
          className={inputCls}
        />
        {saveError && <p className="mt-2 text-xs text-ask">{saveError}</p>}
      </Modal>
    </div>
  );
};
