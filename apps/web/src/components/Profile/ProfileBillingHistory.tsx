import React from 'react';
import { Receipt } from 'lucide-react';
import type { BillingEvent } from '@/lib/api';
import { Badge } from '@/components/ui/Badge';
import { formatTime } from '@/lib/format';
import { useI18n } from '@/i18n';

interface ProfileBillingHistoryProps {
  billingEvents: BillingEvent[];
  isLoading: boolean;
  error: string | null;
}

function getEventTone(eventType: string): 'green' | 'red' | 'yellow' | 'blue' | 'neutral' {
  const lower = eventType.toLowerCase();
  if (lower.includes('active') || lower.includes('succeed') || lower.includes('complete') || lower.includes('paid')) {
    return 'green';
  }
  if (lower.includes('fail') || lower.includes('cancel') || lower.includes('expire')) return 'red';
  if (lower.includes('start') || lower.includes('pending')) return 'yellow';
  return 'blue';
}

export const ProfileBillingHistory: React.FC<ProfileBillingHistoryProps> = ({
  billingEvents,
  isLoading,
  error,
}) => {
  const { t } = useI18n();

  return (
    <section className="bg-card border border-divider rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-divider bg-surface/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Receipt size={14} className="text-accent" />
          <h3 className="text-xs font-semibold text-white">{t('profile.billingHistoryTitle')}</h3>
          <span className="text-[11px] font-mono tabular-nums text-muted">({billingEvents.length})</span>
        </div>
      </div>

      {isLoading ? (
        <div className="py-10 text-center text-muted">{t('profile.loadingHistory')}</div>
      ) : error ? (
        <div className="py-8 px-4 text-center text-ask">{error}</div>
      ) : billingEvents.length === 0 ? (
        <div className="py-10 text-center text-muted">{t('profile.noHistory')}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-card border-b border-divider text-[10px] font-semibold text-muted uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-4">{t('profile.colDate')}</th>
                <th className="py-2.5 px-4">{t('profile.colEvent')}</th>
                <th className="py-2.5 px-4">{t('profile.colPlan')}</th>
                <th className="py-2.5 px-4">{t('profile.colProvider')}</th>
                <th className="py-2.5 px-4 text-right">{t('profile.colAmount')}</th>
                <th className="py-2.5 px-4 text-right">{t('profile.colStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider/60 font-mono text-[11px] tabular-nums">
              {billingEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-surface/60 transition-colors">
                  <td className="py-2.5 px-4 text-muted">
                    {ev.createdAt ? formatTime(ev.createdAt) : '--'}
                  </td>
                  <td className="py-2.5 px-4 font-sans text-main font-medium">{ev.eventType}</td>
                  <td className="py-2.5 px-4 text-main">{ev.plan || '--'}</td>
                  <td className="py-2.5 px-4 text-muted uppercase">{ev.provider || '--'}</td>
                  <td className="py-2.5 px-4 text-right text-main font-semibold">
                    {ev.amount !== undefined && ev.amount !== null ? `$${Number(ev.amount).toFixed(2)}` : '--'}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <Badge tone={getEventTone(ev.eventType)}>{ev.eventType}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
