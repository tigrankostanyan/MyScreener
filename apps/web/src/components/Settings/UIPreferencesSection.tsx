import React from 'react';
import { Settings, Volume2, Play } from 'lucide-react';
import type { SavedFilterPreset, UserSettings } from '@/types/index';
import { playAlertSound, unlockAudio } from '@/lib/audio';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Toggle } from '@/components/ui/Toggle';
import { Select } from '@/components/ui/Select';
import { LanguageSwitcher, useI18n } from '@/i18n';

const REFRESH_OPTIONS = [
  { ms: 500, sec: '0.5' },
  { ms: 1000, sec: '1' },
  { ms: 2000, sec: '2' },
  { ms: 5000, sec: '5' },
  { ms: 10000, sec: '10' },
] as const;

interface UIPreferencesSectionProps {
  form: UserSettings;
  onChange: (patch: Partial<UserSettings>) => void;
  presets: SavedFilterPreset[];
}

export const UIPreferencesSection: React.FC<UIPreferencesSectionProps> = ({ form, onChange, presets }) => {
  const { t } = useI18n();

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeader
        icon={<Settings size={15} className="text-accent" />}
        title={t('settings.prefs.title')}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          label={t('settings.prefs.language')}
          hint={t('settings.prefs.languageHint')}
        >
          <LanguageSwitcher variant="segmented" />
        </FormField>

        <FormField
          label={t('settings.prefs.currency')}
          hint={t('settings.prefs.currencyHint')}
        >
          <div className="grid grid-cols-2 gap-2.5">
            {(['USD', 'USDT'] as const).map((currency) => (
              <button
                key={currency}
                type="button"
                onClick={() => onChange({ currency })}
                className={`h-9 px-3.5 rounded-lg border font-mono font-semibold text-xs transition-colors cursor-pointer ${
                  form.currency === currency
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'bg-primary text-muted border-divider hover:text-white hover:border-accent/40'
                }`}
              >
                {currency}
              </button>
            ))}
          </div>
        </FormField>

        <FormField
          label={t('settings.prefs.refreshRate', { sec: form.refreshRateMs / 1000 })}
          hint={t('settings.prefs.refreshRateHint')}
        >
          <div className="grid grid-cols-5 gap-2">
            {REFRESH_OPTIONS.map((opt) => {
              const active = form.refreshRateMs === opt.ms;
              return (
                <button
                  key={opt.ms}
                  type="button"
                  onClick={() => onChange({ refreshRateMs: opt.ms })}
                  className={`h-9 rounded-lg border font-mono font-semibold text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent text-white border-accent shadow-sm'
                      : 'bg-primary text-muted border-divider hover:text-white hover:border-accent/40'
                  }`}
                >
                  {t('settings.prefs.secShort', { sec: opt.sec })}
                </button>
              );
            })}
          </div>
        </FormField>

        <FormField
          label={t('settings.prefs.defaultPreset')}
          hint={t('settings.prefs.defaultPresetHint')}
        >
          <Select
            value={form.defaultPresetId || ''}
            onChange={(val) => onChange({ defaultPresetId: val || undefined })}
            options={[
              { value: '', label: t('settings.prefs.noDefaultPreset') },
              ...(presets || []).map((p) => ({ value: p.id, label: p.name }))
            ]}
          />
        </FormField>

        <div className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-primary border border-divider">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface border border-divider flex items-center justify-center shrink-0">
                <Volume2 size={16} className="text-accent" />
              </div>
              <div>
                <div className="text-[13px] font-semibold text-white">{t('settings.prefs.audioTitle')}</div>
                <div className="text-xs text-muted mt-0.5">
                  {t('settings.prefs.audioDesc')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  playAlertSound();
                }}
                className="h-8 px-3 rounded-lg text-xs font-semibold bg-surface hover:bg-panel text-main hover:text-accent border border-divider transition flex items-center gap-1.5 cursor-pointer"
                title={t('settings.prefs.testSoundTitle')}
              >
                <Play size={13} />
                <span>{t('settings.prefs.testSound')}</span>
              </button>
              <Toggle
                size="sm"
                checked={form.soundEnabled}
                onChange={(checked) => onChange({ soundEnabled: checked })}
                ariaLabel={t('settings.prefs.audioAria')}
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};
