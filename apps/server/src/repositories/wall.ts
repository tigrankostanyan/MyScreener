import { Op } from 'sequelize';
import {
  DetectedWall as DetectedWallModel,
  WallHistory as WallHistoryModel,
  DailyWallAggregate as DailyWallAggregateModel,
} from '../models/index.js';
import type {
  DailyWallAggregate,
  DetectedWall,
  HistoricalWallRecord,
} from '../types/index.js';

function toHistoricalWall(w: any): HistoricalWallRecord {
  return {
    id: w.id,
    symbol: w.symbol,
    exchange: w.exchange as any,
    marketType: w.marketType as any,
    side: w.side as any,
    price: Number(w.price),
    volumeAmount: 0,
    volumeUsd: Number(w.volumeUsd),
    referencePrice: Number(w.referencePrice),
    distancePercent: Number(w.distancePercent),
    firstSeenAt: Number(w.firstSeenAt),
    lastSeenAt: Number(w.lastSeenAt),
    durationSeconds: Number(w.durationSeconds),
    state: (w.finalState as any) || 'CONFIRMED',
    initialVolumeUsd: Number(w.volumeUsd),
    peakVolumeUsd: Number(w.peakVolumeUsd) || Number(w.volumeUsd),
    remainingVolumeUsd: 0,
    isAggregated: Boolean(w.isAggregated),
    createdAt: Number(w.createdAt),
    updatedAt: Number(w.createdAt),
    fillPercentage: w.fillPercentage ? Number(w.fillPercentage) : undefined,
  };
}

function toDailyAggregate(a: any): DailyWallAggregate {
  return {
    id: a.id,
    date: a.date,
    symbol: a.symbol,
    exchange: a.exchange as any,
    marketType: a.marketType as any,
    wallCount: Number(a.wallCount),
    bidWallCount: Number(a.bidWallCount),
    askWallCount: Number(a.askWallCount),
    avgVolumeUsd: Number(a.avgVolumeUsd),
    peakVolumeUsd: Number(a.peakVolumeUsd),
    avgDurationSeconds: Number(a.avgDurationSeconds),
    filledCount: Number(a.filledCount),
    removedCount: Number(a.removedCount),
  };
}

export const wallRepo = {
  async saveWall(wall: DetectedWall): Promise<void> {
    const now = Date.now();
    await DetectedWallModel.upsert({
      ...wall,
      createdAt: wall.createdAt ?? now,
      updatedAt: now,
    } as any);
  },

  async recordHistoricalOutcome(
    wall: DetectedWall,
    finalState: 'REMOVED' | 'FILLED',
    fillPercentage = 0,
  ): Promise<void> {
    const historyId = `wh_${wall.id}`;
    const data = {
      id: historyId,
      symbol: wall.symbol,
      exchange: wall.exchange,
      marketType: wall.marketType,
      side: wall.side,
      price: wall.price,
      volumeUsd: wall.volumeUsd,
      referencePrice: wall.referencePrice,
      distancePercent: wall.distancePercent,
      firstSeenAt: wall.firstSeenAt,
      lastSeenAt: wall.lastSeenAt,
      durationSeconds: wall.durationSeconds,
      finalState,
      fillPercentage,
      peakVolumeUsd: wall.peakVolumeUsd,
      isAggregated: wall.isAggregated ? 1 : 0,
      createdAt: Date.now(),
    };

    const existing = await WallHistoryModel.findByPk(historyId);
    if (existing) {
      await WallHistoryModel.update(data as any, { where: { id: historyId } });
    } else {
      await WallHistoryModel.create(data as any);
    }

    await this.updateDailyAggregate(wall, finalState);
  },

  async updateDailyAggregate(wall: DetectedWall, finalState: 'REMOVED' | 'FILLED'): Promise<void> {
    const dateStr = new Date().toISOString().split('T')[0];
    const exchange = wall.isAggregated ? 'AGGREGATED' : wall.exchange;

    const existing = await DailyWallAggregateModel.findOne({
      where: { date: dateStr, symbol: wall.symbol, exchange, marketType: wall.marketType },
    });

    if (!existing) {
      await DailyWallAggregateModel.create({
        id: `agg_${dateStr}_${wall.symbol}_${exchange}_${wall.marketType}`,
        date: dateStr,
        symbol: wall.symbol,
        exchange,
        marketType: wall.marketType,
        wallCount: 1,
        bidWallCount: wall.side === 'BID' ? 1 : 0,
        askWallCount: wall.side === 'ASK' ? 1 : 0,
        avgVolumeUsd: wall.volumeUsd,
        peakVolumeUsd: wall.peakVolumeUsd,
        avgDurationSeconds: wall.durationSeconds,
        filledCount: finalState === 'FILLED' ? 1 : 0,
        removedCount: finalState === 'REMOVED' ? 1 : 0,
        createdAt: Date.now(),
      } as any);
    } else {
      const currentCount = existing.wallCount;
      const newCount = currentCount + 1;
      const newAvgVol = (existing.avgVolumeUsd * currentCount + wall.volumeUsd) / newCount;
      const newPeak = Math.max(existing.peakVolumeUsd, wall.peakVolumeUsd);
      const newAvgDur =
        (existing.avgDurationSeconds * currentCount + wall.durationSeconds) / newCount;

      await DailyWallAggregateModel.update(
        {
          wallCount: newCount,
          bidWallCount: existing.bidWallCount + (wall.side === 'BID' ? 1 : 0),
          askWallCount: existing.askWallCount + (wall.side === 'ASK' ? 1 : 0),
          avgVolumeUsd: newAvgVol,
          peakVolumeUsd: newPeak,
          avgDurationSeconds: newAvgDur,
          filledCount: existing.filledCount + (finalState === 'FILLED' ? 1 : 0),
          removedCount: existing.removedCount + (finalState === 'REMOVED' ? 1 : 0),
        } as any,
        { where: { id: existing.id } },
      );
    }
  },

  async findHistory(
    symbol?: string,
    exchange?: string,
    limit = 100,
  ): Promise<HistoricalWallRecord[]> {
    const where: any = {};
    if (symbol) where.symbol = symbol;
    if (exchange) where.exchange = exchange;
    const records = await WallHistoryModel.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
    });
    return records.map(toHistoricalWall);
  },

  async findDailyAggregates(days = 30): Promise<DailyWallAggregate[]> {
    const aggregates = await DailyWallAggregateModel.findAll({
      order: [['date', 'DESC']],
      limit: days * 20,
    });
    return aggregates.map(toDailyAggregate);
  },

  async cleanOldHistory(retentionDays = 90): Promise<number> {
    const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
    await DetectedWallModel.destroy({ where: { updatedAt: { [Op.lt]: cutoff } } });
    return WallHistoryModel.destroy({ where: { createdAt: { [Op.lt]: cutoff } } });
  },
};

export default wallRepo;
