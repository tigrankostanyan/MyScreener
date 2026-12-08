import { watchlistRepo } from '../repositories/index.js';
import { EntitlementService } from './billing/EntitlementService.js';
import { AppError } from '../utils/appError.js';
import type { Watchlist, WatchlistItem } from '../types/index.js';

export const watchlistService = {
  async list(userId: string): Promise<Watchlist[]> {
    return watchlistRepo.findByUser(userId);
  },

  async create(name: string, userId: string): Promise<Watchlist> {
    return watchlistRepo.create(name, userId);
  },

  async remove(watchlistId: string, userId: string): Promise<void> {
    const deleted = await watchlistRepo.delete(watchlistId, userId);
    if (!deleted) {
      throw new AppError('Watchlist not found or unauthorized', 404, 'NOT_FOUND');
    }
  },

  async addItem(
    watchlistId: string,
    body: Omit<WatchlistItem, 'id' | 'addedAt'>,
    userId: string,
  ): Promise<{ allowed: false; payload: Record<string, any> } | { allowed: true; item: WatchlistItem }> {
    const check = await EntitlementService.getInstance().canAddWatchlistItem(
      userId,
      body.exchange,
    );
    if (!check.allowed) {
      return {
        allowed: false,
        payload: {
          error: check.code || 'PLAN_LIMIT_REACHED',
          message: check.reason,
          limit: check.limit,
          currentUsage: check.currentUsage,
        },
      };
    }

    const item = await watchlistRepo.addItem(watchlistId, body, userId);
    if (!item) {
      throw new AppError('Watchlist not found or unauthorized', 404, 'NOT_FOUND');
    }
    return { allowed: true, item };
  },

  async removeItem(
    watchlistId: string,
    symbol: string,
    exchange: string,
    marketType: string,
    userId: string,
  ): Promise<void> {
    const removed = await watchlistRepo.removeItem(
      watchlistId,
      symbol,
      exchange,
      marketType,
      userId,
    );
    if (!removed) {
      throw new AppError('Watchlist not found or unauthorized', 404, 'NOT_FOUND');
    }
  },
};

export default watchlistService;
