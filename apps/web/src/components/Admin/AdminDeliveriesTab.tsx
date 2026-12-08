'use client';

import React from 'react';
import { CheckCircle2, XCircle, Clock, RotateCw } from 'lucide-react';
import type { DeliveryLogRow } from '@/lib/api';
import { useI18n } from '@/i18n';

interface AdminDeliveriesTabProps {
  deliveries: DeliveryLogRow[];
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  onRetryDelivery: (deliveryId: string) => void;
}

const statusDisplay = (status: string): string => {
  if (status === 'sent') return 'delivered';
  return status;
};

export const AdminDeliveriesTab: React.FC<AdminDeliveriesTabProps> = ({
  deliveries,
  filterStatus,
  setFilterStatus,
  onRetryDelivery,
}) => {
  const { t, locale } = useI18n();

  const filterLabel = (st: string) => {
    if (st === '') return t('admin.deliveries.filterAll');
    if (st === 'pending') return t('admin.deliveries.filterPending');
    if (st === 'sent') return t('admin.deliveries.filterSent');
    if (st === 'failed') return t('admin.deliveries.filterFailed');
    return st;
  };

  const deliveryStatusLabel = (status: string) => {
    const d = statusDisplay(status);
    if (d === 'delivered') return t('admin.deliveries.statusDelivered');
    if (d === 'failed') return t('admin.deliveries.statusFailed');
    if (d === 'pending') return t('admin.deliveries.statusPending');
    return d.toUpperCase();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 text-xs">
          <span className="text-muted">{t('admin.deliveries.filterStatus')}</span>
          {['', 'pending', 'sent', 'failed'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-2.5 py-1 rounded transition cursor-pointer ${
                filterStatus === st
                  ? 'bg-[#168FD6] text-white font-bold shadow'
                  : 'bg-card text-muted hover:text-white border border-divider'
              }`}
            >
              {filterLabel(st)}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card border border-divider rounded-xl overflow-hidden shadow-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface border-b border-divider text-muted font-semibold">
            <tr>
              <th className="p-3">{t('admin.deliveries.colIdTime')}</th>
              <th className="p-3">{t('admin.deliveries.colChannel')}</th>
              <th className="p-3">{t('admin.deliveries.colDest')}</th>
              <th className="p-3">{t('admin.deliveries.colStatus')}</th>
              <th className="p-3">{t('admin.deliveries.colAttempts')}</th>
              <th className="p-3">{t('admin.deliveries.colError')}</th>
              <th className="p-3 text-right">{t('admin.deliveries.colAction')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider">
            {deliveries.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted">
                  {t('admin.deliveries.empty')}
                </td>
              </tr>
            ) : (
              deliveries.map((d) => (
                <tr key={d.id} className="hover:bg-surface/50 transition">
                  <td className="p-3">
                    <div className="font-mono text-white text-[11px]">{d.id}</div>
                    <div className="text-[10px] text-muted">
                      {new Date(d.createdAt).toLocaleTimeString(locale === 'ru' ? 'ru-RU' : 'en-US')}
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-panel font-mono text-[10px] text-accent border border-divider">
                      {d.channel}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-white text-[11px] max-w-xs truncate">
                    {d.email || t('admin.deliveries.inAppSse')}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 w-fit ${
                        statusDisplay(d.status) === 'delivered'
                          ? 'bg-bid/15 text-bid border border-[#0ECB81]/30'
                          : d.status === 'failed'
                            ? 'bg-ask/15 text-ask border border-[#F6465D]/30'
                            : 'bg-[#168FD6]/15 text-[#24C4E8] border border-[#168FD6]/30'
                      }`}
                    >
                      {d.status === 'sent' && <CheckCircle2 size={11} />}
                      {d.status === 'failed' && <XCircle size={11} />}
                      {d.status === 'pending' && <Clock size={11} />}
                      <span className="uppercase">{deliveryStatusLabel(d.status)}</span>
                    </span>
                  </td>
                  <td className="p-3 font-mono text-white">{d.attempts}</td>
                  <td className="p-3 text-[11px] text-ask max-w-xs truncate">
                    {d.error || '-'}
                  </td>
                  <td className="p-3 text-right">
                    {d.status === 'failed' && (
                      <button
                        onClick={() => onRetryDelivery(d.id)}
                        className="px-2 py-1 rounded bg-[#168FD6] hover:bg-[#1C9AE5] text-white font-bold text-[11px] transition flex items-center space-x-1 ml-auto cursor-pointer shadow"
                      >
                        <RotateCw size={11} />
                        <span>{t('admin.deliveries.retry')}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
