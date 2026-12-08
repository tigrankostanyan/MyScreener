import React, { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  Users,
  Activity,
  DollarSign,
  ReceiptText,
  Radio,
  Ban,
  RotateCw,
  ArrowRight,
  Globe,
  Sparkles,
  CreditCard,
} from 'lucide-react';
import { fetchAdminStats, fetchAdminUsers } from '@/lib/api-admin';
import type { AdminStats, AdminUserRow } from '@/lib/api-admin';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';

export const AdminOverviewPage: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [s, u] = await Promise.all([fetchAdminStats(), fetchAdminUsers()]);
      setStats(s);
      setUsers(u);
    } catch (err: any) {
      setError(err?.message || 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !stats) {
    return <PageLoader label="Loading overview..." />;
  }

  const onlineUsers = users.filter((u) => u.isOnline);
  const topPayers = [...users]
    .filter((u) => (u.totalPaidUsd || 0) > 0)
    .sort((a, b) => (b.totalPaidUsd || 0) - (a.totalPaidUsd || 0))
    .slice(0, 5);

  const totalPlanUsers =
    (stats?.planDistribution?.FREE || 0) +
    (stats?.planDistribution?.PRO || 0) +
    (stats?.planDistribution?.ADVANCED || 0) || 1;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight">Platform Command Center</h2>
          <p className="text-sm text-slate-400 mt-1">
            Live user activity, subscription revenue, and site management at a glance.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[13px] font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RotateCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <MessageBanner type="error" onDismiss={() => setError(null)}>
          {error}
        </MessageBanner>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 rounded-xl bg-card border border-white/[0.06] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-slate-400">Online Right Now</span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-bid/10 text-bid text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-bid animate-pulse" />
              LIVE
            </span>
          </div>
          <div className="mt-4 text-3xl font-semibold tracking-tight font-mono tabular-nums text-slate-100">
            {stats?.onlineUsersCount ?? '—'}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {stats?.activeWsClients ?? 0} active SSE streams · {stats?.activeLast24hCount ?? 0} active 24h
          </div>
        </div>

        <div className="p-6 rounded-xl bg-card border border-white/[0.06] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-slate-400">Total Revenue</span>
            <span className="w-8 h-8 rounded-lg bg-bid/10 flex items-center justify-center text-bid/90">
              <DollarSign size={16} />
            </span>
          </div>
          <div className="mt-4 text-3xl font-semibold tracking-tight font-mono tabular-nums text-bid">
            ${(stats?.totalRevenueUsd ?? 0).toLocaleString()}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            Est. MRR: ${(stats?.monthlyRecurringEstimateUsd ?? 0).toLocaleString()}/mo
          </div>
        </div>

        <div className="p-6 rounded-xl bg-card border border-white/[0.06] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-slate-400">Registered Accounts</span>
            <span className="w-8 h-8 rounded-lg bg-[#24C4E8]/10 flex items-center justify-center text-[#24C4E8]/90">
              <Users size={16} />
            </span>
          </div>
          <div className="mt-4 text-3xl font-semibold tracking-tight font-mono tabular-nums text-slate-100">
            {stats?.totalUsers ?? '—'}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center gap-2.5 tabular-nums">
            <span>{(stats?.planDistribution?.PRO || 0) + (stats?.planDistribution?.ADVANCED || 0)} paid</span>
            {(stats?.suspendedUsersCount || 0) > 0 && (
              <span className="text-ask flex items-center gap-1">
                <Ban size={12} /> {stats?.suspendedUsersCount} suspended
              </span>
            )}
          </div>
        </div>

        <div className="p-6 rounded-xl bg-card border border-white/[0.06] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-slate-400">Pending Receipts</span>
            <span className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400/90">
              <ReceiptText size={16} />
            </span>
          </div>
          <div className="mt-4 text-3xl font-semibold tracking-tight font-mono tabular-nums text-amber-400">
            {stats?.pendingReceiptsCount ?? '—'}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between tabular-nums">
            <span>{stats?.approvedReceiptsCount ?? 0} approved total</span>
            <Link to="/admin/payments" className="text-[#24C4E8] hover:text-[#38BDF8] font-medium transition-colors">
              Review →
            </Link>
          </div>
        </div>
      </div>

      {/* Plan Distribution & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-xl bg-card border border-white/[0.06] space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-slate-100 flex items-center gap-2.5">
              <Activity size={16} className="text-[#24C4E8]" />
              Plan Distribution
            </h3>
            <Link to="/admin/plans" className="text-[13px] font-medium text-[#24C4E8] hover:text-[#38BDF8] transition-colors">
              Configure Plans →
            </Link>
          </div>

          <div className="space-y-4">
            {(['FREE', 'PRO', 'ADVANCED'] as const).map((planKey) => {
              const count = stats?.planDistribution?.[planKey] || 0;
              const pct = Math.round((count / totalPlanUsers) * 100);
              const barColor =
                planKey === 'ADVANCED'
                  ? 'bg-purple-500'
                  : planKey === 'PRO'
                    ? 'bg-[#24C4E8]'
                    : 'bg-slate-500';
              return (
                <div key={planKey} className="space-y-2">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-slate-200">{planKey}</span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {count} users ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <div className={`h-full rounded-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 rounded-xl bg-card border border-white/[0.06] space-y-4">
          <h3 className="text-[15px] font-semibold text-slate-100">Quick Management</h3>
          <div className="space-y-2.5">
            {[
              { to: '/admin/pages/site', label: 'Edit Site Name & Logo', icon: Globe, color: 'text-[#24C4E8]' },
              { to: '/admin/pages/hero', label: 'Edit Home Hero & Image', icon: Sparkles, color: 'text-amber-400' },
              { to: '/admin/plans', label: 'Manage Plans & Pricing', icon: CreditCard, color: 'text-bid' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] transition-colors"
                >
                  <span className="flex items-center gap-3 text-[13px] font-medium text-slate-200">
                    <Icon size={16} className={item.color} />
                    {item.label}
                  </span>
                  <ArrowRight size={15} className="text-slate-500" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Online Users & Top Paying Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-card border border-white/[0.06] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-slate-100 flex items-center gap-2.5">
              <Radio size={16} className="text-bid" />
              Currently Online ({onlineUsers.length})
            </h3>
            <Link to="/admin/users" className="text-[13px] font-medium text-[#24C4E8] hover:text-[#38BDF8] transition-colors">
              All Users →
            </Link>
          </div>

          {onlineUsers.length === 0 ? (
            <p className="text-[13px] text-slate-500 py-8 text-center">
              No active trader streams connected at this moment.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {onlineUsers.slice(0, 6).map((u) => (
                <div key={u.id} className="py-3 flex items-center justify-between gap-3 text-[13px]">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-bid shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">{u.displayName}</div>
                      <div className="text-xs text-slate-500 truncate">{u.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.07] font-mono text-[11px] text-[#24C4E8]">
                      {u.plan}
                    </span>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {u.activeConnections || 1} conn
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-xl bg-card border border-white/[0.06] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-slate-100 flex items-center gap-2.5">
              <DollarSign size={16} className="text-bid" />
              Top Paying Accounts
            </h3>
            <Link to="/admin/payments" className="text-[13px] font-medium text-[#24C4E8] hover:text-[#38BDF8] transition-colors">
              All Payments →
            </Link>
          </div>

          {topPayers.length === 0 ? (
            <p className="text-[13px] text-slate-500 py-8 text-center">
              No approved payments recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {topPayers.map((u) => (
                <div key={u.id} className="py-3 flex items-center justify-between gap-3 text-[13px]">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-100 truncate">{u.displayName}</div>
                    <div className="text-xs text-slate-500 truncate">{u.email}</div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.07] font-mono text-[11px] text-slate-300">
                      {u.plan}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-bid">
                      ${(u.totalPaidUsd || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
