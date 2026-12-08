import { ExchangeId, MarketType } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';
import { apiError, bybitSignature, nowMs } from './signing.js';

const BASE_URL = 'https://api.bybit.com';
const RECV_WINDOW_MS = 5000;

const STATUS_MAP: Record<string, OrderStatus> = {
  New: 'NEW',
  Untriggered: 'NEW',
  Triggered: 'NEW',
  PartiallyFilled: 'PARTIALLY_FILLED',
  Filled: 'FILLED',
  Cancelled: 'CANCELLED',
  PartiallyFilledCanceled: 'CANCELLED',
  Rejected: 'REJECTED',
  Deactivated: 'REJECTED',
};

export class BybitTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'BYBIT';
  public readonly mode: TradingMode = 'LIVE';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string
  ) {}

  private category(marketType: MarketType): 'spot' | 'linear' {
    return marketType === 'FUTURES' ? 'linear' : 'spot';
  }

  private async request(
    method: 'GET' | 'POST',
    path: string,
    params: Record<string, string | undefined> = {}
  ): Promise<any> {
    const timestamp = nowMs();
    const entries = Object.entries(params).filter(([, v]) => v !== undefined) as [string, string][];
    const queryString = new URLSearchParams(entries).toString();

    const isGet = method === 'GET';
    const payload = isGet ? queryString : JSON.stringify(params);
    const requestPath = isGet && queryString ? `${path}?${queryString}` : path;
    const signature = bybitSignature(this.apiSecret, timestamp, this.apiKey, RECV_WINDOW_MS, payload);

    const response = await fetch(`${BASE_URL}${requestPath}`, {
      method,
      headers: {
        'X-BAPI-API-KEY': this.apiKey,
        'X-BAPI-TIMESTAMP': String(timestamp),
        'X-BAPI-RECV-WINDOW': String(RECV_WINDOW_MS),
        'X-BAPI-SIGN': signature,
        'Content-Type': 'application/json',
      },
      body: isGet ? undefined : payload,
    });

    const body: any = await response.json().catch(() => ({}));
    if (!response.ok || body?.retCode !== 0) {
      throw apiError(`Bybit API error: ${body?.retMsg || `HTTP ${response.status}`}`, body?.retCode ?? response.status);
    }
    return body.result;
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    const category = this.category(command.marketType);
    const symbol = command.symbol.toUpperCase();

    const params: Record<string, string | undefined> = {
      category,
      symbol,
      side: command.side === 'BUY' ? 'Buy' : 'Sell',
      orderType: command.type === 'MARKET' ? 'Market' : 'Limit',
      qty: String(command.quantity),
    };
    if (command.type === 'LIMIT') {
      params.price = String(command.price);
      params.timeInForce = command.timeInForce === 'POST_ONLY' ? 'PostOnly' : command.timeInForce;
    }
    if (command.clientOrderId) params.orderLinkId = command.clientOrderId;

    const created = await this.request('POST', '/v5/order/create', params);
    const orderId: string | undefined = created?.orderId;

    let status: OrderStatus = 'NEW';
    let filledQuantity = 0;
    let avgFillPrice: number | undefined;
    if (orderId) {
      try {
        const realtime = await this.request('GET', '/v5/order/realtime', { category, orderId });
        const item = realtime?.list?.[0];
        if (item) {
          status = STATUS_MAP[item.orderStatus] || 'NEW';
          filledQuantity = round(Number(item.cumExecQty) || 0);
          const avg = Number(item.avgPrice);
          if (Number.isFinite(avg) && avg > 0) avgFillPrice = round(avg);
        }
      } catch {
      }
    }

    return { status, filledQuantity, avgFillPrice, exchangeOrderId: orderId };
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    if (!command.exchangeOrderId) {
      throw apiError('Bybit cancellation requires an exchange order id');
    }
    await this.request('POST', '/v5/order/cancel', {
      category: this.category(command.marketType),
      symbol: command.symbol.toUpperCase(),
      orderId: command.exchangeOrderId,
    });
    return { status: 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const result = await this.request('GET', '/v5/order/realtime', {
      category: this.category(query.marketType),
      orderId: query.exchangeOrderId,
    });
    const item = result?.list?.[0];
    if (!item) {
      return { status: 'NEW', filledQuantity: 0 };
    }

    const avg = Number(item.avgPrice);
    return {
      status: STATUS_MAP[item.orderStatus] || 'NEW',
      filledQuantity: round(Number(item.cumExecQty) || 0),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : undefined,
    };
  }

  public async getBalances(): Promise<TradingBalance[]> {
    const result = await this.request('GET', '/v5/account/wallet-balance', { accountType: 'UNIFIED' });
    const account = result?.list?.[0];
    const coins: any[] = Array.isArray(account?.coin) ? account.coin : [];

    return coins
      .map((c) => {
        const total = Number(c.walletBalance) || 0;
        const frozen = Number(c.locked) || 0;
        const available = c.availableToWithdraw !== '' && c.availableToWithdraw !== undefined
          ? Number(c.availableToWithdraw)
          : total - frozen;
        const free = Number.isFinite(available) ? Math.max(available, 0) : 0;
        return { asset: String(c.coin), free: round(free), locked: round(frozen), total: round(total) };
      })
      .filter((b) => b.total > 0);
  }
}
