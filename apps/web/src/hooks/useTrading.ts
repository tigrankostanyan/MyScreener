'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  cancelTradingOrder,
  createTradingAccount,
  deleteTradingAccount,
  fetchTradingAccounts,
  fetchTradingBalances,
  fetchTradingOrders,
  placeTradingOrder,
} from '@/lib/api';
import type {
  CreateExchangeAccountInput,
  ExchangeAccount as TradingAccount,
  PlaceOrderInput,
  TradingBalance,
  TradingOrder,
} from '@/types/index';

const UPGRADE_ERROR_CODES = new Set([
  'PLAN_LIMIT_REACHED',
  'FEATURE_NOT_AVAILABLE',
  'EXCHANGE_NOT_ALLOWED',
]);

export interface UseTradingResult {
  accounts: TradingAccount[];
  orders: TradingOrder[];
  balancesByAccount: Record<string, TradingBalance[] | undefined>;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  notice: string | null;
  clearMessages: () => void;
  refreshAll: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  createAccount: (input: CreateExchangeAccountInput) => Promise<boolean>;
  removeAccount: (id: string) => Promise<boolean>;
  submitOrder: (input: PlaceOrderInput) => Promise<boolean>;
  cancelOrder: (id: string) => Promise<boolean>;
  loadBalances: (accountId: string, marketType?: 'SPOT' | 'FUTURES') => Promise<void>;
}

export function useTrading(enabled: boolean, onPlanLimit: (reason: string) => void): UseTradingResult {
  const [accounts, setAccounts] = useState<TradingAccount[]>([]);
  const [orders, setOrders] = useState<TradingOrder[]>([]);
  const [balancesByAccount, setBalancesByAccount] = useState<Record<string, TradingBalance[] | undefined>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onPlanLimitRef = useRef(onPlanLimit);
  useEffect(() => {
    onPlanLimitRef.current = onPlanLimit;
  }, [onPlanLimit]);

  const clearMessages = useCallback(() => {
    setError(null);
    setNotice(null);
  }, []);

  const handleError = useCallback((err: unknown, fallback: string) => {
    const message = err instanceof Error ? err.message : fallback;
    if (err instanceof ApiError && err.code && UPGRADE_ERROR_CODES.has(err.code)) {
      onPlanLimitRef.current(message);
    }
    setNotice(null);
    setError(message);
  }, []);

  const refreshAccounts = useCallback(async () => {
    setAccounts(await fetchTradingAccounts());
  }, []);

  const refreshOrders = useCallback(async () => {
    setOrders(await fetchTradingOrders({ limit: 100 }));
  }, []);

  const refreshAll = useCallback(async () => {
    setIsLoading(true);
    try {
      await Promise.all([refreshAccounts(), refreshOrders()]);
    } catch (err) {
      handleError(err, 'Failed to load trading data');
    } finally {
      setIsLoading(false);
    }
  }, [refreshAccounts, refreshOrders, handleError]);

  useEffect(() => {
    if (!enabled) return;
    refreshAll();
  }, [enabled, refreshAll]);

  const createAccount = useCallback(
    async (input: CreateExchangeAccountInput): Promise<boolean> => {
      setIsSubmitting(true);
      clearMessages();
      try {
        const account = await createTradingAccount(input);
        await refreshAccounts();
        setNotice(`Account for ${account.exchange} added (${account.mode} mode).`);
        return true;
      } catch (err) {
        handleError(err, 'Failed to add exchange account');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refreshAccounts, clearMessages, handleError],
  );

  const removeAccount = useCallback(
    async (id: string): Promise<boolean> => {
      setIsSubmitting(true);
      clearMessages();
      try {
        await deleteTradingAccount(id);
        await refreshAccounts();
        setNotice('Exchange account removed. Its order history is retained for audit.');
        return true;
      } catch (err) {
        handleError(err, 'Failed to remove exchange account');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refreshAccounts, clearMessages, handleError],
  );

  const submitOrder = useCallback(
    async (input: PlaceOrderInput): Promise<boolean> => {
      setIsSubmitting(true);
      clearMessages();
      try {
        const order = await placeTradingOrder(input);
        await refreshOrders();
        setNotice(`Order ${order.status} — ${order.side} ${order.quantity} ${order.symbol} (${order.mode}).`);
        return true;
      } catch (err) {
        handleError(err, 'Failed to place order');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refreshOrders, clearMessages, handleError],
  );

  const cancelOrder = useCallback(
    async (id: string): Promise<boolean> => {
      setIsSubmitting(true);
      clearMessages();
      try {
        await cancelTradingOrder(id);
        await refreshOrders();
        setNotice('Order cancelled.');
        return true;
      } catch (err) {
        handleError(err, 'Failed to cancel order');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [refreshOrders, clearMessages, handleError],
  );

  const loadBalances = useCallback(async (accountId: string, marketType: 'SPOT' | 'FUTURES' = 'SPOT') => {
    try {
      const balances = await fetchTradingBalances(accountId, marketType);
      setBalancesByAccount((prev) => ({ ...prev, [accountId]: balances }));
    } catch (err) {
      handleError(err, 'Failed to load balances');
    }
  }, [handleError]);

  return {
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
  };
}
