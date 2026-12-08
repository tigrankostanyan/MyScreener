'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Wallet, RefreshCw } from 'lucide-react';
import { useApp, useRealtimeData } from '@/providers/AppProviders';
import { useTrading } from '@/hooks/useTrading';
import { fetchBillingOverview, setTradingAccountStatus, refreshTradingOrder, validateTradingAccount } from '@/lib/api';
import type { PlaceOrderInput } from '@/types/index';
import { formatAmount } from '@/lib/format';
import { PageHeader } from '@/components/ui/PageHeader';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { TradingAccountManager } from '@/components/Trading/TradingAccountManager';
import { OrderTicket, TradingRiskInfo } from '@/components/Trading/OrderTicket';
import { OrdersTable } from '@/components/Trading/OrdersTable';
import { useI18n } from '@/i18n';

export function TradingTerminal() {
  const { t } = useI18n();
  const { openPricing } = useApp();
  const { tickers } = useRealtimeData();

  const onPlanLimit = useCallback(
    (reason: string) => openPricing('PRO', reason),
    [openPricing],
  );

  const {
    accounts,
    orders,
    balancesByAccount,
    isLoading,
    isSubmitting,
    error,
    notice,
    clearMessages,
    refreshAll,
    refreshOrders,
    createAccount,
    removeAccount,
    submitOrder,
    cancelOrder,
    loadBalances,
  } = useTrading(true, onPlanLimit);

  const [risk, setRisk] = useState<TradingRiskInfo | null>(null);
  const [validateResult, setValidateResult] = useState<{ ok: boolean; message: string } | null>(null);

  const refreshRisk = useCallback(async () => {
    try {
      const overview = await fetchBillingOverview();
      const usage = overview?.usage;
      if (usage) {
        setRisk({
          maxOrderNotionalUsd: usage.maxOrderNotionalUsd,
          maxDailyNotionalUsd: usage.maxDailyNotionalUsd,
          dailyNotionalUsd: usage.dailyNotionalUsd,
          tradingHalted: usage.tradingHalted,
        });
      }
    } catch {
    }
  }, []);

  useEffect(() => {
    refreshRisk();
  }, [refreshRisk]);

  const handleRefresh = useCallback(async () => {
    await refreshAll();
    await refreshRisk();
  }, [refreshAll, refreshRisk]);

  const handleSubmitOrder = useCallback(
    async (input: PlaceOrderInput): Promise<boolean> => {
      const ok = await submitOrder(input);
      if (ok) await refreshRisk();
      return ok;
    },
    [submitOrder, refreshRisk],
  );

  const handleToggleStatus = useCallback(
    async (id: string, status: 'ACTIVE' | 'DISABLED'): Promise<boolean> => {
      try {
        await setTradingAccountStatus(id, status);
        await refreshAll();
        return true;
      } catch {
        return false;
      }
    },
    [refreshAll],
  );

  const handleRefreshOrder = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await refreshTradingOrder(id);
        await refreshOrders();
        return true;
      } catch {
        return false;
      }
    },
    [refreshOrders],
  );

  const handleValidate = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const result = await validateTradingAccount(id);
        await refreshAll();
        setValidateResult(
          result.ok
            ? { ok: true, message: t('trading.credentialsVerified') }
            : { ok: false, message: result.error || t('trading.credentialsFailed') },
        );
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : t('trading.credentialsFailed');
        setValidateResult({ ok: false, message });
        return { ok: false, error: message };
      }
    },
    [refreshAll, t],
  );

  const openOrders = orders.filter((o) => o.status === 'NEW' || o.status === 'PARTIALLY_FILLED').length;
  const filledToday = orders.filter((o) => o.status === 'FILLED').length;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary select-none text-xs">
      <PageHeader
        icon={<Wallet size={20} />}
        title={t('trading.title')}
        subtitle={t('trading.subtitle', { accounts: accounts.length, open: openOrders, filled: filledToday })}
        actions={
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-divider text-muted hover:text-main transition disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span>{t('trading.refresh')}</span>
          </button>
        }
      />

      {risk?.tradingHalted && (
        <MessageBanner type="error">
          {t('trading.haltedBanner')}
        </MessageBanner>
      )}
      {error && <MessageBanner type="error" onDismiss={clearMessages}>{error}</MessageBanner>}
      {notice && <MessageBanner type="success" onDismiss={clearMessages}>{notice}</MessageBanner>}
      {validateResult && (
        <MessageBanner
          type={validateResult.ok ? 'success' : 'error'}
          onDismiss={() => setValidateResult(null)}
        >
          {validateResult.message}
        </MessageBanner>
      )}

      <div className="flex-1 overflow-auto min-h-0 p-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 xl:col-span-4 space-y-4">
            <OrderTicket
              accounts={accounts}
              lastPrices={tickers}
              isSubmitting={isSubmitting}
              risk={risk}
              onSubmit={handleSubmitOrder}
            />
            <TradingAccountManager
              accounts={accounts}
              balancesByAccount={balancesByAccount}
              isSubmitting={isSubmitting}
              onCreate={createAccount}
              onRemove={removeAccount}
              onLoadBalances={loadBalances}
              onToggleStatus={handleToggleStatus}
              onValidate={handleValidate}
            />
          </div>

          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <OrdersTable
              orders={orders}
              isSubmitting={isSubmitting}
              onCancel={cancelOrder}
              onRefresh={refreshOrders}
              onRefreshOrder={handleRefreshOrder}
            />
          </div>
        </div>

        {accounts.length > 0 && (
          <div className="mt-4 text-[10px] text-muted font-mono">
            {t('trading.paperSlippageNote')}{' '}
            {formatAmount(orders.reduce((sum, o) => sum + o.filledQuantity, 0), 8)}
          </div>
        )}
      </div>
    </div>
  );
}
