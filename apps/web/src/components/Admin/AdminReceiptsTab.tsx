'use client';

import React, { useState } from 'react';
import { Check, X, Eye, ShieldCheck, ImageOff } from 'lucide-react';
import type { AdminPaymentProofRow } from '@/lib/api';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

interface AdminReceiptsTabProps {
  receipts: AdminPaymentProofRow[];
  onActivate: (id: string) => void;
  onReject: (id: string) => void;
}

const STATUS_TONE: Record<string, 'yellow' | 'green' | 'red' | 'neutral'> = {
  pending: 'yellow',
  approved: 'green',
  rejected: 'red',
};

function fmtAmount(r: AdminPaymentProofRow): string {
  const v = Number(r.amountUsd) || 0;
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function fmtDate(ts: number | undefined, locale: 'en' | 'ru'): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AdminReceiptsTab: React.FC<AdminReceiptsTabProps> = ({ receipts, onActivate, onReject }) => {
  const { t, locale } = useI18n();
  const [preview, setPreview] = useState<AdminPaymentProofRow | null>(null);

  const pendingCount = receipts.filter((r) => r.status === 'pending').length;

  const receiptStatusLabel = (status: string) => {
    if (status === 'pending') return t('admin.receipts.statusPending');
    if (status === 'approved') return t('admin.receipts.statusApproved');
    if (status === 'rejected') return t('admin.receipts.statusRejected');
    return status.toUpperCase();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted">
          <ShieldCheck size={14} className="inline mr-1 text-bid" />
          {t('admin.receipts.notePrefix')}
          <strong className="text-bid">{t('admin.receipts.noteAction')}</strong>
          {t('admin.receipts.noteSuffix')}
        </div>
        <Badge tone={pendingCount > 0 ? 'yellow' : 'neutral'} size="sm">
          {t('admin.receipts.pendingBadge', { count: pendingCount })}
        </Badge>
      </div>

      {receipts.length === 0 ? (
        <div className="bg-card border border-divider rounded-xl p-8 text-center text-xs text-muted">
          {t('admin.receipts.empty')}
        </div>
      ) : (
        <div className="bg-card border border-divider rounded-xl overflow-hidden shadow-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-divider text-muted font-semibold">
              <tr>
                <th className="p-3">{t('admin.receipts.colUser')}</th>
                <th className="p-3">{t('admin.receipts.colReceipt')}</th>
                <th className="p-3">{t('admin.receipts.colPlan')}</th>
                <th className="p-3">{t('admin.receipts.colAmount')}</th>
                <th className="p-3">{t('admin.receipts.colNote')}</th>
                <th className="p-3">{t('admin.receipts.colStatus')}</th>
                <th className="p-3 text-right">{t('admin.receipts.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {receipts.map((r) => (
                <tr key={r.id} className="hover:bg-surface/50 transition align-top">
                  <td className="p-3">
                    <div className="font-bold text-main">{r.userName || '—'}</div>
                    <div className="text-[11px] text-muted font-mono">{r.userEmail || r.userId}</div>
                    <div className="text-[9px] text-muted font-mono mt-0.5">{r.id}</div>
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => setPreview(r)}
                      title={t('admin.receipts.previewTitle')}
                      className="group inline-flex items-center space-x-2 cursor-pointer"
                    >
                      {r.imageData ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={r.imageData}
                          alt="receipt"
                          width={56}
                          height={56}
                          className="rounded-lg object-cover border border-divider group-hover:border-[#168FD6] transition"
                        />
                      ) : (
                        <span className="w-14 h-14 rounded-lg bg-primary border border-divider flex items-center justify-center text-muted">
                          <ImageOff size={16} />
                        </span>
                      )}
                      <Eye size={13} className="text-brand opacity-0 group-hover:opacity-100 transition" />
                    </button>
                    <div className="text-[9px] text-muted font-mono mt-1">{fmtDate(r.createdAt, locale)}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-bold text-white">{r.plan}</div>
                    <div className="text-[10px] text-muted capitalize">{r.interval}</div>
                  </td>
                  <td className="p-3 font-mono text-white">{fmtAmount(r)} {r.currency || ''}</td>
                  <td className="p-3 text-muted max-w-[180px]">
                    <div className="line-clamp-2 whitespace-pre-line">{r.note || '—'}</div>
                  </td>
                  <td className="p-3">
                    <Badge tone={STATUS_TONE[r.status] || 'neutral'} size="sm">{receiptStatusLabel(r.status)}</Badge>
                    {r.reviewedAt && (
                      <div className="text-[9px] text-muted font-mono mt-1">
                        {r.status === 'approved'
                          ? t('admin.receipts.activatedAt', { date: fmtDate(r.reviewedAt, locale) })
                          : t('admin.receipts.reviewedAt', { date: fmtDate(r.reviewedAt, locale) })}
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {r.status === 'pending' ? (
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => onActivate(r.id)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-bid text-white text-[11px] font-bold hover:brightness-110 transition cursor-pointer shadow"
                        >
                          <Check size={12} />
                          <span>{t('admin.receipts.activateBtn')}</span>
                        </button>
                        <button
                          onClick={() => onReject(r.id)}
                          title={t('admin.receipts.rejectTitle')}
                          className="inline-flex items-center px-2 py-1.5 rounded-lg bg-ask/15 border border-[#F6465D]/30 text-ask text-[11px] font-bold hover:bg-ask/25 transition cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-[#5A7A94]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center bg-black/85 backdrop-blur-sm p-6"
          onClick={() => setPreview(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-[#0B1E33] border border-divider rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-divider bg-primary flex items-center justify-between">
              <div className="text-xs text-white">
                <span className="font-bold">{preview.userName || t('admin.receipts.defaultUser')}</span>
                <span className="text-muted font-mono ml-2">{preview.userEmail || preview.userId}</span>
              </div>
              <button
                onClick={() => setPreview(null)}
                className="text-muted hover:text-white text-lg font-bold cursor-pointer"
                aria-label={t('admin.receipts.closePreview')}
              >
                ×
              </button>
            </div>
            {preview.imageData ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.imageData} alt={`Receipt from ${preview.userEmail || preview.userId}`} className="w-full max-h-[70vh] object-contain bg-primary" />
            ) : (
              <div className="p-16 text-center text-xs text-muted">{t('admin.receipts.noImage')}</div>
            )}
            <div className="px-4 py-3 border-t border-divider bg-primary flex items-center justify-between text-xs">
              <div className="text-muted">
                {preview.plan} · {preview.interval} · <span className="font-mono text-white">{fmtAmount(preview)}</span>
              </div>
              {preview.status === 'pending' && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => { setPreview(null); onActivate(preview.id); }}
                    className="px-3 py-1.5 rounded-lg bg-bid text-white font-bold hover:brightness-110 transition cursor-pointer shadow"
                  >
                    {t('admin.receipts.activateBtn')}
                  </button>
                  <button
                    onClick={() => { setPreview(null); onReject(preview.id); }}
                    className="px-3 py-1.5 rounded-lg bg-ask text-white font-bold hover:brightness-90 transition cursor-pointer"
                  >
                    {t('admin.receipts.rejectBtn')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
