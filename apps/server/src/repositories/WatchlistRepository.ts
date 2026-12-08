import { Op } from 'sequelize';
import { Watchlist } from '../models/Watchlist.js';
import { WatchlistItem } from '../models/WatchlistItem.js';

export class WatchlistRepository {
  async findByUser(userId: string): Promise<Watchlist[]> {
    return Watchlist.findAll({ where: { userId }, order: [['createdAt', 'ASC']] });
  }

  async findById(id: string, userId: string): Promise<Watchlist | null> {
    return Watchlist.findOne({ where: { id, userId } });
  }

  async create(data: { id: string; userId: string; name?: string }): Promise<Watchlist> {
    return Watchlist.create({ ...data, createdAt: Date.now() } as any);
  }

  async delete(id: string, userId: string): Promise<boolean> {
    const owned = await this.findById(id, userId);
    if (!owned) return false;
    await WatchlistItem.destroy({ where: { watchlistId: id } });
    const deleted = await Watchlist.destroy({ where: { id, userId } });
    return deleted > 0;
  }

  async findItems(watchlistId: string): Promise<WatchlistItem[]> {
    return WatchlistItem.findAll({ where: { watchlistId }, order: [['added_at', 'ASC']] });
  }

  async findItemsByWatchlistIds(watchlistIds: string[]): Promise<WatchlistItem[]> {
    if (watchlistIds.length === 0) return [];
    return WatchlistItem.findAll({
      where: { watchlistId: { [Op.in]: watchlistIds } },
      order: [['added_at', 'ASC']],
    });
  }

  async addItem(data: { id: string; watchlistId: string; symbol?: string; exchange?: string; marketType?: string; notes?: string }): Promise<WatchlistItem> {
    return WatchlistItem.create({ ...data, addedAt: Date.now() } as any);
  }

  async removeItem(id: string, watchlistId: string): Promise<boolean> {
    const deleted = await WatchlistItem.destroy({ where: { id, watchlistId } });
    return deleted > 0;
  }

  async removeItemByUnique(
    watchlistId: string,
    symbol: string,
    exchange: string,
    marketType: string
  ): Promise<boolean> {
    const deleted = await WatchlistItem.destroy({
      where: { watchlistId, symbol, exchange, marketType },
    });
    return deleted > 0;
  }
}
