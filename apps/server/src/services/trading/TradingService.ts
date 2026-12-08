import { DatabaseService } from '../../db/database.js';
import { ExchangeAccount } from '../../models/ExchangeAccount.js';
import { TradingOrder as TradingOrderModel } from '../../models/TradingOrder.js';
import { ExchangeAccountRepository } from '../../repositories/ExchangeAccountRepository.js';
import { TradingOrderRepository } from '../../repositories/TradingOrderRepository.js';
import { CreateExchangeAccountInput, ExchangeAccount as ExchangeAccountType, PlaceOrderInput, OrderStatus, TradingBalance, TradingMode, TradingOrder, ExchangeAccountStatus, OrderSide, OrderType, TimeInForce } from '../../types/trading.js';
import { ExchangeId, MarketType } from '../../types/index.js';
import { CryptoService } from '../security/CryptoService.js';
import { MetricsService } from '../observability/MetricsService.js';
import { BinanceTradingClient } from './BinanceTradingClient.js';
import { BybitTradingClient } from './BybitTradingClient.js';
import { OkxTradingClient } from './OkxTradingClient.js';
import { MexcTradingClient } from './MexcTradingClient.js';
import { GateTradingClient } from './GateTradingClient.js';
import { KucoinTradingClient } from './KucoinTradingClient.js';
import { BitgetTradingClient } from './BitgetTradingClient.js';
import { AsterdexTradingClient } from './AsterdexTradingClient.js';
import { HyperliquidTradingClient } from './HyperliquidTradingClient.js';
import { PaperTradingClient } from './PaperTradingClient.js';
import { TradingClient } from './TradingClient.js';
import { TradingRiskService } from './TradingRiskService.js';

const LIVE_SUPPORTED_EXCHANGES: ExchangeId[] = ['BINANCE', 'BYBIT', 'OKX', 'MEXC', 'GATE', 'KUCOIN', 'BITGET', 'ASTERDEX', 'HYPERLIQUID'];

function httpError(statusCode: number, code: string, message: string): Error {
  const error: any = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function toExchangeAccount(row: ExchangeAccount): ExchangeAccountType {
  return {
    id: row.id,
    userId: row.userId,
    exchange: row.exchange as ExchangeId,
    label: row.label || undefined,
    mode: (row.mode as TradingMode) || 'PAPER',
    status: (row.status as ExchangeAccountStatus) || 'ACTIVE',
    lastValidatedAt: row.lastValidatedAt ? Number(row.lastValidatedAt) : undefined,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt),
  };
}

function toTradingOrder(row: TradingOrderModel): TradingOrder {
  return {
    id: row.id,
    userId: row.userId,
    accountId: row.accountId,
    exchange: row.exchange as ExchangeId,
    marketType: row.marketType as MarketType,
    symbol: row.symbol,
    side: row.side as OrderSide,
    type: row.type as OrderType,
    timeInForce: row.timeInForce as TimeInForce,
    quantity: Number(row.quantity),
    price: row.price != null ? Number(row.price) : undefined,
    status: row.status as OrderStatus,
    mode: row.mode as TradingMode,
    filledQuantity: Number(row.filledQuantity),
    avgFillPrice: row.avgFillPrice != null ? Number(row.avgFillPrice) : undefined,
    clientOrderId: row.clientOrderId || undefined,
    exchangeOrderId: row.exchangeOrderId || undefined,
    error: row.error || undefined,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt),
  };
}

export class TradingService {
  private static instance: TradingService;
  private readonly db = DatabaseService.getInstance();
  private readonly crypto = CryptoService.getInstance();
  private readonly metrics = MetricsService.getInstance();
  private readonly accountRepo = new ExchangeAccountRepository();
  private readonly orderRepo = new TradingOrderRepository();

  private constructor() {}

  public static getInstance(): TradingService {
    if (!TradingService.instance) {
      TradingService.instance = new TradingService();
    }
    return TradingService.instance;
  }

  public async listAccounts(userId: string): Promise<ExchangeAccountType[]> {
    const rows = await this.accountRepo.findByUser(userId);
    return rows.map(toExchangeAccount);
  }

  public async getAccount(userId: string, accountId: string): Promise<ExchangeAccountType | null> {
    const row = await this.accountRepo.findOwned(accountId, userId);
    return row ? toExchangeAccount(row) : null;
  }

  public async countAccounts(userId: string): Promise<number> {
    return this.accountRepo.countByUser(userId);
  }

  public async countOrdersToday(userId: string): Promise<number> {
    return this.orderRepo.countToday(userId);
  }

