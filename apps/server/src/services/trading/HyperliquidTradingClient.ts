import { ExchangeId, MarketType } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { CancelCommand, OrderCommand, OrderStatusQuery, OrderStatusResult, TradingClient, round } from './TradingClient.js';
import {
  agentAddressFromPrivateKey,
  floatToWire,
  formatHyperliquidPrice,
  normalizePrivateKey,
  roundToDecimals,
  signHyperliquidL1Action,
} from './hyperliquidSigning.js';

const BASE_URL = 'https://api.hyperliquid.xyz';

const STATUS_MAP: Record<string, OrderStatus> = {
  open: 'NEW',
  filled: 'FILLED',
  canceled: 'CANCELLED',
  rejected: 'REJECTED',
  marginCanceled: 'CANCELLED',
  triggered: 'NEW',
};

function hlApiError(message: string, code?: string | number): Error {
  const error: any = new Error(message);
  if (code !== undefined) error.code = code;
  return error;
}

interface HyperliquidMarket {
  coin: string;
  index: number;
  szDecimals: number;
}

export class HyperliquidTradingClient implements TradingClient {
  public readonly exchange: ExchangeId = 'HYPERLIQUID';
  public readonly mode: TradingMode = 'LIVE';

  private readonly walletAddress: string;
  private readonly privateKey: string;
  private marketCache: HyperliquidMarket[] | null = null;

  constructor(walletAddress: string, privateKey: string) {
    this.walletAddress = walletAddress.trim();
    this.privateKey = normalizePrivateKey(privateKey);
  }

  private async info<T = any>(body: Record<string, unknown>): Promise<T> {
    const response = await fetch(`${BASE_URL}/info`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw hlApiError(`Hyperliquid API error: HTTP ${response.status}`, response.status);
    }
    return data as T;
  }

