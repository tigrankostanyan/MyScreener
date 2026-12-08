'use client';

import React, { useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import type {
  CreateExchangeAccountInput,
  ExchangeAccount as TradingAccount,
  TradingBalance,
} from '@/types/index';
import { Card } from '@/components/ui/Card';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';
import { TradingAccountRow } from './TradingAccountRow';
import { AddTradingAccountModal } from './AddTradingAccountModal';

interface TradingAccountManagerProps {
  accounts: TradingAccount[];
  balancesByAccount: Record<string, TradingBalance[] | undefined>;
  isSubmitting: boolean;
  onCreate: (input: CreateExchangeAccountInput) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
  onLoadBalances: (accountId: string, marketType?: 'SPOT' | 'FUTURES') => Promise<void>;
  onToggleStatus: (id: string, status: 'ACTIVE' | 'DISABLED') => Promise<boolean>;
  onValidate: (id: string) => Promise<{ ok: boolean; error?: string }>;
}

export const TradingAccountManager: React.FC<TradingAccountManagerProps> = ({
  accounts,
  balancesByAccount,
  isSubmitting,
  onCreate,
  onRemove,
  onLoadBalances,
  onToggleStatus,
  onValidate,
}) => {
  const { t } = useI18n();
  const [modalOpen, setModalOpen] = useState(false);
  const [balanceMarket, setBalanceMarket] = useState<Record<string, 'SPOT' | 'FUTURES'>>({});

  return (
    <Card variant="panel" className="overflow-hidden">
      <SectionHeader
        variant="panel"
        icon={<Wallet size={15} className="text-[#24C4E8]" />}
        title={t('trading.accounts.title')}
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="px-2.5 py-1.5 rounded-lg bg-[#168FD6] hover:bg-[#1C9AE5] text-white font-bold flex items-center space-x-1 transition active:scale-95 cursor-pointer"
          >
            <Plus size={13} className="text-white" />
            <span>{t('trading.accounts.add')}</span>
          </button>
        }
      />

      {accounts.length === 0 ? (
        <EmptyState
          icon={<Wallet size={28} />}
          title={t('trading.accounts.emptyTitle')}
          message={t('trading.accounts.emptyMessage')}
        />
      ) : (
        <div className="divide-y divide-divider">
          {accounts.map((account) => {
            const selectedMarket = balanceMarket[account.id] || 'SPOT';
            return (
              <TradingAccountRow
                key={account.id}
                account={account}
                balances={balancesByAccount[account.id]}
                selectedMarket={selectedMarket}
                isSubmitting={isSubmitting}
                onChangeMarket={(market) =>
                  setBalanceMarket((prev) => ({ ...prev, [account.id]: market }))
                }
                onLoadBalances={() => onLoadBalances(account.id, selectedMarket)}
                onToggleStatus={(status) => onToggleStatus(account.id, status)}
                onRemove={() => onRemove(account.id)}
                onValidate={() => onValidate(account.id)}
              />
            );
          })}
        </div>
      )}

      <AddTradingAccountModal
        open={modalOpen}
        isSubmitting={isSubmitting}
        onClose={() => setModalOpen(false)}
        onCreate={onCreate}
      />
    </Card>
  );
};
