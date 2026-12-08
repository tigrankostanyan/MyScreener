import React from 'react';
import { Database, AlertCircle } from 'lucide-react';
import type { UserSettings } from '@/types/index';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { useI18n } from '@/i18n';

const inputCls =
  'w-full h-9 bg-primary border border-divider rounded-lg px-3 text-white text-xs font-mono placeholder-muted/60 focus:border-accent focus:outline-none';

interface StockDataProvidersProps {
  form: UserSettings;
  onChange: (patch: Partial<UserSettings>) => void;
}

export const StockDataProviders: React.FC<StockDataProvidersProps> = ({ form, onChange }) => {
  const { t } = useI18n();

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeader
        icon={<Database size={15} className="text-accent" />}
        title={t('settings.stocks.title')}
      />

      <div className="mb-6 p-4 rounded-xl bg-primary border border-divider">
        <div className="flex items-start gap-2.5">
          <AlertCircle size={15} className="text-accent mt-0.5 shrink-0" />
          <p className="text-xs text-muted leading-relaxed">
            {t('settings.stocks.noticePrefix')}
            <strong className="text-ask">{t('settings.stocks.noticeDisabled')}</strong>
            {t('settings.stocks.noticeMid')}
            <strong className="text-white">Finnhub</strong>
            {t('settings.stocks.noticeOr')}
            <strong className="text-white">Polygon.io</strong>
            {t('settings.stocks.noticeSuffix')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField label={t('settings.stocks.finnhubLabel')}>
          <input
            type="password"
            placeholder="finnhub_abc123..."
            value={form.finnhubApiKey || ''}
            onChange={(e) => onChange({ finnhubApiKey: e.target.value })}
            className={inputCls}
          />
          <p className="text-[11px] text-muted mt-1.5">
            {t('settings.stocks.finnhubHint')}{' '}
            <a
              href="https://finnhub.io/register"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              finnhub.io/register
            </a>
          </p>
        </FormField>

        <FormField label={t('settings.stocks.polygonLabel')}>
          <input
            type="password"
            placeholder="polygon_xyz789..."
            value={form.polygonApiKey || ''}
            onChange={(e) => onChange({ polygonApiKey: e.target.value })}
            className={inputCls}
          />
          <p className="text-[11px] text-muted mt-1.5">
            {t('settings.stocks.polygonHint')}{' '}
            <a
              href="https://polygon.io/dashboard/signup"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              polygon.io
            </a>
          </p>
        </FormField>
      </div>
    </Card>
  );
};
