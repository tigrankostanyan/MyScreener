import { ExchangeId } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';
import { apiError, gateSignature } from './signing.js';
import { toUnderscoreSymbol } from './symbols.js';

const BASE_URL = 'https://api.gateio.ws';
const SPOT_ORDERS_PATH = '/api/v4/spot/orders';
const SPOT_ACCOUNTS_PATH = '/api/v4/spot/accounts';

function gateTimeInForce(command: OrderCommand): string {
  if (command.type === 'MARKET') return 'ioc';
  if (command.timeInForce === 'POST_ONLY') return 'poc';
  if (command.timeInForce === 'GTC') return 'gtc';
  return 'ioc';
}

export class GateTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'GATE';
  public readonly mode: TradingMode = 'LIVE';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string
  ) {}

  private async request(
    method: 'GET' | 'POST' | 'DELETE',
    path: string,
    query: Record<string, string> = {},
    body?: unknown
  ): Promise<any> {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const queryString = new URLSearchParams(query).toString();
    const bodyString = body ? JSON.stringify(body) : '';
    const signature = gateSignature(this.apiSecret, method, path, queryString, bodyString, timestamp);

    const response = await fetch(`${BASE_URL}${path}${queryString ? `?${queryString}` : ''}`, {
      method,
      headers: {
        KEY: this.apiKey,
        SIGN: signature,
        Timestamp: timestamp,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: bodyString || undefined,
    });
    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw apiError(`Gate.io API error: ${payload?.message || payload?.label || `HTTP ${response.status}`}`, payload?.label ?? response.status);
    }
    return payload;
  }

  private mapOrder(order: any): OrderExecutionResult {
    const filled = Number(order?.filled_total) || 0;
    let status: OrderStatus = 'NEW';
    if (order?.status === 'cancelled') status = 'CANCELLED';
    else if (order?.status === 'closed') status = 'FILLED';
    else if (filled > 0) status = 'PARTIALLY_FILLED';

    const avg = Number(order?.avg_deal_price);
    return {
      status,
      filledQuantity: round(filled),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : undefined,
      exchangeOrderId: order?.id ? String(order.id) : undefined,
    };
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    if (command.marketType === 'FUTURES') {
      throw apiError('Gate.io futures trading is not supported yet', 'MARKET_TYPE_UNSUPPORTED');
    }
    const body: Record<string, string> = {
      currency_pair: toUnderscoreSymbol(command.symbol),
      account: 'spot',
      type: command.type === 'MARKET' ? 'market' : 'limit',
      side: command.side.toLowerCase(),
      amount: String(command.quantity),
      time_in_force: gateTimeInForce(command),
    };
    if (command.type === 'LIMIT') body.price = String(command.price);
    if (command.clientOrderId) body.text = command.clientOrderId;

    const order = await this.request('POST', SPOT_ORDERS_PATH, {}, body);
    return this.mapOrder(order);
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    if (!command.exchangeOrderId) {
      throw apiError('Gate.io cancellation requires an exchange order id');
    }
    await this.request('DELETE', `${SPOT_ORDERS_PATH}/${command.exchangeOrderId}`, {
      currency_pair: toUnderscoreSymbol(command.symbol),
    });
    return { status: 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const order = await this.request('GET', `${SPOT_ORDERS_PATH}/${query.exchangeOrderId}`, {
      currency_pair: toUnderscoreSymbol(query.symbol),
    });
    const mapped = this.mapOrder(order);
    return {
      status: mapped.status,
      filledQuantity: mapped.filledQuantity,
      avgFillPrice: mapped.avgFillPrice,
    };
  }

  public async getBalances(): Promise<TradingBalance[]> {
    const result = await this.request('GET', SPOT_ACCOUNTS_PATH);
    const accounts: any[] = Array.isArray(result) ? result : [];
    return accounts
      .map((a) => {
        const free = Number(a.available) || 0;
        const locked = Number(a.locked) || 0;
        return { asset: String(a.currency), free: round(free), locked: round(locked), total: round(free + locked) };
      })
      .filter((b) => b.total > 0);
  }
}
