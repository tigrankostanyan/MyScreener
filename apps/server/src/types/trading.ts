import { ExchangeId, MarketType } from './index.js';

export type TradingMode = 'PAPER' | 'LIVE';
export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT';
export type TimeInForce = 'GTC' | 'IOC' | 'FOK' | 'POST_ONLY';
export type OrderStatus = 'NEW' | 'PARTIALLY_FILLED' | 'FILLED' | 'CANCELLED' | 'REJECTED';
export type ExchangeAccountStatus = 'ACTIVE' | 'DISABLED' | 'ERROR';

export interface ExchangeAccount {
  id: string;
  userId: string;
  exchange: ExchangeId;
  label?: string;
  mode: TradingMode;
  status: ExchangeAccountStatus;
  lastValidatedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface CreateExchangeAccountInput {
  exchange: ExchangeId;
  label?: string;
  apiKey: string;
  apiSecret: string;
  passphrase?: string;
  mode?: TradingMode;
}

export interface TradingOrder {
  id: string;
  userId: string;
  accountId: string;
  exchange: ExchangeId;
  marketType: MarketType;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  timeInForce: TimeInForce;
  quantity: number;
  price?: number;
  status: OrderStatus;
  mode: TradingMode;
  filledQuantity: number;
  avgFillPrice?: number;
  clientOrderId?: string;
  exchangeOrderId?: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PlaceOrderInput {
  accountId: string;
  symbol: string;
  marketType: MarketType;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  price?: number;
  timeInForce?: TimeInForce;
  clientOrderId?: string;
}

export interface TradingBalance {
  asset: string;
  free: number;
  locked: number;
  total: number;
}

export interface OrderExecutionResult {
  status: OrderStatus;
  filledQuantity: number;
  avgFillPrice?: number;
  exchangeOrderId?: string;
  error?: string;
}
