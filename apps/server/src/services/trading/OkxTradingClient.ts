import { ExchangeId, MarketType } from '../../types/index.js';
import { OrderStatus, OrderType, TimeInForce, TradingBalance, TradingMode, OrderExecutionResult } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';
import { apiError, nowIso, okxSignature } from './signing.js';
import { toOkxSymbol } from './symbols.js';

const BASE_URL = 'https://www.okx.com';

const STATUS_MAP: Record<string, OrderStatus> = {
  live: 'NEW',
  partially_filled: 'PARTIALLY_FILLED',
  filled: 'FILLED',
  canceled: 'CANCELLED',
  mmp_canceled: 'CANCELLED',
};

export class OkxTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'OKX';
  public readonly mode: TradingMode = 'LIVE';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string,
    private readonly passphrase: string
  ) {}

  private tdMode(marketType: MarketType): string {
    return marketType === 'FUTURES' ? 'cross' : 'cash';
  }

  private ordType(type: OrderType, timeInForce: TimeInForce): string {
    if (type === 'MARKET') return 'market';
    if (timeInForce === 'POST_ONLY') return 'post_only';
    if (timeInForce === 'IOC') return 'ioc';
    if (timeInForce === 'FOK') return 'fok';
    return 'limit';
  }

  private async request(
    method: 'GET' | 'POST',
    path: string,
    params: Record<string, string | undefined> = {}
  ): Promise<any> {
    const isGet = method === 'GET';
    const entries = Object.entries(params).filter(([, v]) => v !== undefined) as [string, string][];
    const queryString = new URLSearchParams(entries).toString();

    const requestPath = isGet && queryString ? `${path}?${queryString}` : path;
    const body = isGet ? '' : JSON.stringify(params);
    const timestamp = nowIso();
    const signature = okxSignature(this.apiSecret, timestamp, method, requestPath, body);

    const response = await fetch(`${BASE_URL}${requestPath}`, {
      method,
      headers: {
        'OK-ACCESS-KEY': this.apiKey,
        'OK-ACCESS-SIGN': signature,
        'OK-ACCESS-TIMESTAMP': timestamp,
        'OK-ACCESS-PASSPHRASE': this.passphrase,
        'Content-Type': 'application/json',
      },
      body: isGet ? undefined : body,
    });

    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok || payload?.code !== '0') {
      throw apiError(`OKX API error: ${payload?.msg || `HTTP ${response.status}`}`, payload?.code ?? response.status);
    }
    return payload.data;
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    const instId = toOkxSymbol(command.symbol, command.marketType);

    const params: Record<string, string | undefined> = {
      instId,
      tdMode: this.tdMode(command.marketType),
      side: command.side === 'BUY' ? 'buy' : 'sell',
      ordType: this.ordType(command.type, command.timeInForce),
      sz: String(command.quantity),
    };
    if (command.type === 'LIMIT') params.px = String(command.price);
    if (command.clientOrderId) params.clOrdId = command.clientOrderId;

    const data = await this.request('POST', '/api/v5/trade/order', params);
    const item = Array.isArray(data) ? data[0] : undefined;
    if (!item || (item.sCode && item.sCode !== '0')) {
      throw apiError(`OKX order rejected: ${item?.sMsg || 'unknown error'}`, item?.sCode);
    }

    const orderId: string | undefined = item.ordId;

    let status: OrderStatus = 'NEW';
    let filledQuantity = 0;
    let avgFillPrice: number | undefined;
    if (orderId) {
      try {
        const detail = await this.request('GET', '/api/v5/trade/order', { instId, ordId: orderId });
        const order = Array.isArray(detail) ? detail[0] : undefined;
        if (order) {
          status = STATUS_MAP[order.state] || 'NEW';
          filledQuantity = round(Number(order.accFillSz) || 0);
          const avg = Number(order.avgPx);
          if (Number.isFinite(avg) && avg > 0) avgFillPrice = round(avg);
        }
      } catch {
      }
    }

    return { status, filledQuantity, avgFillPrice, exchangeOrderId: orderId };
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    if (!command.exchangeOrderId) {
      throw apiError('OKX cancellation requires an exchange order id');
    }
    const data = await this.request('POST', '/api/v5/trade/cancel-order', {
      instId: toOkxSymbol(command.symbol, command.marketType),
      ordId: command.exchangeOrderId,
    });
    const item = Array.isArray(data) ? data[0] : undefined;
    if (item && item.sCode && item.sCode !== '0') {
      throw apiError(`OKX cancellation failed: ${item.sMsg || 'unknown error'}`, item.sCode);
    }
    return { status: 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const data = await this.request('GET', '/api/v5/trade/order', {
      instId: toOkxSymbol(query.symbol, query.marketType),
      ordId: query.exchangeOrderId,
    });
    const order = Array.isArray(data) ? data[0] : undefined;
    if (!order) {
      return { status: 'NEW', filledQuantity: 0 };
    }

    const avg = Number(order.avgPx);
    return {
      status: STATUS_MAP[order.state] || 'NEW',
      filledQuantity: round(Number(order.accFillSz) || 0),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : undefined,
    };
  }

  public async getBalances(): Promise<TradingBalance[]> {
    const data = await this.request('GET', '/api/v5/account/balance');
    const account = Array.isArray(data) ? data[0] : undefined;
    const details: any[] = Array.isArray(account?.details) ? account.details : [];

    return details
      .map((d) => {
        const total = Number(d.eq) || 0;
        const frozen = Number(d.frozenBal) || 0;
        const available = d.availEq !== undefined && d.availEq !== '' ? Number(d.availEq) : total - frozen;
        const free = Number.isFinite(available) ? Math.max(available, 0) : 0;
        return { asset: String(d.ccy), free: round(free), locked: round(frozen), total: round(total) };
      })
      .filter((b) => b.total > 0);
  }
}
