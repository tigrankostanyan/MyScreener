import crypto from 'crypto';
import { Op } from 'sequelize';
import { Watchlist, WatchlistItem } from '../models/index.js';
import type { Watchlist as WatchlistType, WatchlistItem as WatchlistItemType } from '../types/index.js';

function genId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function toWatchlist(w: any, items: any[]): WatchlistType {
  return {
    id: w.id,
    name: w.name,
    items: items.map((i: any) => ({
      id: i.id,
      symbol: i.symbol,
      exchange: i.exchange as any,
      marketType: i.marketType as any,
      notes: (i.notes as string) || undefined,
      addedAt: Number(i.addedAt),
    })),
    createdAt: Number(w.createdAt),
  };
}

export const watchlistRepo = {
  async findByUser(userId: string): Promise<WatchlistType[]> {
    const wls = await Watchlist.findAll({ where: { userId }, order: [['createdAt', 'ASC']] });
    if (wls.length === 0) return [];

    const allItems = await WatchlistItem.findAll({
      where: { watchlistId: { [Op.in]: wls.map((w) => w.id) } },
      order: [['added_at', 'ASC']],
    });

    const itemsByWl = new Map<string, any[]>();
    for (const item of allItems) {
      const list = itemsByWl.get(item.watchlistId) || [];
      list.push(item);
      itemsByWl.set(item.watchlistId, list);
    }

    return wls.map((wl) => toWatchlist(wl, itemsByWl.get(wl.id) || []));
  },

  async findById(watchlistId: string, userId: string): Promise<WatchlistType | null> {
    const wl = await Watchlist.findOne({ where: { id: watchlistId, userId } });
    if (!wl) return null;
    const items = await WatchlistItem.findAll({
      where: { watchlistId: wl.id },
      order: [['added_at', 'ASC']],
    });
    return toWatchlist(wl, items);
  },

  async create(name: string, userId: string): Promise<WatchlistType> {
    const id = genId('wl');
    const createdAt = Date.now();
    await Watchlist.create({ id, userId, name, createdAt } as any);
    return { id, name, items: [], createdAt };
  },

  async delete(watchlistId: string, userId: string): Promise<boolean> {
    const owned = await Watchlist.findOne({ where: { id: watchlistId, userId } });
    if (!owned) return false;
    await WatchlistItem.destroy({ where: { watchlistId } });
    const deleted = await Watchlist.destroy({ where: { id: watchlistId, userId } });
    return deleted > 0;
  },

  async addItem(
    watchlistId: string,
    item: Omit<WatchlistItemType, 'id' | 'addedAt'>,
    userId: string,
  ): Promise<WatchlistItemType | null> {
    const wl = await Watchlist.findOne({ where: { id: watchlistId, userId } });
    if (!wl) return null;
    const id = genId('wli');
    const addedAt = Date.now();
    const created = await WatchlistItem.create({
      id,
      watchlistId,
      symbol: item.symbol,
      exchange: item.exchange,
      marketType: item.marketType,
      notes: item.notes,
      addedAt,
    } as any);
    return {
      id: created.id,
      symbol: created.symbol,
      exchange: created.exchange as any,
      marketType: created.marketType as any,
      notes: created.notes || undefined,
      addedAt: Number(created.addedAt),
    };
  },

  async removeItem(
    watchlistId: string,
    symbol: string,
    exchange: string,
    marketType: string,
    userId: string,
  ): Promise<boolean> {
    const wl = await Watchlist.findOne({ where: { id: watchlistId, userId } });
    if (!wl) return false;
    const deleted = await WatchlistItem.destroy({
      where: { watchlistId, symbol, exchange, marketType },
    });
    return deleted > 0;
  },
};

export default watchlistRepo;
