import { Op } from 'sequelize';
import { DetectedWall } from '../models/DetectedWall.js';
import { WallHistory } from '../models/WallHistory.js';
import { DailyWallAggregate } from '../models/DailyWallAggregate.js';

export class DetectedWallRepository {
  async findAllActive(): Promise<DetectedWall[]> {
    return DetectedWall.findAll({ where: { state: { [Op.in]: ['FORMING', 'CONFIRMED'] } } });
  }

  async findBySymbolExchange(symbol: string, exchange: string): Promise<DetectedWall[]> {
    return DetectedWall.findAll({ where: { symbol, exchange, state: { [Op.in]: ['FORMING', 'CONFIRMED'] } } });
  }

  async findById(id: string): Promise<DetectedWall | null> {
    return DetectedWall.findByPk(id);
  }

  async upsert(wall: Partial<DetectedWall> & { id: string }): Promise<void> {
    const now = Date.now();
    await DetectedWall.upsert({
      ...wall,
      createdAt: wall.createdAt ?? now,
      updatedAt: now,
    } as any);
  }

  async updateState(id: string, state: string, extra: Partial<Record<string, unknown>> = {}): Promise<void> {
    await DetectedWall.update({ state, ...extra, updatedAt: Date.now() } as any, { where: { id } });
  }

  async delete(id: string): Promise<void> {
    await DetectedWall.destroy({ where: { id } });
  }

  async countActive(): Promise<number> {
    return DetectedWall.count({ where: { state: { [Op.in]: ['FORMING', 'CONFIRMED'] } } });
  }
}

export class WallHistoryRepository {
  async create(data: Record<string, unknown> & { id: string }): Promise<WallHistory> {
    const existing = await WallHistory.findByPk(data.id);
    if (existing) {
      await WallHistory.update({ ...data, createdAt: Date.now() } as any, { where: { id: data.id } });
      return (await WallHistory.findByPk(data.id))!;
    }
    return WallHistory.create({ ...data, createdAt: Date.now() } as any);
  }

  async findRecent(symbol?: string, exchange?: string, limit = 100): Promise<WallHistory[]> {
    const where: any = {};
    if (symbol) where.symbol = symbol;
    if (exchange) where.exchange = exchange;
    return WallHistory.findAll({ where, order: [['createdAt', 'DESC']], limit });
  }

  async cleanOld(retentionDays = 90): Promise<number> {
    const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
    await DetectedWall.destroy({ where: { updatedAt: { [Op.lt]: cutoff } } });
    return WallHistory.destroy({ where: { createdAt: { [Op.lt]: cutoff } } });
  }

  async findDaily(
    date: string,
    symbol: string,
    exchange: string,
    marketType: string
  ): Promise<DailyWallAggregate | null> {
    return DailyWallAggregate.findOne({ where: { date, symbol, exchange, marketType } });
  }

  async upsertDaily(date: string, data: Record<string, unknown>): Promise<void> {
    const existing = await this.findDaily(
      date,
      data.symbol as string,
      data.exchange as string,
      data.marketType as string
    );
    if (existing) {
      await DailyWallAggregate.update(data as any, { where: { id: existing.id } });
    } else {
      await DailyWallAggregate.create({
        ...data,
        id: `agg_${date}_${data.symbol}_${data.exchange}_${data.marketType}`,
        createdAt: Date.now(),
      } as any);
    }
  }

  async findRecentAggregates(days = 30): Promise<DailyWallAggregate[]> {
    return DailyWallAggregate.findAll({ order: [['date', 'DESC']], limit: days * 20 });
  }
}
