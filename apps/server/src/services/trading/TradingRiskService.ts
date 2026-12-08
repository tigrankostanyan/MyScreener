import { ExchangeId, MarketType } from '../../types/index.js';
import { OrderType } from '../../types/trading.js';
import { DatabaseService } from '../../db/database.js';
import { TradingOrderRepository } from '../../repositories/TradingOrderRepository.js';
import { MarketStateService } from '../market-data/MarketStateService.js';
import { getPlanDefinition } from '../billing/planConfig.js';

export interface OrderNotionalInput {
  symbol: string;
  marketType: MarketType;
  type: OrderType;
  price?: number;
  quantity: number;
}

export interface TradingRiskLimits {
  maxOrderNotionalUsd: number;
  maxDailyNotionalUsd: number;
  dailyNotionalUsd: number;
  tradingHalted: boolean;
}

export class TradingRiskService {
  private static instance: TradingRiskService;
  private readonly db = DatabaseService.getInstance();
  private readonly orderRepo = new TradingOrderRepository();
  private readonly marketState = MarketStateService.getInstance();

  private constructor() {}

  public static getInstance(): TradingRiskService {
    if (!TradingRiskService.instance) {
      TradingRiskService.instance = new TradingRiskService();
    }
    return TradingRiskService.instance;
  }

  public isHalted(): boolean {
    const flag = (process.env.TRADING_KILL_SWITCH || '').trim().toLowerCase();
    return flag === 'true' || flag === '1' || flag === 'yes';
  }

  public async sumTodayNotional(userId: string): Promise<number> {
    const orders = await this.orderRepo.findToday(userId);
    return orders.reduce((sum, order) => {
      const price = order.avgFillPrice != null
        ? Number(order.avgFillPrice)
        : order.price != null ? Number(order.price) : 0;
      const quantity = Number(order.filledQuantity) > 0 ? Number(order.filledQuantity) : Number(order.quantity);
      return sum + price * quantity;
    }, 0);
  }

  public async computeNotional(exchange: ExchangeId, input: OrderNotionalInput): Promise<number | null> {
    if (input.type === 'LIMIT') {
      return input.price && input.price > 0 ? input.price * input.quantity : null;
    }
    const ticker = await this.marketState.getTicker(exchange, input.marketType, input.symbol);
    const last = ticker?.lastPrice;
    if (!last || !Number.isFinite(last) || last <= 0) return null;
    return last * input.quantity;
  }

  public async getLimits(userId: string): Promise<TradingRiskLimits> {
    const subscription = await this.db.getUserSubscription(userId);
    const plan = getPlanDefinition(subscription.plan);
    return {
      maxOrderNotionalUsd: plan.limits.maxOrderNotionalUsd,
      maxDailyNotionalUsd: plan.limits.maxDailyNotionalUsd,
      dailyNotionalUsd: await this.sumTodayNotional(userId),
      tradingHalted: this.isHalted(),
    };
  }
}
