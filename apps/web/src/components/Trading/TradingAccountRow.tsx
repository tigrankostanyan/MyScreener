import React from 'react';
import { Trash2, RefreshCw, Power, ShieldCheck } from 'lucide-react';
import type { ExchangeAccount as TradingAccount, TradingBalance } from '@/types/index';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { formatAmount, formatTime } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n';

interface TradingAccountRowProps {
  account: TradingAccount;
  balances?: TradingBalance[];
  selectedMarket: 'SPOT' | 'FUTURES';
  isSubmitting: boolean;
  onChangeMarket: (market: 'SPOT' | 'FUTURES') => void;
  onLoadBalances: () => void;
  onToggleStatus: (status: 'ACTIVE' | 'DISABLED') => void;
  onRemove: () => void;
  onValidate: () => void;
}

export const TradingAccountRow: React.FC<TradingAccountRowProps> = ({
  account,
  balances,
  selectedMarket,
  isSubmitting,
  onChangeMarket,
  onLoadBalances,
  onToggleStatus,
  onRemove,
  onValidate,
}) => {
  const { t } = useI18n();

  return (
    <div className="p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 min-w-0">
          <span className="font-bold text-white text-xs font-mono truncate">
            {EXCHANGE_LABELS[account.exchange] || account.exchange}
          </span>
          <Badge tone={account.mode === 'LIVE' ? 'red' : 'blue'}>
            {t(`trading.mode.${account.mode}` as const)}
          </Badge>
          {account.status !== 'ACTIVE' && (
            <Badge tone="yellow">
              {account.status === 'DISABLED' ? t('trading.accounts.status.DISABLED') : account.status}
            </Badge>
          )}
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => onToggleStatus(account.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE')}
            disabled={isSubmitting}
            className={`p-1 transition disabled:opacity-40 ${
              account.status === 'ACTIVE' ? 'text-muted hover:text-amber-400' : 'text-amber-400 hover:text-bid'
            }`}
            title={
              account.status === 'ACTIVE'
                ? t('trading.accounts.disableTitle')
                : t('trading.accounts.enableTitle')
            }
          >
            <Power size={14} />
          </button>
          <button
            onClick={onRemove}
            disabled={isSubmitting}
            className="text-muted hover:text-ask p-1 transition disabled:opacity-40"
            title={t('trading.accounts.removeTitle')}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {account.label && <div className="text-[11px] text-muted">{account.label}</div>}

      <div className="flex items-center space-x-3 flex-wrap">
        <button
          onClick={onLoadBalances}
          disabled={isSubmitting}
          className="flex items-center space-x-1.5 text-[11px] text-[#24C4E8] hover:text-white transition disabled:opacity-40 cursor-pointer"
        >
          <RefreshCw size={11} />
          <span>
            {balances === undefined ? t('trading.accounts.loadBalances') : t('trading.accounts.refreshBalances')}
          </span>
        </button>

        <Select
          value={selectedMarket}
          onChange={(val) => onChangeMarket(val as 'SPOT' | 'FUTURES')}
          options={[
            { value: 'SPOT', label: t('trading.market.SPOT') },
            { value: 'FUTURES', label: t('trading.market.FUTURES') },
          ]}
          className="w-24"
        />

        {account.mode === 'LIVE' && (
          <button
            onClick={onValidate}
            disabled={isSubmitting}
            className="flex items-center space-x-1 text-[11px] text-muted hover:text-bid transition disabled:opacity-40 cursor-pointer"
            title={t('trading.accounts.validateTitle')}
          >
            <ShieldCheck size={11} />
            <span>{t('trading.accounts.test')}</span>
          </button>
        )}
      </div>

      {account.mode === 'LIVE' && (
        <div className="text-[10px] text-muted font-mono">
          {account.lastValidatedAt
            ? t('trading.accounts.verifiedAt', { time: formatTime(account.lastValidatedAt) })
            : t('trading.accounts.notVerified')}
        </div>
      )}

      {balances !== undefined && (
        <div className="pt-1 space-y-0.5">
          {balances.length === 0 ? (
            <div className="text-[11px] text-muted">
              {account.mode === 'PAPER'
                ? t('trading.accounts.paperNoFunds')
                : t('trading.accounts.noNonZeroBalances')}
            </div>
          ) : (
            balances.slice(0, 6).map((b) => (
              <div key={b.asset} className="flex justify-between font-mono text-[11px]">
                <span className="text-muted">{b.asset}</span>
                <span className="text-main">{formatAmount(b.total, 6)}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
