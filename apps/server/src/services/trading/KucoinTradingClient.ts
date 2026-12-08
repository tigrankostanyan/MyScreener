import crypto from 'crypto';
import { ExchangeId } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';
import { apiError, kucoinPassphrase, kucoinSignature } from './signing.js';
import { toDashSymbol } from './symbols.js';

const BASE_URL = 'https://api.kucoin.com';
const SUCCESS_CODE = '200000';

export class KucoinTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'KUCOIN';
  public readonly mode: TradingMode = 'LIVE';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string,
    private readonly passphrase: string
  ) {}

  private async request(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<any> {
    const timestamp = Date.now().toString();
    const bodyString = body ? JSON.stringify(body) : '';
    const signature = kucoinSignature(this.apiSecret, timestamp, method, path, bodyString);

    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        'KC-API-KEY': this.apiKey,
        'KC-API-SIGN': signature,
        'KC-API-TIMESTAMP': timestamp,
        'KC-API-PASSPHRASE': kucoinPassphrase(this.apiSecret, this.passphrase),
        'KC-API-KEY-VERSION': '2',
        'Content-Type': 'application/json',
      },
      body: bodyString || undefined,
    });
    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok || (payload?.code && payload.code !== SUCCESS_CODE)) {
      throw apiError(`KuCoin API error: ${payload?.msg || `HTTP ${response.status}`}`, payload?.code ?? response.status);
    }
    return payload.data;
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    if (command.marketType === 'FUTURES') {
      throw apiError('KuCoin futures trading is not supported yet', 'MARKET_TYPE_UNSUPPORTED');
    }
    const body: Record<string, string> = {
      clientOid: command.clientOrderId || crypto.randomUUID(),
      side: command.side.toLowerCase(),
      symbol: toDashSymbol(command.symbol),
      type: command.type === 'MARKET' ? 'market' : 'limit',
      size: String(command.quantity),
    };
    if (command.type === 'LIMIT') {
      body.price = String(command.price);
      body.timeInForce = command.timeInForce === 'POST_ONLY' ? 'GTC' : command.timeInForce;
    }

    const placed = await this.request('POST', '/api/v1/orders', body);
    const orderId: string | undefined = placed?.orderId;

    let status: OrderStatus = 'NEW';
    let filledQuantity = 0;
    let avgFillPrice: number | undefined;
    if (orderId) {
      try {
        const detail = await this.request('GET', `/api/v1/orders/${orderId}`);
        const dealSize = Number(detail?.dealSize) || 0;
        const dealFunds = Number(detail?.dealFunds) || 0;
        filledQuantity = round(dealSize);
        if (detail?.cancelExist) status = 'CANCELLED';
        else if (detail?.isActive === false && dealSize > 0) status = 'FILLED';
        else if (detail?.isActive === false) status = 'REJECTED';
        else if (dealSize > 0) status = 'PARTIALLY_FILLED';
        if (dealSize > 0 && dealFunds > 0) avgFillPrice = round(dealFunds / dealSize);
      } catch {
      }
    }

    return { status, filledQuantity, avgFillPrice, exchangeOrderId: orderId };
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    if (!command.exchangeOrderId) {
      throw apiError('KuCoin cancellation requires an exchange order id');
    }
    await this.request('DELETE', `/api/v1/orders/${command.exchangeOrderId}`);
    return { status: 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const detail = await this.request('GET', `/api/v1/orders/${query.exchangeOrderId}`);
    const dealSize = Number(detail?.dealSize) || 0;
    const dealFunds = Number(detail?.dealFunds) || 0;

    let status: OrderStatus = 'NEW';
    if (detail?.cancelExist) status = 'CANCELLED';
    else if (detail?.isActive === false && dealSize > 0) status = 'FILLED';
    else if (detail?.isActive === false) status = 'REJECTED';
    else if (dealSize > 0) status = 'PARTIALLY_FILLED';

    return {
      status,
      filledQuantity: round(dealSize),
      avgFillPrice: dealSize > 0 && dealFunds > 0 ? round(dealFunds / dealSize) : undefined,
    };
  }

  public async getBalances(): Promise<TradingBalance[]> {
    const accounts = await this.request('GET', '/api/v1/accounts');
    const list: any[] = Array.isArray(accounts) ? accounts : [];
    return list
      .filter((a) => a.type === 'trade')
      .map((a) => {
        const free = Number(a.available) || 0;
        const locked = Number(a.holds) || 0;
        return { asset: String(a.currency), free: round(free), locked: round(locked), total: round(free + locked) };
      })
      .filter((b) => b.total > 0);
  }
}