  public async createAccount(userId: string, input: CreateExchangeAccountInput, ipAddress?: string): Promise<ExchangeAccountType> {
    const mode: TradingMode = input.mode === 'LIVE' ? 'LIVE' : 'PAPER';
    const id = `acc_${Math.random().toString(36).substring(2, 11)}`;
    const row = await this.accountRepo.create({
      id,
      userId,
      exchange: input.exchange,
      label: input.label || null,
      mode,
      status: 'ACTIVE',
      apiKeyEnc: this.crypto.encrypt(input.apiKey),
      apiSecretEnc: this.crypto.encrypt(input.apiSecret),
      passphraseEnc: input.passphrase ? this.crypto.encrypt(input.passphrase) : null,
    });

    await this.db.addAuditLog({
      userId,
      action: 'EXCHANGE_ACCOUNT_CREATED',
      resource: 'exchange_account',
      resourceId: id,
      details: { exchange: input.exchange, mode, apiKeyMasked: this.crypto.mask(input.apiKey) },
      ipAddress,
    });

    return toExchangeAccount(row);
  }

  public async deleteAccount(userId: string, accountId: string, ipAddress?: string): Promise<boolean> {
    const account = await this.accountRepo.findOwned(accountId, userId);
    if (!account) return false;

    const deleted = await this.accountRepo.delete(accountId, userId);
    if (deleted) {
      await this.db.addAuditLog({
        userId,
        action: 'EXCHANGE_ACCOUNT_DELETED',
        resource: 'exchange_account',
        resourceId: accountId,
        details: { exchange: account.exchange, mode: account.mode },
        ipAddress,
      });
    }
    return deleted;
  }

  public async setAccountStatus(
    userId: string,
    accountId: string,
    status: ExchangeAccountStatus,
    ipAddress?: string
  ): Promise<ExchangeAccountType | null> {
    const account = await this.accountRepo.findOwned(accountId, userId);
    if (!account) return null;

    await this.accountRepo.update(accountId, userId, { status });
    await this.db.addAuditLog({
      userId,
      action: status === 'DISABLED' ? 'EXCHANGE_ACCOUNT_DISABLED' : 'EXCHANGE_ACCOUNT_ENABLED',
      resource: 'exchange_account',
      resourceId: accountId,
      details: { exchange: account.exchange, mode: account.mode },
      ipAddress,
    });

    const updated = await this.accountRepo.findOwned(accountId, userId);
    return updated ? toExchangeAccount(updated) : null;
  }

  public async computeNotional(exchange: ExchangeId, input: PlaceOrderInput): Promise<number | null> {
    return TradingRiskService.getInstance().computeNotional(exchange, {
      symbol: input.symbol,
      marketType: input.marketType,
      type: input.type,
      price: input.price,
      quantity: input.quantity,
    });
  }

  public async listOrders(userId: string, options: { accountId?: string; status?: string; limit?: number } = {}): Promise<TradingOrder[]> {
    const rows = await this.orderRepo.findByUser(userId, options);
    return rows.map(toTradingOrder);
  }

  public async placeOrder(userId: string, input: PlaceOrderInput, ipAddress?: string): Promise<TradingOrder> {
    if (TradingRiskService.getInstance().isHalted()) {
      throw httpError(503, 'TRADING_HALTED', 'Trading is temporarily halted by the operator.');
    }
    const account = await this.accountRepo.findOwned(input.accountId, userId);
    if (!account) {
      throw httpError(404, 'ACCOUNT_NOT_FOUND', 'Exchange account not found or unauthorized');
    }
    if (account.status === 'DISABLED') {
      throw httpError(403, 'ACCOUNT_DISABLED', 'Exchange account is disabled');
    }

    const mode = (account.mode as TradingMode) || 'PAPER';
    const exchange = account.exchange as ExchangeId;
    const client = this.buildClient(account, mode);

    const id = `ord_${Math.random().toString(36).substring(2, 11)}`;
    const timeInForce: TimeInForce = input.timeInForce || 'GTC';

    await this.orderRepo.create({
      id,
      userId,
      accountId: account.id,
      exchange,
      marketType: input.marketType,
      symbol: input.symbol,
      side: input.side,
      type: input.type,
      timeInForce,
      quantity: input.quantity,
      price: input.price ?? null,
      status: 'NEW',
      mode,
      filledQuantity: 0,
      clientOrderId: input.clientOrderId || null,
    });

    try {
      const result = await client.placeOrder({
        symbol: input.symbol,
        marketType: input.marketType,
        side: input.side,
        type: input.type,
        quantity: input.quantity,
        price: input.price,
        timeInForce,
        clientOrderId: input.clientOrderId,
      });

      await this.orderRepo.update(id, userId, {
        status: result.status,
        filledQuantity: result.filledQuantity,
        avgFillPrice: result.avgFillPrice ?? null,
        exchangeOrderId: result.exchangeOrderId ?? null,
        error: result.error ?? null,
      });

      this.metrics.inc('trading_orders_total', {
        exchange,
        side: input.side,
        type: input.type,
        status: result.status,
        mode,
      });

      await this.db.addAuditLog({
        userId,
        action: `ORDER_${result.status}`,
        resource: 'trading_order',
        resourceId: id,
        details: {
          exchange,
          symbol: input.symbol,
          side: input.side,
          type: input.type,
          quantity: input.quantity,
          price: input.price,
          mode,
          filledQuantity: result.filledQuantity,
        },
        ipAddress,
      });

      const row = await this.orderRepo.findOwned(id, userId);
      return toTradingOrder(row!);
    } catch (err: any) {
      const message = err?.message || 'Order execution failed';
      await this.orderRepo.update(id, userId, { status: 'REJECTED', error: message });

      this.metrics.inc('trading_orders_total', {
        exchange,
        side: input.side,
        type: input.type,
        status: 'REJECTED',
        mode,
      });
      this.metrics.inc('trading_order_errors_total', { exchange, reason: String(err?.code || 'EXECUTION_ERROR') });

      await this.db.addAuditLog({
        userId,
        action: 'ORDER_REJECTED',
        resource: 'trading_order',
        resourceId: id,
        details: { exchange, symbol: input.symbol, mode, error: message },
        ipAddress,
      });

      throw httpError(502, 'ORDER_EXECUTION_FAILED', message);
    }
  }

