import React from 'react';
import { Shield } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

export interface IntegrationStatus {
  billing: boolean;
  telegram: boolean;
  email: boolean;
  webhook: boolean;
}

interface IntegrationStatusCardProps {
  status: IntegrationStatus;
}

export const IntegrationStatusCard: React.FC<IntegrationStatusCardProps> = ({ status }) => {
  const { t } = useI18n();

  return (
    <Card className="p-4">
      <SectionHeader
        icon={<Shield size={14} className="text-accent" />}
        title={t('settings.integrations.title')}
        actions={
          <span className="text-[10px] bg-panel text-muted px-2 py-0.5 rounded font-mono">
            {t('settings.integrations.zeroConfig')}
          </span>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="p-3 bg-primary border border-divider rounded-lg">
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold text-white">{t('settings.integrations.stripe')}</span>
            <Badge tone={status.billing ? 'green' : 'neutral'}>
              {status.billing ? t('settings.integrations.active') : t('settings.integrations.optional')}
            </Badge>
          </div>
          <p className="text-[11px] text-muted">
            {status.billing ? t('settings.integrations.stripeOn') : t('settings.integrations.stripeOff')}
          </p>
        </div>

        <div className="p-3 bg-primary border border-divider rounded-lg">
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold text-white">{t('settings.integrations.telegramBot')}</span>
            <Badge tone={status.telegram ? 'green' : 'neutral'}>
              {status.telegram ? t('settings.integrations.active') : t('settings.integrations.optional')}
            </Badge>
          </div>
          <p className="text-[11px] text-muted">
            {status.telegram ? t('settings.integrations.tgOn') : t('settings.integrations.tgOff')}
          </p>
        </div>

        <div className="p-3 bg-primary border border-divider rounded-lg">
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold text-white">{t('settings.integrations.smtpEmail')}</span>
            <Badge tone={status.email ? 'green' : 'neutral'}>
              {status.email ? t('settings.integrations.active') : t('settings.integrations.optional')}
            </Badge>
          </div>
          <p className="text-[11px] text-muted">
            {status.email ? t('settings.integrations.emailOn') : t('settings.integrations.emailOff')}
          </p>
        </div>

        <div className="p-3 bg-primary border border-divider rounded-lg">
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold text-white">{t('settings.integrations.webhookSigning')}</span>
            <Badge tone={status.webhook ? 'green' : 'neutral'}>
              {status.webhook ? t('settings.integrations.active') : t('settings.integrations.optional')}
            </Badge>
          </div>
          <p className="text-[11px] text-muted">
            {status.webhook ? t('settings.integrations.webhookOn') : t('settings.integrations.webhookOff')}
          </p>
        </div>
      </div>
    </Card>
  );
};
