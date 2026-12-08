import React from 'react';
import { FileImage } from 'lucide-react';
import type { PaymentReceiptRow } from '@/lib/api';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';
import { formatAmount, formatDate } from './planCardsData';

const STATUS_TONE: Record<string, 'yellow' | 'green' | 'red' | 'neutral'> = {
  pending: 'yellow',
  approved: 'green',
  rejected: 'red',
};

export const PricingSkeleton: React.FC = () => (
  <div className="space-y-6 animate-pulse">
    <div className="h-14 rounded-2xl bg-card/90 border border-divider/70 px-5 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-4 h-4 rounded-full bg-panel" />
        <div className="h-3.5 w-36 rounded bg-panel" />
        <div className="h-4 w-14 rounded bg-panel/70" />
      </div>
      <div className="h-7 w-28 rounded-lg bg-panel" />
    </div>
    <div className="flex justify-center">
      <div className="h-9 w-48 rounded-xl bg-card border border-divider/70" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className={`rounded-2xl border p-6 space-y-5 ${
            idx === 1 ? 'border-accent/40 bg-surface/70' : 'border-divider/70 bg-card/80'
          }`}
        >
          <div className="space-y-2">
            <div className="h-5 w-32 rounded bg-panel" />
            <div className="h-3 w-48 rounded bg-panel/60" />
          </div>
          <div className="pb-5 border-b border-divider/50 space-y-2">
            <div className="h-9 w-24 rounded bg-panel" />
            <div className="h-3 w-32 rounded bg-panel/50" />
          </div>
          <div className="space-y-3">
            {[0, 1, 2, 3, 4, 5].map((r) => (
              <div key={r} className="flex items-center gap-2.5">
                <div className="w-4 h-4 rounded-full bg-panel shrink-0" />
                <div className="h-3 flex-1 rounded bg-panel/60" />
              </div>
            ))}
          </div>
          <div className="pt-2">
            <div className="h-10 w-full rounded-xl bg-panel" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const PaymentReceiptsList: React.FC<{ receipts: PaymentReceiptRow[] }> = ({ receipts }) => {
  const { locale, t } = useI18n();
  return (
    <div className="bg-card/90 border border-divider/80 rounded-2xl overflow-hidden shadow-sm">
      <div className="px-5 py-3.5 border-b border-divider/70 flex items-center justify-between bg-surface/40">
        <div className="text-xs font-bold text-white flex items-center gap-2">
          <FileImage size={14} className="text-accent" />
          <span>{t('billing.page.myReceipts')}</span>
        </div>
        {receipts.length > 0 && (
          <Badge tone="neutral" size="sm">{t('billing.page.receiptsTotal', { count: receipts.length })}</Badge>
        )}
      </div>
      {receipts.length === 0 ? (
        <div className="p-8 text-center text-xs text-muted flex flex-col items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-surface border border-divider/70 flex items-center justify-center text-muted/70">
            <FileImage size={16} />
          </div>
          <span>{t('billing.page.noReceipts')}</span>
        </div>
      ) : (
        <div className="divide-y divide-divider">
          {receipts.map((r) => (
            <div key={r.id} className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <div className="font-bold text-white w-24">{r.plan}</div>
              <div className="text-muted capitalize w-24">
                {r.interval === 'monthly' || r.interval === 'yearly'
                  ? t(`billing.page.interval.${r.interval}` as const)
                  : r.interval}
              </div>
              <div className="font-mono text-white">{formatAmount(r.amountUsd)}</div>
              <div className="text-muted w-24">{formatDate(locale, r.createdAt)}</div>
              <div className="flex-1 min-w-[120px] text-muted truncate">{r.note || '—'}</div>
              <Badge tone={STATUS_TONE[r.status] || 'neutral'} size="sm">
                {t(`billing.page.receiptStatus.${r.status}` as const)}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
