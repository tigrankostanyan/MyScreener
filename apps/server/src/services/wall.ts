import { wallRepo, userRepo } from '../repositories/index.js';
import { WallEngine } from './wall-engine/WallEngine.js';
import type { MarketType } from '../types/index.js';

export const wallService = {
  getActive(symbol?: string, marketType?: MarketType) {
    return WallEngine.getInstance().getActiveWalls(symbol, marketType);
  },

  async getHistory(symbol?: string, exchange?: string, limit = 100) {
    return wallRepo.findHistory(symbol, exchange, Math.min(limit, 500));
  },

  async getDailyAggregates(days = 30) {
    return wallRepo.findDailyAggregates(Math.min(days, 90));
  },

  getConfig() {
    return WallEngine.getInstance().getConfig();
  },

  async updateConfig(userId: string, body: Record<string, any>, ipAddress?: string) {
    const wallEngine = WallEngine.getInstance();
    const userPatch: Record<string, any> = {};

    if (typeof body.minVolumeUsd === 'number') {
      userPatch.wallMinVolumeDefaultUsd = body.minVolumeUsd;
    }
    if (typeof body.maxDistancePercent === 'number') {
      userPatch.wallDistanceDefaultPercent = body.maxDistancePercent;
    }
    if (typeof body.crossExchangeAggregation === 'boolean') {
      userPatch.defaultCrossExchangeAggregation = body.crossExchangeAggregation;
    }

    if (Object.keys(userPatch).length > 0 && userId) {
      await userRepo.updateSettings(userPatch, userId);
    }

    if (body.crossExchangeAggregation === true && !wallEngine.getConfig().crossExchangeAggregation) {
      wallEngine.setConfig({ crossExchangeAggregation: true });
    }

    await userRepo.addAuditLog({
      userId,
      action: 'WALL_CONFIG_UPDATE',
      resource: 'WALL_ENGINE',
      details: body,
      ipAddress,
    });

    return {
      ...wallEngine.getConfig(),
      ...(typeof body.minVolumeUsd === 'number' ? { minVolumeUsd: body.minVolumeUsd } : {}),
      ...(typeof body.maxDistancePercent === 'number'
        ? { maxDistancePercent: body.maxDistancePercent }
        : {}),
      ...(typeof body.crossExchangeAggregation === 'boolean'
        ? { crossExchangeAggregation: body.crossExchangeAggregation }
        : {}),
    };
  },
};

export default wallService;
