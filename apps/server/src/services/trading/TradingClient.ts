import { ExchangeId, MarketType } from '../../types/index.js';
import { OrderExecutionResult, OrderSide, OrderStatus, OrderType, TimeInForce, TradingBalance, TradingMode } from '../../types/trading.js';

export interface OrderCommand {
  symbol: string;
  marketType: MarketType;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  price?: number;
  timeInForce: TimeInForce;
  clientOrderId?: string;
}

export interface CancelCommand {
  symbol: string;
  marketType: MarketType;
  exchangeOrderId?: string;
}

export interface OrderStatusQuery {
  symbol: string;
  marketType: MarketType;
  exchangeOrderId?: string;
  clientOrderId?: string;
}

export interface OrderStatusResult {
  status: OrderStatus;
  filledQuantity: number;
  avgFillPrice?: number;
}

export interface TradingClient {
  readonly exchange: ExchangeId;
  readonly mode: TradingMode;
  placeOrder(command: OrderCommand): Promise<OrderExecutionResult>;
  cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }>;
  getBalances(marketType?: MarketType): Promise<TradingBalance[]>;
  getOrderStatus?(query: OrderStatusQuery): Promise<OrderStatusResult>;
  validateCredentials?(): Promise<{ ok: boolean; error?: string }>;
}

export function round(value: number, decimals = 8): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}
