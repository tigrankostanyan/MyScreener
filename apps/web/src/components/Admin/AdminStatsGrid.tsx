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
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="bg-card border border-divider rounded-xl p-5">
        <div className="text-muted text-xs font-semibold mb-1">{t('admin.stats.totalAccounts')}</div>
        <div className="text-3xl font-black text-white font-mono">{stats.totalUsers}</div>
        <div className="mt-4 pt-3 border-t border-divider space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-muted">{t('admin.stats.freePlan')}</span>
            <span className="font-mono text-white font-bold">{stats.planDistribution?.FREE || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">{t('admin.stats.proPlan')}</span>
            <span className="font-mono text-accent font-bold">{stats.planDistribution?.PRO || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">{t('admin.stats.advancedPlan')}</span>
            <span className="font-mono text-[#3B82F6] font-bold">
              {stats.planDistribution?.ADVANCED || 0}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-card border border-divider rounded-xl p-5">
        <div className="text-muted text-xs font-semibold mb-1">{t('admin.stats.wsStreams')}</div>
        <div className="text-3xl font-black text-bid font-mono">{t('admin.stats.wsActive', { count: stats.activeWsClients })}</div>
        <div className="mt-4 pt-3 border-t border-divider text-xs text-muted">
          {t('admin.stats.wsDesc')}
        </div>
      </div>

      <div className="bg-card border border-divider rounded-xl p-5">
        <div className="text-muted text-xs font-semibold mb-1">{t('admin.stats.failures')}</div>
        <div className="text-3xl font-black text-ask font-mono">{stats.failedDeliveriesCount}</div>
        <div className="mt-4 pt-3 border-t border-divider text-xs text-muted">
          {t('admin.stats.failuresDesc')}
        </div>
      </div>
    </div>
  );
};