  private async postAction(action: Record<string, unknown>): Promise<any> {
    const nonce = Date.now();
    const signature = signHyperliquidL1Action(this.privateKey, action, nonce, true, null);
    const response = await fetch(`${BASE_URL}/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, nonce, signature, vaultAddress: null }),
    });
    const data: any = await response.json().catch(() => ({}));

    if (!response.ok || data?.status === 'err') {
      const message = typeof data?.response === 'string' ? data.response : `HTTP ${response.status}`;
      throw hlApiError(`Hyperliquid API error: ${message}`, 'HL_EXCHANGE_ERROR');
    }
    return data.response;
  }

  private async markets(): Promise<HyperliquidMarket[]> {
    if (!this.marketCache) {
      const meta: any = await this.info({ type: 'meta' });
      const universe: any[] = Array.isArray(meta?.universe) ? meta.universe : [];
      this.marketCache = universe.map((m, index) => ({
        coin: String(m.name),
        index,
        szDecimals: Number(m.szDecimals) || 0,
      }));
    }
    return this.marketCache;
  }

  private async resolveMarket(symbol: string): Promise<HyperliquidMarket> {
    const markets = await this.markets();
    const upper = symbol.trim().toUpperCase();
    const candidates = new Set<string>([upper, upper.replace(/[-_/]/g, '')]);
    const quotes = ['USDT', 'USDC', 'USD', 'PERP'];
    for (const candidate of Array.from(candidates)) {
      for (const quote of quotes) {
        if (candidate.endsWith(quote) && candidate.length > quote.length) {
          candidates.add(candidate.slice(0, -quote.length));
        }
      }
    }
    for (const candidate of candidates) {
      const found = markets.find((m) => m.coin.toUpperCase() === candidate);
      if (found) return found;
    }
    throw hlApiError(`Unknown Hyperliquid market: ${symbol}`, 'HL_UNKNOWN_SYMBOL');
  }

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    if (command.marketType !== 'FUTURES') {
      throw hlApiError('Hyperliquid order execution supports perpetual futures (FUTURES) only.', 'MARKET_TYPE_UNSUPPORTED');
    }

    const market = await this.resolveMarket(command.symbol);
    const isBuy = command.side === 'BUY';

    let price: string;
    let tif: 'Gtc' | 'Ioc' | 'Alo';

    if (command.type === 'MARKET') {
      const mids: any = await this.info({ type: 'allMids' });
      const mid = Number(mids?.[market.coin]);
      if (!Number.isFinite(mid) || mid <= 0) {
        throw hlApiError(`No market price available for ${market.coin}`, 'HL_PRICE_UNAVAILABLE');
      }
      price = formatHyperliquidPrice(isBuy ? mid * 1.05 : mid * 0.95);
      tif = 'Ioc';
    } else {
      if (command.price === undefined || command.price === null) {
        throw hlApiError('Hyperliquid limit orders require a price', 'HL_PRICE_REQUIRED');
      }
      price = formatHyperliquidPrice(command.price);
      tif = command.timeInForce === 'POST_ONLY' ? 'Alo' : command.timeInForce === 'GTC' ? 'Gtc' : 'Ioc';
    }

    const size = floatToWire(roundToDecimals(command.quantity, market.szDecimals));

    const orderWire: Record<string, unknown> = {
      a: market.index,
      b: isBuy,
      p: price,
      s: size,
      r: false,
      t: { limit: { tif } },
    };
    if (command.clientOrderId && /^0x[0-9a-fA-F]{32}$/.test(command.clientOrderId)) {
      orderWire.c = command.clientOrderId;
    }

    const action = { type: 'order', orders: [orderWire], grouping: 'na' };
    const result = await this.postAction(action);

    const status = result?.data?.statuses?.[0];
    if (!status || status.error) {
      throw hlApiError(status?.error || 'Hyperliquid rejected the order', 'HL_ORDER_REJECTED');
    }

    const resting = status.resting;
    const filled = status.filled;
    if (resting) {
      return { status: 'NEW', filledQuantity: 0, exchangeOrderId: String(resting.oid) };
    }
    if (filled) {
      return {
        status: 'FILLED',
        filledQuantity: round(Number(filled.totalSz) || command.quantity),
        avgFillPrice: filled.avgPx ? round(Number(filled.avgPx)) : undefined,
        exchangeOrderId: String(filled.oid),
      };
    }
    return { status: 'NEW', filledQuantity: 0 };
  }

  public async cancelOrder(command: CancelCommand): Promise<{ status: OrderStatus }> {
    if (!command.exchangeOrderId) {
      throw hlApiError('Hyperliquid cancel requires the exchange order id', 'HL_ORDER_ID_REQUIRED');
    }
    const market = await this.resolveMarket(command.symbol);
    const action = {
      type: 'cancel',
      cancels: [{ a: market.index, o: Number(command.exchangeOrderId) }],
    };
    const result = await this.postAction(action);

    const status = result?.data?.statuses?.[0];
    if (status && typeof status === 'string' && status.startsWith('Order does not exist')) {
      throw hlApiError(status, 'HL_CANCEL_REJECTED');
    }
    return { status: 'CANCELLED' };
  }

  public async getOrderStatus(query: OrderStatusQuery): Promise<OrderStatusResult> {
    if (!query.exchangeOrderId) {
      return { status: 'NEW', filledQuantity: 0 };
    }
    const result: any = await this.info({
      type: 'orderStatus',
      user: this.walletAddress,
      oid: Number(query.exchangeOrderId),
    });

    if (result?.status !== 'order') {
      return { status: 'CANCELLED', filledQuantity: 0 };
    }

    const inner = result.order?.order || {};
    const status = STATUS_MAP[result.order?.status] || 'NEW';
    const remaining = Number(inner.sz) || 0;
    const original = Number(inner.origSz ?? inner.sz) || 0;
    const filled = Math.max(0, original - remaining);

    return {
      status,
      filledQuantity: round(filled),
      avgFillPrice: inner.avgPx ? round(Number(inner.avgPx)) : undefined,
    };
  }

  public async getBalances(marketType: MarketType = 'SPOT'): Promise<TradingBalance[]> {
    if (marketType === 'FUTURES') {
      const state: any = await this.info({ type: 'clearinghouseState', user: this.walletAddress });
      const accountValue = Number(state?.marginSummary?.accountValue) || 0;
      const withdrawable = Number(state?.withdrawable) || 0;
      if (accountValue <= 0) return [];
      return [
        {
          asset: 'USDC',
          free: round(withdrawable),
          locked: round(Math.max(0, accountValue - withdrawable)),
          total: round(accountValue),
        },
      ];
    }

    const state: any = await this.info({ type: 'spotClearinghouseState', user: this.walletAddress });
    const rows: any[] = Array.isArray(state?.balances) ? state.balances : [];
    return rows
      .map((b) => {
        const total = Number(b.total) || 0;
        const hold = Number(b.hold) || 0;
        return { asset: String(b.coin), free: round(total - hold), locked: round(hold), total: round(total) };
      })
      .filter((b) => b.total > 0);
  }

  public async validateCredentials(): Promise<{ ok: boolean; error?: string }> {
    let agent: string;
    try {
      agent = agentAddressFromPrivateKey(this.privateKey);
    } catch {
      return { ok: false, error: 'Invalid API wallet private key.' };
    }

    if (agent.toLowerCase() === this.walletAddress.trim().toLowerCase()) {
      return { ok: true };
    }

    try {
      const agents: any = await this.info({ type: 'extraAgents', user: this.walletAddress.trim() });
      const approved = Array.isArray(agents)
        ? agents.some((a) => String(a?.address || '').toLowerCase() === agent.toLowerCase())
        : false;
      if (!approved) {
        return { ok: false, error: 'The API wallet is not an approved agent for this account address.' };
      }
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Credential validation failed.' };
    }
  }
}