  public async cancelOrder(userId: string, orderId: string, ipAddress?: string): Promise<TradingOrder> {
    const order = await this.orderRepo.findOwned(orderId, userId);
    if (!order) {
      throw httpError(404, 'ORDER_NOT_FOUND', 'Order not found or unauthorized');
    }
    if (order.status !== 'NEW' && order.status !== 'PARTIALLY_FILLED') {
      throw httpError(409, 'ORDER_NOT_CANCELLABLE', `Order cannot be cancelled in status ${order.status}`);
    }

    const account = await this.accountRepo.findOwned(order.accountId, userId);
    if (!account) {
      throw httpError(404, 'ACCOUNT_NOT_FOUND', 'Exchange account not found or unauthorized');
    }

    const mode = (order.mode as TradingMode) || 'PAPER';
    const client = this.buildClient(account, mode);

    try {
      const result = await client.cancelOrder({
        symbol: order.symbol,
        marketType: order.marketType as MarketType,
        exchangeOrderId: order.exchangeOrderId || undefined,
      });
      await this.orderRepo.update(orderId, userId, { status: result.status });
    } catch (err: any) {
      const message = err?.message || 'Order cancellation failed';
      this.metrics.inc('trading_order_errors_total', { exchange: order.exchange, reason: String(err?.code || 'CANCEL_ERROR') });
      throw httpError(502, 'ORDER_CANCEL_FAILED', message);
    }

    await this.db.addAuditLog({
      userId,
      action: 'ORDER_CANCELLED',
      resource: 'trading_order',
      resourceId: orderId,
      details: { exchange: order.exchange, symbol: order.symbol, mode },
      ipAddress,
    });

    const updated = await this.orderRepo.findOwned(orderId, userId);
    return toTradingOrder(updated!);
  }

  public async refreshOrder(userId: string, orderId: string): Promise<TradingOrder | null> {
    const order = await this.orderRepo.findOwned(orderId, userId);
    if (!order) return null;

    if (order.status !== 'NEW' && order.status !== 'PARTIALLY_FILLED') return toTradingOrder(order);
    if (order.mode !== 'LIVE' || !order.exchangeOrderId) return toTradingOrder(order);

    const account = await this.accountRepo.findOwned(order.accountId, userId);
    if (!account) return toTradingOrder(order);

    const client = this.buildClient(account, order.mode as TradingMode);
    if (!client.getOrderStatus) {
      throw httpError(400, 'ORDER_REFRESH_UNSUPPORTED', `${order.exchange} does not support order status refresh.`);
    }

    try {
      const result = await client.getOrderStatus({
        symbol: order.symbol,
        marketType: order.marketType as MarketType,
        exchangeOrderId: order.exchangeOrderId,
        clientOrderId: order.clientOrderId || undefined,
      });
      await this.orderRepo.update(orderId, userId, {
        status: result.status,
        filledQuantity: result.filledQuantity,
        avgFillPrice: result.avgFillPrice ?? order.avgFillPrice ?? null,
      });
    } catch (err: any) {
      this.metrics.inc('trading_order_errors_total', { exchange: order.exchange, reason: String(err?.code || 'REFRESH_ERROR') });
      throw httpError(502, 'ORDER_REFRESH_FAILED', err?.message || 'Order refresh failed');
    }

    const refreshed = await this.orderRepo.findOwned(orderId, userId);
    return refreshed ? toTradingOrder(refreshed) : null;
  }

