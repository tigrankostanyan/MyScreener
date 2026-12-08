'use client';

import React from 'react';
import type { AdminStats } from '@/lib/api';
import { useI18n } from '@/i18n';

interface AdminStatsGridProps {
  stats: AdminStats;
}

export const AdminStatsGrid: React.FC<AdminStatsGridProps> = ({ stats }) => {
  const { t } = useI18n();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
      <div className="bg-card border border-white/[0.06] rounded-xl p-6">
        <div className="text-slate-400 text-[13px] font-medium mb-2">{t('admin.stats.totalAccounts')}</div>
        <div className="text-3xl font-semibold tracking-tight text-slate-100 font-mono tabular-nums">{stats.totalUsers}</div>
        <div className="mt-4 pt-3.5 border-t border-white/[0.06] space-y-1.5 text-[13px]">
          <div className="flex justify-between">
            <span className="text-slate-400">{t('admin.stats.freePlan')}</span>
            <span className="font-mono tabular-nums text-slate-100 font-semibold">{stats.planDistribution?.FREE || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('admin.stats.proPlan')}</span>
            <span className="font-mono tabular-nums text-accent font-semibold">{stats.planDistribution?.PRO || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('admin.stats.advancedPlan')}</span>
            <span className="font-mono tabular-nums text-[#3B82F6] font-semibold">
              {stats.planDistribution?.ADVANCED || 0}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-card border border-white/[0.06] rounded-xl p-6">
        <div className="text-slate-400 text-[13px] font-medium mb-2">{t('admin.stats.wsStreams')}</div>
        <div className="text-3xl font-semibold tracking-tight text-bid font-mono tabular-nums">{t('admin.stats.wsActive', { count: stats.activeWsClients })}</div>
        <div className="mt-4 pt-3.5 border-t border-white/[0.06] text-xs text-slate-500">
          {t('admin.stats.wsDesc')}
        </div>
      </div>

      <div className="bg-card border border-white/[0.06] rounded-xl p-6">
        <div className="text-slate-400 text-[13px] font-medium mb-2">{t('admin.stats.failures')}</div>
        <div className="text-3xl font-semibold tracking-tight text-ask font-mono tabular-nums">{stats.failedDeliveriesCount}</div>
        <div className="mt-4 pt-3.5 border-t border-white/[0.06] text-xs text-slate-500">
          {t('admin.stats.failuresDesc')}
        </div>
      </div>
    </div>
  );
};
