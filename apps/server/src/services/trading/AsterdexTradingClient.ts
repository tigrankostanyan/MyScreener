import { ExchangeId } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';
import { apiError, hmacSha256Hex } from './signing.js';

const BASE_URL = 'https://fapi.asterdex.com';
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

export class AsterdexTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'ASTERDEX';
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
      headers: { 'X-MBX-APIKEY': this.apiKey, 'Content-Type': 'application/json' },
    });
    const body: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw apiError(`AsterDEX API error: ${body?.msg || `HTTP ${response.status}`}`, body?.code ?? response.status);
    }
    return body;
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    if (command.marketType === 'SPOT') {
      throw apiError('AsterDEX spot trading is not supported — use FUTURES', 'MARKET_TYPE_UNSUPPORTED');
    }
    const params: Record<string, string | undefined> = {
      symbol: command.symbol.toUpperCase(),
      side: command.side,
      type: command.type,
      quantity: String(command.quantity),
    };
    if (command.type === 'LIMIT') {
      params.price = String(command.price);
      params.timeInForce = command.timeInForce === 'POST_ONLY' ? 'GTX' : command.timeInForce;
    }

    const result = await this.signed('POST', '/fapi/v1/order', params);
    const executedQty = Number(result.executedQty) || 0;
    const avgFillPrice = Number(result.avgPrice) > 0 ? Number(result.avgPrice) : undefined;

    return {
      status: STATUS_MAP[result.status] || 'NEW',
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice ? round(avgFillPrice) : undefined,
      exchangeOrderId: result.orderId ? String(result.orderId) : undefined,
    };
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    if (!command.exchangeOrderId) {
      throw apiError('AsterDEX cancellation requires an exchange order id');
    }
    const result = await this.signed('DELETE', '/fapi/v1/order', {
      symbol: command.symbol.toUpperCase(),
      orderId: command.exchangeOrderId,
    });
    return { status: STATUS_MAP[result.status] || 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const result = await this.signed('GET', '/fapi/v1/order', {
      symbol: query.symbol.toUpperCase(),
      orderId: query.exchangeOrderId,
    });

    const avg = Number(result.avgPrice);
    return {
      status: STATUS_MAP[result.status] || 'NEW',
      filledQuantity: round(Number(result.executedQty) || 0),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : undefined,
    };
  }

  public async getBalances(): Promise<TradingBalance[]> {
    const result = await this.signed('GET', '/fapi/v2/balance', {});
    const balances: any[] = Array.isArray(result) ? result : [];
    return balances
      .map((b) => {
        const total = Number(b.balance) || 0;
        const free = Number(b.availableBalance) || 0;
        return { asset: String(b.asset), free: round(free), locked: round(total - free), total: round(total) };
      })
      .filter((b) => b.total > 0);
  }
}
