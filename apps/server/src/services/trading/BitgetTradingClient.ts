import { ExchangeId } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';
import { apiError, bitgetSignature } from './signing.js';

const BASE_URL = 'https://api.bitget.com';
const SUCCESS_CODE = '00000';

const STATUS_MAP: Record<string, OrderStatus> = {
  live: 'NEW',
  new: 'NEW',
  partially_filled: 'PARTIALLY_FILLED',
  filled: 'FILLED',
  canceled: 'CANCELLED',
  cancelled: 'CANCELLED',
  failed: 'REJECTED',
};

export class BitgetTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'BITGET';
  public readonly mode: TradingMode = 'LIVE';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string,
    private readonly passphrase: string
  ) {}

  private async request(method: 'GET' | 'POST', path: string, body?: unknown): Promise<any> {
    const timestamp = Date.now().toString();
    const bodyString = body ? JSON.stringify(body) : '';
    const signature = bitgetSignature(this.apiSecret, timestamp, method, path, bodyString);

    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        'ACCESS-KEY': this.apiKey,
        'ACCESS-SIGN': signature,
        'ACCESS-TIMESTAMP': timestamp,
        'ACCESS-PASSPHRASE': this.passphrase,
        'Content-Type': 'application/json',
      },
      body: bodyString || undefined,
    });
    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok || (payload?.code && payload.code !== SUCCESS_CODE)) {
      throw apiError(`Bitget API error: ${payload?.msg || `HTTP ${response.status}`}`, payload?.code ?? response.status);
    }
    return payload.data;
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    if (command.marketType === 'FUTURES') {
      throw apiError('Bitget futures trading is not supported yet', 'MARKET_TYPE_UNSUPPORTED');
    }
    const body: Record<string, string> = {
      symbol: command.symbol.toUpperCase(),
      side: command.side.toLowerCase(),
      orderType: command.type === 'MARKET' ? 'market' : 'limit',
      force: command.type === 'MARKET' ? 'ioc' : command.timeInForce.toLowerCase(),
      size: String(command.quantity),
    };
    if (command.type === 'LIMIT') body.price = String(command.price);
    if (command.clientOrderId) body.clientOid = command.clientOrderId;

    const placed = await this.request('POST', '/api/v2/spot/trade/place-order', body);
    const orderId: string | undefined = placed?.orderId;

    let status: OrderStatus = 'NEW';
    let filledQuantity = 0;
    let avgFillPrice: number | undefined;
    if (orderId) {
      try {
        const detail = await this.request(
          'GET',
          `/api/v2/spot/trade/orderInfo?orderId=${encodeURIComponent(orderId)}`
        );
        status = STATUS_MAP[detail?.state] || 'NEW';
        filledQuantity = round(Number(detail?.baseVolume) || 0);
        const avg = Number(detail?.priceAvg);
        if (Number.isFinite(avg) && avg > 0) avgFillPrice = round(avg);
      } catch {
      }
    }

    return { status, filledQuantity, avgFillPrice, exchangeOrderId: orderId };
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    if (!command.exchangeOrderId) {
      throw apiError('Bitget cancellation requires an exchange order id');
    }
    await this.request('POST', '/api/v2/spot/trade/cancel-order', {
      symbol: command.symbol.toUpperCase(),
      orderId: command.exchangeOrderId,
    });
    return { status: 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const detail = await this.request(
      'GET',
      `/api/v2/spot/trade/orderInfo?orderId=${encodeURIComponent(query.exchangeOrderId)}`
    );

    const avg = Number(detail?.priceAvg);
    return {
      status: STATUS_MAP[detail?.state] || 'NEW',
      filledQuantity: round(Number(detail?.baseVolume) || 0),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : undefined,
    };
  }

  public async getBalances(): Promise<TradingBalance[]> {
    const result = await this.request('GET', '/api/v2/spot/account/assets');
    const assets: any[] = Array.isArray(result) ? result : [];
    return assets
      .map((a) => {
        const free = Number(a.available) || 0;
        const locked = Number(a.frozen) || 0;
        return { asset: String(a.coin), free: round(free), locked: round(locked), total: round(free + locked) };
      })
      .filter((b) => b.total > 0);
  }
}