  public async refreshOpenOrders(limit = 100): Promise<number> {
    const open = await this.orderRepo.findOpen('LIVE', limit);
    let refreshed = 0;
    for (const order of open) {
      try {
        await this.refreshOrder(order.userId, order.id);
        refreshed++;
      } catch {
      }
    }
    return refreshed;
  }

  public async getBalances(userId: string, accountId: string, marketType: MarketType = 'SPOT'): Promise<TradingBalance[]> {
    const account = await this.accountRepo.findOwned(accountId, userId);
    if (!account) {
      throw httpError(404, 'ACCOUNT_NOT_FOUND', 'Exchange account not found or unauthorized');
    }
    const mode = (account.mode as TradingMode) || 'PAPER';
    const client = this.buildClient(account, mode);
    try {
      return await client.getBalances(marketType);
    } catch (err: any) {
      throw httpError(502, 'BALANCE_FETCH_FAILED', err?.message || 'Failed to fetch balances');
    }
  }

  public async validateAccount(
    userId: string,
    accountId: string,
    ipAddress?: string
  ): Promise<{ ok: boolean; error?: string; validatedAt?: number }> {
    const account = await this.accountRepo.findOwned(accountId, userId);
    if (!account) {
      throw httpError(404, 'ACCOUNT_NOT_FOUND', 'Exchange account not found or unauthorized');
    }

    if (account.mode !== 'LIVE') {
      return { ok: true, validatedAt: account.lastValidatedAt ? Number(account.lastValidatedAt) : undefined };
    }

    let client: TradingClient;
    try {
      client = this.buildClient(account, 'LIVE');
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to build the exchange client' };
    }

    try {
      if (client.validateCredentials) {
        const verification = await client.validateCredentials();
        if (!verification.ok) {
          this.metrics.inc('trading_order_errors_total', { exchange: account.exchange, reason: 'VALIDATION_ERROR' });
          return { ok: false, error: verification.error || 'Credential validation failed' };
        }
      } else {
        await client.getBalances('SPOT');
      }
    } catch (err: any) {
      this.metrics.inc('trading_order_errors_total', { exchange: account.exchange, reason: 'VALIDATION_ERROR' });
      return { ok: false, error: err?.message || 'Credential validation failed' };
    }

    const validatedAt = Date.now();
    await this.accountRepo.update(accountId, userId, { lastValidatedAt: validatedAt });
    await this.db.addAuditLog({
      userId,
      action: 'EXCHANGE_ACCOUNT_VALIDATED',
      resource: 'exchange_account',
      resourceId: accountId,
      details: { exchange: account.exchange },
      ipAddress,
    });

    return { ok: true, validatedAt };
  }

  private buildClient(account: ExchangeAccount, mode: TradingMode): TradingClient {
    const exchange = account.exchange as ExchangeId;

    if (mode === 'PAPER') {
      return new PaperTradingClient(exchange);
    }

    if (!LIVE_SUPPORTED_EXCHANGES.includes(exchange)) {
      throw httpError(400, 'LIVE_TRADING_UNSUPPORTED', `Live trading is not supported for ${exchange} yet. Use paper mode instead.`);
    }

    const apiKey = this.crypto.decrypt(account.apiKeyEnc);
    const apiSecret = this.crypto.decrypt(account.apiSecretEnc);
    const passphrase = account.passphraseEnc ? this.crypto.decrypt(account.passphraseEnc) : undefined;

    switch (exchange) {
      case 'BINANCE':
        return new BinanceTradingClient(apiKey, apiSecret);
      case 'BYBIT':
        return new BybitTradingClient(apiKey, apiSecret);
      case 'MEXC':
        return new MexcTradingClient(apiKey, apiSecret);
      case 'GATE':
        return new GateTradingClient(apiKey, apiSecret);
      case 'ASTERDEX':
        return new AsterdexTradingClient(apiKey, apiSecret);
      case 'HYPERLIQUID':
        return new HyperliquidTradingClient(apiKey, apiSecret);
      case 'OKX':
        return new OkxTradingClient(apiKey, apiSecret, this.requirePassphrase(passphrase, 'OKX'));
      case 'KUCOIN':
        return new KucoinTradingClient(apiKey, apiSecret, this.requirePassphrase(passphrase, 'KuCoin'));
      case 'BITGET':
        return new BitgetTradingClient(apiKey, apiSecret, this.requirePassphrase(passphrase, 'Bitget'));
      default:
        throw httpError(400, 'LIVE_TRADING_UNSUPPORTED', `Live trading is not supported for ${exchange} yet. Use paper mode instead.`);
    }
  }

  private requirePassphrase(passphrase: string | undefined, exchangeName: string): string {
    if (!passphrase) {
      throw httpError(400, 'PASSPHRASE_REQUIRED', `${exchangeName} live trading requires an API passphrase.`);
    }
    return passphrase;
  }
}
