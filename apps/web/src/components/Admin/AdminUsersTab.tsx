'use client';

import React, { useState } from 'react';
import { Search } from 'lucide-react';
import type { AdminUserRow } from '@/lib/api';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n';

interface AdminUsersTabProps {
  users: AdminUserRow[];
  onPlanChange: (userId: string, newPlan: string) => void;
  onRoleChange: (userId: string, newRole: 'TRADER' | 'ADMIN' | 'USER') => void;
}

export const AdminUsersTab: React.FC<AdminUsersTabProps> = ({
  users,
  onPlanChange,
  onRoleChange,
}) => {
  const { t, tr } = useI18n();
  const [searchUser, setSearchUser] = useState('');

  const filteredUsers = users.filter(
    (u) =>
      (u.email?.toLowerCase() || '').includes(searchUser.toLowerCase()) ||
      (u.displayName?.toLowerCase() || '').includes(searchUser.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="relative w-72">
          <Search size={14} className="absolute left-3 top-2.5 text-muted" />
          <input
            type="text"
            placeholder={t('admin.users.searchPlaceholder')}
            value={searchUser}
            onChange={(e) => setSearchUser(e.target.value)}
            className="w-full bg-card border border-divider rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-muted/60 focus:outline-none focus:border-[#168FD6]"
          />
        </div>
        <div className="text-xs text-muted">
          {t('admin.users.totalAccounts')} <strong className="text-white">{users.length}</strong>
        </div>
      </div>

      <div className="bg-card border border-divider rounded-xl overflow-hidden shadow-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface border-b border-divider text-muted font-semibold">
            <tr>
              <th className="p-3">{t('admin.users.colUser')}</th>
              <th className="p-3">{t('admin.users.colRole')}</th>
              <th className="p-3">{t('admin.users.colTier')}</th>
              <th className="p-3">{t('admin.users.colStatus')}</th>
              <th className="p-3 text-right">{t('admin.users.colActions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider">
            {filteredUsers.map((u) => (
              <tr key={u.id} className="hover:bg-surface/50 transition">
                <td className="p-3">
                  <div className="font-bold text-main">{u.displayName}</div>
                  <div className="text-[11px] text-muted font-mono">{u.email}</div>
                  <div className="text-[9px] text-muted font-mono mt-0.5">{u.id}</div>
                </td>
                <td className="p-3">
                  <Select
                    value={u.role}
                    onChange={(val) => onRoleChange(u.id, val as 'TRADER' | 'ADMIN' | 'USER')}
                    options={[
                      { value: 'USER', label: 'USER' },
                      { value: 'TRADER', label: 'TRADER' },
                      { value: 'ADMIN', label: 'ADMIN' }
                    ]}
                    className="w-24"
                  />
                </td>
                <td className="p-3">
                  <Select
                    value={u.plan || 'FREE'}
                    onChange={(val) => onPlanChange(u.id, val)}
                    options={[
                      { value: 'FREE', label: 'FREE' },
                      { value: 'PRO', label: 'PRO ($49)' },
                      { value: 'ADVANCED', label: 'ADVANCED ($149)' }
                    ]}
                    className="w-36"
                  />
                </td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      u.status === 'active'
                        ? 'bg-bid/15 text-bid border border-[#0ECB81]/30'
                        : 'bg-panel text-muted'
                    }`}
                  >
                    {(u.status || 'active') === 'active' ? tr('active', 'активен') : u.status}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => onPlanChange(u.id, u.plan === 'ADVANCED' ? 'FREE' : 'ADVANCED')}
                    className="px-2.5 py-1 rounded bg-panel hover:bg-panel text-xs font-semibold text-main transition cursor-pointer"
                  >
                    {t('admin.users.toggleVip')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
