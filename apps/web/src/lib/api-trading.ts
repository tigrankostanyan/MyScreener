import type {
  CreateExchangeAccountInput,
  ExchangeAccount as TradingAccount,
  PlaceOrderInput,
  TradingBalance,
  TradingOrder,
} from '@/types/index';
import { authFetch, safeFetch } from './api-core';

export async function fetchTradingAccounts(): Promise<TradingAccount[]> {
  return safeFetch<TradingAccount[]>('/api/trading/accounts', undefined, []);
}

export async function createTradingAccount(input: CreateExchangeAccountInput): Promise<TradingAccount> {
  return authFetch<TradingAccount>('/api/trading/accounts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteTradingAccount(id: string): Promise<void> {
  await authFetch(`/api/trading/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function setTradingAccountStatus(
  id: string,
  status: 'ACTIVE' | 'DISABLED',
): Promise<TradingAccount> {
  return authFetch<TradingAccount>(`/api/trading/accounts/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    body: JSON.stringify({ status }),
  });
}

export async function fetchTradingBalances(
  accountId: string,
  marketType: 'SPOT' | 'FUTURES' = 'SPOT',
): Promise<TradingBalance[]> {
  return safeFetch<TradingBalance[]>(
    `/api/trading/accounts/${encodeURIComponent(accountId)}/balances?marketType=${marketType}`,
    undefined,
    [],
  );
}

export async function validateTradingAccount(
  id: string,
): Promise<{ ok: boolean; error?: string; validatedAt?: number }> {
  return authFetch<{ ok: boolean; error?: string; validatedAt?: number }>(
    `/api/trading/accounts/${encodeURIComponent(id)}/validate`,
    { method: 'POST' },
  );
}

export interface TradingOrderQuery {
  accountId?: string;
  status?: string;
  limit?: number;
}

export async function fetchTradingOrders(query: TradingOrderQuery = {}): Promise<TradingOrder[]> {
  const params = new URLSearchParams();
  if (query.accountId) params.set('accountId', query.accountId);
  if (query.status) params.set('status', query.status);
  if (query.limit) params.set('limit', String(query.limit));
  const qs = params.toString();
  const res = await safeFetch<{ count: number; data: TradingOrder[] }>(
    `/api/trading/orders${qs ? `?${qs}` : ''}`,
    undefined,
    { count: 0, data: [] },
  );
  return res?.data || [];
}

export async function placeTradingOrder(input: PlaceOrderInput): Promise<TradingOrder> {
  return authFetch<TradingOrder>('/api/trading/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function cancelTradingOrder(id: string): Promise<TradingOrder> {
  return authFetch<TradingOrder>(`/api/trading/orders/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
  });
}

export async function refreshTradingOrder(id: string): Promise<TradingOrder> {
  return authFetch<TradingOrder>(`/api/trading/orders/${encodeURIComponent(id)}/refresh`, {
    method: 'POST',
  });
}
