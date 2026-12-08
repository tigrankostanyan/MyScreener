import crypto from 'crypto';
import { ExchangeId, MarketType } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';

const SPOT_BASE_URL = 'https://api.binance.com';
const FUTURES_BASE_URL = 'https://fapi.binance.com';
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

export class BinanceTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'BINANCE';
  public readonly mode: TradingMode = 'LIVE';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string
  ) {}

  private baseUrl(marketType: MarketType): string {
    return marketType === 'FUTURES' ? FUTURES_BASE_URL : SPOT_BASE_URL;
  }

  private orderPath(marketType: MarketType): string {
    return marketType === 'FUTURES' ? '/fapi/v1/order' : '/api/v3/order';
  }

  private async signedRequest(
    method: 'GET' | 'POST' | 'DELETE',
    marketType: MarketType,
    path: string,
    params: Record<string, string>
  ): Promise<any> {
    const query = new URLSearchParams({
      ...params,
      recvWindow: String(RECV_WINDOW_MS),
      timestamp: String(Date.now()),
    }).toString();
    const signature = crypto.createHmac('sha256', this.apiSecret).update(query).digest('hex');
    const url = `${this.baseUrl(marketType)}${path}?${query}&signature=${signature}`;

    const response = await fetch(url, {
      method,
      headers: { 'X-MBX-APIKEY': this.apiKey },
    });
    const body: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = body?.msg || body?.message || `HTTP ${response.status}`;
      const error: any = new Error(`Binance API error: ${message}`);
      error.code = body?.code || response.status;
      throw error;
    }
    return body;
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    const params: Record<string, string> = {
      symbol: command.symbol.toUpperCase(),
      side: command.side,
      type: command.type,
      quantity: String(command.quantity),
    };
    if (command.type === 'LIMIT') {
      params.price = String(command.price);
      params.timeInForce = command.timeInForce === 'POST_ONLY' ? 'GTX' : command.timeInForce;
    }
    if (command.clientOrderId) params.newClientOrderId = command.clientOrderId;

    const result = await this.signedRequest('POST', command.marketType, this.orderPath(command.marketType), params);

    const executedQty = Number(result.executedQty) || 0;
    const cumQuote = Number(result.cumQuote) || 0;
    const avgFillPrice = result.avgPrice && Number(result.avgPrice) > 0
      ? Number(result.avgPrice)
      : (executedQty > 0 && cumQuote > 0 ? cumQuote / executedQty : undefined);

    return {
      status: STATUS_MAP[result.status] || 'NEW',
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice ? round(avgFillPrice) : undefined,
      exchangeOrderId: result.orderId ? String(result.orderId) : undefined,
    };
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    const params: Record<string, string> = { symbol: command.symbol.toUpperCase() };
    if (command.exchangeOrderId) params.orderId = command.exchangeOrderId;

    const result = await this.signedRequest('DELETE', command.marketType, this.orderPath(command.marketType), params);
    return { status: STATUS_MAP[result.status] || 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const result = await this.signedRequest('GET', query.marketType, this.orderPath(query.marketType), {
      symbol: query.symbol.toUpperCase(),
      orderId: query.exchangeOrderId,
    });

    const executedQty = Number(result.executedQty) || 0;
    const cumQuote = Number(result.cumQuote) || 0;
    const avg = Number(result.avgPrice);
    const avgFillPrice = Number.isFinite(avg) && avg > 0
      ? avg
      : (executedQty > 0 && cumQuote > 0 ? cumQuote / executedQty : undefined);

    return {
      status: STATUS_MAP[result.status] || 'NEW',
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice !== undefined && avgFillPrice > 0 ? round(avgFillPrice) : undefined,
    };
  }

  public async getBalances(marketType: MarketType = 'SPOT'): Promise<TradingBalance[]> {
    if (marketType === 'FUTURES') {
      const futures = await this.signedRequest('GET', 'FUTURES', '/fapi/v2/balance', {});
      const rows: any[] = Array.isArray(futures) ? futures : [];
      return rows
        .map((b) => {
          const total = Number(b.balance) || 0;
          const free = Number(b.availableBalance) || 0;
          return { asset: String(b.asset), free: round(free), locked: round(total - free), total: round(total) };
        })
        .filter((b) => b.total > 0);
    }

    const result = await this.signedRequest('GET', 'SPOT', '/api/v3/account', {});
    const balances: any[] = Array.isArray(result.balances) ? result.balances : [];
    return balances
      .map((b) => {
        const free = Number(b.free) || 0;
        const locked = Number(b.locked) || 0;
        return { asset: String(b.asset), free, locked, total: round(free + locked) };
      })
      .filter((b) => b.total > 0);
  }
}
