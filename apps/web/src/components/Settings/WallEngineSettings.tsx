import React from 'react';
import { Shield } from 'lucide-react';
import type { UserSettings } from '@/types/index';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Toggle } from '@/components/ui/Toggle';
import { useI18n } from '@/i18n';

const inputCls =
  'w-full h-9 bg-primary border border-divider rounded-lg px-3 text-white text-xs font-mono focus:border-accent focus:outline-none';

interface WallEngineSettingsProps {
  form: UserSettings;
  onChange: (patch: Partial<UserSettings>) => void;
}

export const WallEngineSettings: React.FC<WallEngineSettingsProps> = ({ form, onChange }) => {
  const { t } = useI18n();

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeader
        icon={<Shield size={15} className="text-accent" />}
        title={t('settings.walls.title')}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField label={t('settings.walls.minVolume')} hint={t('settings.walls.minVolumeHint')}>
          <input
            type="number"
            value={form.wallMinVolumeDefaultUsd}
            onChange={(e) => onChange({ wallMinVolumeDefaultUsd: Number(e.target.value) })}
            className={inputCls}
          />
        </FormField>

        <FormField label={t('settings.walls.crossExchange')} hint={t('settings.walls.crossExchangeHint')}>
          <div className="h-9 flex items-center justify-between px-3 rounded-lg bg-primary border border-divider">
            <span className="text-main font-medium text-xs">
              {form.defaultCrossExchangeAggregation ? t('settings.walls.enabled') : t('settings.walls.disabled')}
            </span>
            <Toggle
              size="sm"
              checked={form.defaultCrossExchangeAggregation}
              onChange={(checked) => onChange({ defaultCrossExchangeAggregation: checked })}
              ariaLabel={t('settings.walls.crossExchangeAria')}
            />
          </div>
        </FormField>

        <FormField label={t('settings.walls.precision')} hint={t('settings.walls.precisionHint')}>
          <input
            type="number"
            min="0"
            max="8"
            value={form.decimalPrecision}
            onChange={(e) => onChange({ decimalPrecision: Number(e.target.value) })}
            className={inputCls}
          />
        </FormField>
      </div>
    </Card>
  );
};
