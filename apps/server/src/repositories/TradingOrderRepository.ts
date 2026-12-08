import { Op } from 'sequelize';
import { TradingOrder } from '../models/TradingOrder.js';

export class TradingOrderRepository {
  async findByUser(userId: string, options: { accountId?: string; status?: string; limit?: number } = {}): Promise<TradingOrder[]> {
    const where: any = { userId };
    if (options.accountId) where.accountId = options.accountId;
    if (options.status) where.status = options.status;
    return TradingOrder.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: options.limit ?? 100,
    });
  }

  async findById(id: string): Promise<TradingOrder | null> {
    return TradingOrder.findByPk(id);
  }

  async findOwned(id: string, userId: string): Promise<TradingOrder | null> {
    return TradingOrder.findOne({ where: { id, userId } });
  }

  async findOpen(mode?: string, limit = 100): Promise<TradingOrder[]> {
    const where: any = { status: { [Op.in]: ['NEW', 'PARTIALLY_FILLED'] } };
    if (mode) where.mode = mode;
    return TradingOrder.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
    });
  }

  async countToday(userId: string): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    return TradingOrder.count({ where: { userId, createdAt: { [Op.gte]: startOfDay.getTime() } } });
  }

  async findToday(userId: string): Promise<TradingOrder[]> {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    return TradingOrder.findAll({ where: { userId, createdAt: { [Op.gte]: startOfDay.getTime() } } });
  }

  async create(data: {
    id: string;
    userId: string;
    accountId: string;
    exchange: string;
    marketType: string;
    symbol: string;
    side: string;
    type: string;
    timeInForce: string;
    quantity: number;
    price?: number | null;
    status: string;
    mode: string;
    filledQuantity?: number;
    avgFillPrice?: number | null;
    clientOrderId?: string | null;
    exchangeOrderId?: string | null;
    error?: string | null;
  }): Promise<TradingOrder> {
    const now = Date.now();
    return TradingOrder.create({ ...data, createdAt: now, updatedAt: now } as any);
  }

  async update(id: string, userId: string, data: Partial<{
    status: string;
    filledQuantity: number;
    avgFillPrice: number | null;
    exchangeOrderId: string | null;
    error: string | null;
  }>): Promise<void> {
    await TradingOrder.update({ ...data, updatedAt: Date.now() }, { where: { id, userId } });
  }
}
