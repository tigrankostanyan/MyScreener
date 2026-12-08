import type { Request, Response } from 'express';
import catchAsync from '../utils/catchAsync.js';
import { wallService } from '../services/wall.js';
import type { MarketType } from '../types/index.js';

export const wallController = {
  active: (req: Request, res: Response): void => {
    const symbol = req.query.symbol as string | undefined;
    const marketType = req.query.marketType as MarketType | undefined;
    const walls = wallService.getActive(symbol, marketType);
    res.json({ count: walls.length, data: walls });
  },

  history: catchAsync(async (req, res) => {
    const symbol = req.query.symbol as string | undefined;
    const exchange = req.query.exchange as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 100;
    const history = await wallService.getHistory(symbol, exchange, limit);
    res.json({ count: history.length, data: history });
  }),

  dailyAggregates: catchAsync(async (req, res) => {
    const days = req.query.days ? parseInt(req.query.days as string, 10) : 30;
    const aggregates = await wallService.getDailyAggregates(days);
    res.json({ count: aggregates.length, data: aggregates });
  }),

  getConfig: (_req: Request, res: Response): void => {
    res.json(wallService.getConfig());
  },

  setConfig: catchAsync(async (req, res) => {
    const config = await wallService.updateConfig(req.user!.id, req.body, req.ip);
    res.json({ status: 'ok', config });
  }),
};

export default wallController;
