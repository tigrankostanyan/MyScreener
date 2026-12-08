import { ExchangeId } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';
import { apiError, hmacSha256Hex } from './signing.js';

const BASE_URL = 'https://api.mexc.com';
const RECV_WINDOW_MS = 5000;

const STATUS_MAP: Record<string, OrderStatus> = {
  NEW: 'NEW',
  PARTIALLY_FILLED: 'PARTIALLY_FILLED',
  FILLED: 'FILLED',
  CANCELED: 'CANCELLED',
  CANCELLED: 'CANCELLED',
  REJECTED: 'REJECTED',
  EXPIRED: 'REJECTED',
};

export class MexcTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'MEXC';
  public readonly mode: TradingMode = 'LIVE';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string
  ) {}

  private async signed(
    method: 'GET' | 'POST' | 'DELETE',
    path: string,
    params: Record<string, string | undefined> = {}
  ): Promise<any> {
    const entries = Object.entries(params).filter(([, v]) => v !== undefined) as [string, string][];
    const query = new URLSearchParams({
      ...Object.fromEntries(entries),
      recvWindow: String(RECV_WINDOW_MS),
      timestamp: String(Date.now()),
    }).toString();
    const signature = hmacSha256Hex(this.apiSecret, query);

    const response = await fetch(`${BASE_URL}${path}?${query}&signature=${signature}`, {
      method,
      headers: { 'X-MEXC-APIKEY': this.apiKey, 'Content-Type': 'application/json' },
    });
    const body: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw apiError(`MEXC API error: ${body?.msg || `HTTP ${response.status}`}`, body?.code ?? response.status);
    }
    return body;
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    if (command.marketType === 'FUTURES') {
      throw apiError('MEXC futures trading is not supported yet', 'MARKET_TYPE_UNSUPPORTED');
    }
    const params: Record<string, string | undefined> = {
      symbol: command.symbol.toUpperCase(),
      side: command.side,
      type: command.type,
      quantity: String(command.quantity),
    };
    if (command.type === 'LIMIT') params.price = String(command.price);
    if (command.clientOrderId) params.newClientOrderId = command.clientOrderId;

    const result = await this.signed('POST', '/api/v3/order', params);
    const executedQty = Number(result.executedQty) || 0;
    const cumQuote = Number(result.cummulativeQuoteQty) || 0;
    const avgFillPrice = executedQty > 0 && cumQuote > 0 ? cumQuote / executedQty : undefined;

    return {
      status: STATUS_MAP[result.status] || 'NEW',
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice ? round(avgFillPrice) : undefined,
      exchangeOrderId: result.orderId ? String(result.orderId) : undefined,
    };
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    if (!command.exchangeOrderId) {
      throw apiError('MEXC cancellation requires an exchange order id');
    }
    const result = await this.signed('DELETE', '/api/v3/order', {
      symbol: command.symbol.toUpperCase(),
      orderId: command.exchangeOrderId,
    });
    return { status: STATUS_MAP[result.status] || 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const result = await this.signed('GET', '/api/v3/order', {
      symbol: query.symbol.toUpperCase(),
      orderId: query.exchangeOrderId,
    });

    const executedQty = Number(result.executedQty) || 0;
    const cumQuote = Number(result.cummulativeQuoteQty) || 0;
    const avgFillPrice = executedQty > 0 && cumQuote > 0 ? cumQuote / executedQty : undefined;

    return {
      status: STATUS_MAP[result.status] || 'NEW',
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice !== undefined && avgFillPrice > 0 ? round(avgFillPrice) : undefined,
    };
  }

  public async getBalances(): Promise<TradingBalance[]> {
    const result = await this.signed('GET', '/api/v3/account', {});
    const balances: any[] = Array.isArray(result.balances) ? result.balances : [];
    return balances
      .map((b) => {
        const free = Number(b.free) || 0;
        const locked = Number(b.locked) || 0;
        return { asset: String(b.asset), free: round(free), locked: round(locked), total: round(free + locked) };
      })
      .filter((b) => b.total > 0);
  }
}
