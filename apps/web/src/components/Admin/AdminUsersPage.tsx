import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, RotateCw, Ban, CheckCircle2, Radio, Link2, ChevronDown, ChevronLeft, ChevronRight, Trash2, X, AlertTriangle } from 'lucide-react';
import {
  fetchAdminUsers,
  adminUpdateUserPlan,
  adminUpdateUserRole,
  adminUpdateUserStatus,
  adminBulkDeleteUsers,
} from '@/lib/api-admin';
import type { AdminUserRow } from '@/lib/api-admin';
import { useApp } from '@/providers/AppProviders';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { Modal } from '@/components/ui/Modal';
import { PageLoader } from '@/components/ui/PageLoader';

function formatRelativeTime(ts?: number): string {
  if (!ts) return 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export const AdminUsersPage: React.FC = () => {
  const { user: currentAdmin } = useApp();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'online' | 'paid' | 'suspended'>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmDeleteIds, setConfirmDeleteIds] = useState<string[] | null>(null);
  const [confirmDeleteText, setConfirmDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const headerCheckboxRef = useRef<HTMLInputElement>(null);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await fetchAdminUsers();
      setUsers(data);
      const validIds = new Set(data.map((u) => u.id));
      setSelectedIds((prev) => {
        if (prev.size === 0) return prev;
        const next = new Set<string>();
        prev.forEach((id) => {
          if (validIds.has(id)) next.add(id);
        });
        return next;
      });
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to load users.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === 'online' && !u.isOnline) return false;
      if (filter === 'paid' && u.plan === 'FREE') return false;
      if (filter === 'suspended' && u.status !== 'suspended') return false;
      if (!q) return true;
      return (
        (u.email || '').toLowerCase().includes(q) ||
        (u.displayName || '').toLowerCase().includes(q) ||
        (u.plan || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, filter]);

  useEffect(() => {
    setPage(1);
  }, [search, filter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const paginatedUsers = useMemo(
    () => filtered.slice(startIdx, startIdx + pageSize),
    [filtered, startIdx, pageSize],
  );

  const selectableFiltered = useMemo(
    () => filtered.filter((u) => u.id !== currentAdmin?.id),
    [filtered, currentAdmin?.id],
  );

  const selectablePageUsers = useMemo(
    () => paginatedUsers.filter((u) => u.id !== currentAdmin?.id),
    [paginatedUsers, currentAdmin?.id],
  );

  const selectedOnPageCount = useMemo(
    () => selectablePageUsers.filter((u) => selectedIds.has(u.id)).length,
    [selectablePageUsers, selectedIds],
  );

  const allPageSelected =
    selectablePageUsers.length > 0 && selectedOnPageCount === selectablePageUsers.length;
  const somePageSelected = selectedOnPageCount > 0 && !allPageSelected;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = somePageSelected;
    }
  }, [somePageSelected]);

  const toggleSelectOne = (userId: string) => {
    if (userId === currentAdmin?.id) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const toggleSelectPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        selectablePageUsers.forEach((u) => next.delete(u.id));
      } else {
        selectablePageUsers.forEach((u) => next.add(u.id));
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(selectableFiltered.map((u) => u.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const openDeleteConfirm = (ids: string[]) => {
    setConfirmDeleteText('');
    setConfirmDeleteIds(ids);
  };

  const closeDeleteConfirm = () => {
    if (deleting) return;
    setConfirmDeleteIds(null);
    setConfirmDeleteText('');
  };

  const isDeleteConfirmed = confirmDeleteText.trim().toUpperCase() === 'DELETE';

  const usersPendingDelete = useMemo(() => {
    if (!confirmDeleteIds || confirmDeleteIds.length === 0) return [];
    const byId = new Map(users.map((u) => [u.id, u]));
    return confirmDeleteIds.map((id) => byId.get(id)).filter((u): u is AdminUserRow => Boolean(u));
  }, [confirmDeleteIds, users]);

  const handleConfirmDelete = async () => {
    if (!confirmDeleteIds || confirmDeleteIds.length === 0 || !isDeleteConfirmed || deleting) return;
    try {
      setDeleting(true);
      const res = await adminBulkDeleteUsers(confirmDeleteIds);
      setConfirmDeleteIds(null);
      setConfirmDeleteText('');
      setSelectedIds((prev) => {
        const next = new Set(prev);
        confirmDeleteIds.forEach((id) => next.delete(id));
        return next;
      });
      setMessage({
        text:
          res.deletedCount === 1
            ? '1 user permanently deleted.'
            : `${res.deletedCount} users permanently deleted.`,
        type: 'success',
      });
      await loadUsers();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to delete users.', type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const pageNumbers = useMemo(() => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push('ellipsis');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  if (loading && users.length === 0) {
    return <PageLoader label="Loading users..." />;
  }

  const handlePlanChange = async (userId: string, plan: string) => {
    try {
      await adminUpdateUserPlan(userId, plan);
      setMessage({ text: `Plan updated to ${plan}.`, type: 'success' });
      loadUsers();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to update plan.', type: 'error' });
    }
  };

  const handleRoleChange = async (userId: string, role: 'USER' | 'TRADER' | 'ADMIN') => {
    try {
      await adminUpdateUserRole(userId, role);
      setMessage({ text: `Role updated to ${role}.`, type: 'success' });
      loadUsers();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to update role.', type: 'error' });
    }
  };

  const handleToggleStatus = async (u: AdminUserRow) => {
    const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
    try {
      await adminUpdateUserStatus(u.id, nextStatus);
      setMessage({
        text:
          nextStatus === 'suspended'
            ? `Access revoked for ${u.email}. Active sessions disconnected.`
            : `Access restored for ${u.email}.`,
        type: 'success',
      });
      loadUsers();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to update user status.', type: 'error' });
    }
  };

  const onlineCount = users.filter((u) => u.isOnline).length;
  const paidCount = users.filter((u) => u.plan !== 'FREE').length;
  const suspendedCount = users.filter((u) => u.status === 'suspended').length;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight">Users & Access Control</h2>
          <p className="text-sm text-slate-400 mt-1">
            Monitor live sessions, connected exchange accounts, revenue per user, and grant or revoke platform access.
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[13px] font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RotateCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {message && (
        <MessageBanner type={message.type} onDismiss={() => setMessage(null)}>
          {message.text}
        </MessageBanner>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-card border border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${users.length})` },
            { id: 'online', label: `Online (${onlineCount})` },
            { id: 'paid', label: `Paid Plans (${paidCount})` },
            { id: 'suspended', label: `Suspended (${suspendedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as any)}
              className={`h-9 px-3.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-white/[0.08] text-slate-100 font-semibold border border-white/[0.1]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search email, name, plan..."
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
          />
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-ask/10 border border-ask/25">
          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <span className="font-semibold text-slate-100 tabular-nums">
              {selectedIds.size} {selectedIds.size === 1 ? 'user' : 'users'} selected
            </span>
            {selectableFiltered.length > selectedIds.size && (
              <button
                type="button"
                onClick={selectAllFiltered}
                className="text-xs font-medium text-[#24C4E8] hover:underline cursor-pointer"
              >
                Select all {selectableFiltered.length} users
              </button>
            )}
            <button
              type="button"
              onClick={clearSelection}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X size={13} />
              <span>Clear</span>
            </button>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={() => openDeleteConfirm(Array.from(selectedIds))}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-ask hover:bg-ask/90 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 size={14} />
            <span>Delete Selected ({selectedIds.size})</span>
          </button>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-card border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-white/[0.02] text-slate-400 border-b border-white/[0.06] text-xs font-medium">
                <th className="py-3.5 pl-5 pr-2 w-10">
                  <input
                    ref={headerCheckboxRef}
                    type="checkbox"
                    checked={allPageSelected}
                    disabled={selectablePageUsers.length === 0}
                    onChange={toggleSelectPage}
                    aria-label="Select all users on this page"
                    className="w-4 h-4 rounded border-white/20 bg-[#0B0F17] accent-[#24C4E8] cursor-pointer disabled:opacity-40"
                  />
                </th>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Presence</th>
                <th className="py-3.5 px-4">Plan & Access</th>
                <th className="py-3.5 px-4">Accounts / Activity</th>
                <th className="py-3.5 px-4 text-right">Paid</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-5 text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {paginatedUsers.map((u) => {
                const isSelf = currentAdmin?.id === u.id;
                const isSuspended = u.status === 'suspended';
                const isSelected = selectedIds.has(u.id);
                return (
                  <tr
                    key={u.id}
                    className={`hover:bg-white/[0.025] transition-colors ${isSuspended ? 'opacity-65' : ''} ${
                      isSelected ? 'bg-[#24C4E8]/[0.05]' : ''
                    }`}
                  >
                    <td className="py-3.5 pl-5 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isSelf}
                        onChange={() => toggleSelectOne(u.id)}
                        aria-label={`Select ${u.email}`}
                        className="w-4 h-4 rounded border-white/20 bg-[#0B0F17] accent-[#24C4E8] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-100">{u.displayName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{u.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {u.isOnline ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-bid/12 text-bid font-medium text-xs">
                          <Radio size={11} className="animate-pulse" />
                          Online ({u.activeConnections || 1})
                        </span>
                      ) : (
                        <div className="text-slate-400 text-xs">
                          <div>Offline</div>
                          <div className="text-[11px] text-slate-500">
                            Seen {formatRelativeTime(u.lastActiveAt)}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="relative inline-flex items-center">
                        <select
                          value={u.plan}
                          onChange={(e) => handlePlanChange(u.id, e.target.value)}
                          className="h-9 appearance-none bg-[#0B0F17] border border-white/[0.08] rounded-lg pl-3 pr-8 text-xs font-mono text-slate-200 focus:outline-none focus:border-[#24C4E8]/60"
                        >
                          <option value="FREE">FREE</option>
                          <option value="PRO">PRO</option>
                          <option value="ADVANCED">ADVANCED</option>
                        </select>
                        <ChevronDown
                          size={14}
                          className="pointer-events-none absolute right-2.5 text-slate-400"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-slate-200 font-mono tabular-nums text-xs">
                        <Link2 size={12} className="text-slate-500" />
                        <span>{u.exchangeAccountsCount || 0} exchange</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {u.ordersCount || 0} orders
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-bid">
                      ${(u.totalPaidUsd || 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="relative inline-flex items-center">
                        <select
                          value={(u.role || 'USER').toUpperCase()}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as any)}
                          className="h-9 appearance-none bg-[#0B0F17] border border-white/[0.08] rounded-lg pl-3 pr-8 text-xs font-mono text-slate-200 disabled:opacity-50 focus:outline-none focus:border-[#24C4E8]/60"
                        >
                          <option value="USER">USER</option>
                          <option value="TRADER">TRADER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                        <ChevronDown
                          size={14}
                          className={`pointer-events-none absolute right-2.5 text-slate-400 ${isSelf ? 'opacity-50' : ''}`}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {isSelf ? (
                        <span className="text-xs text-slate-500 font-mono">Current Admin</span>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              isSuspended
                                ? 'bg-bid/12 text-bid border border-bid/25 hover:bg-bid/20'
                                : 'bg-ask/12 text-ask border border-ask/25 hover:bg-ask/20'
                            }`}
                          >
                            {isSuspended ? (
                              <>
                                <CheckCircle2 size={13} />
                                <span>Restore Access</span>
                              </>
                            ) : (
                              <>
                                <Ban size={13} />
                                <span>Revoke Access</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteConfirm([u.id])}
                            title={`Delete ${u.email}`}
                            aria-label={`Delete ${u.email}`}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-ask/20 text-slate-400 hover:text-ask border border-white/[0.08] hover:border-ask/30 transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 text-sm">
                    No users match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {filtered.length > 0 && (
          <div className="px-5 py-3.5 border-t border-white/[0.06] bg-white/[0.015] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span className="tabular-nums">
                Showing{' '}
                <span className="font-medium text-slate-200">{startIdx + 1}</span>
                –
                <span className="font-medium text-slate-200">
                  {Math.min(startIdx + pageSize, filtered.length)}
                </span>{' '}
                of <span className="font-medium text-slate-200">{filtered.length}</span> users
              </span>

              <div className="flex items-center gap-2">
                <span>Rows:</span>
                <div className="relative inline-flex items-center">
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="h-8 appearance-none bg-[#0B0F17] border border-white/[0.08] rounded-lg pl-2.5 pr-7 text-xs font-mono text-slate-200 focus:outline-none focus:border-[#24C4E8]/60"
                  >
                    {[10, 20, 50].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={13}
                    className="pointer-events-none absolute right-2 text-slate-400"
                  />
                </div>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-slate-300 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={14} />
                  <span className="hidden sm:inline">Prev</span>
                </button>

                {pageNumbers.map((item, idx) =>
                  item === 'ellipsis' ? (
                    <span key={`e-${idx}`} className="px-2 text-xs text-slate-500">
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      className={`min-w-8 h-8 px-2 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                        safePage === item
                          ? 'bg-[#168FD6] text-white border border-[#24C4E8]/40'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] border border-transparent'
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 px-2.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-slate-300 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(confirmDeleteIds && confirmDeleteIds.length > 0)}
        onClose={closeDeleteConfirm}
        title={
          confirmDeleteIds && confirmDeleteIds.length === 1
            ? 'Confirm User Deletion'
            : `Confirm Deletion of ${confirmDeleteIds?.length ?? 0} Users`
        }
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={closeDeleteConfirm}
              className="h-9 px-4 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!isDeleteConfirmed || deleting}
              onClick={handleConfirmDelete}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-ask hover:bg-ask/90 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 size={13} />
              <span>
                {deleting
                  ? 'Deleting...'
                  : confirmDeleteIds && confirmDeleteIds.length === 1
                    ? 'Delete User'
                    : `Delete ${confirmDeleteIds?.length ?? 0} Users`}
              </span>
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-ask/10 border border-ask/25">
            <span className="w-8 h-8 rounded-lg bg-ask/15 text-ask flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle size={16} />
            </span>
            <p className="text-xs text-slate-200 leading-relaxed">
              This action permanently deletes the selected{' '}
              {confirmDeleteIds && confirmDeleteIds.length === 1 ? 'account' : 'accounts'} and all
              associated sessions, watchlists, alerts, and settings. This cannot be undone.
            </p>
          </div>

          {usersPendingDelete.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-lg bg-[#0B0F17] border border-white/[0.08] divide-y divide-white/[0.05]">
              {usersPendingDelete.map((u) => (
                <div key={u.id} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-200 truncate">{u.displayName}</span>
                  <span className="font-mono text-slate-400 truncate">{u.email}</span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="admin-delete-confirm-input" className="block text-xs text-slate-300">
              Type <span className="font-mono font-bold text-ask">DELETE</span> to confirm:
            </label>
            <input
              id="admin-delete-confirm-input"
              type="text"
              autoFocus
              value={confirmDeleteText}
              onChange={(e) => setConfirmDeleteText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && isDeleteConfirmed && !deleting) {
                  e.preventDefault();
                  handleConfirmDelete();
                }
              }}
              placeholder="DELETE"
              disabled={deleting}
              className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.1] text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-ask focus:ring-2 focus:ring-ask/20 disabled:opacity-50"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
