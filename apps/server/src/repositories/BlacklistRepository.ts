import { Op } from 'sequelize';
import { BlacklistEntry } from '../models/BlacklistEntry.js';

export class BlacklistRepository {
  async findAll(): Promise<BlacklistEntry[]> {
    return BlacklistEntry.findAll({ order: [['added_at', 'DESC']] });
  }

  async findBySymbol(symbol: string): Promise<BlacklistEntry | null> {
    return BlacklistEntry.findOne({ where: { symbol } });
  }

  async findByExchange(exchange: string): Promise<BlacklistEntry[]> {
    return BlacklistEntry.findAll({ where: { exchange } });
  }

  async findSymbols(): Promise<string[]> {
    const entries = await BlacklistEntry.findAll({ where: { symbol: { [Op.ne]: null } } });
    return entries.map((e) => e.symbol).filter(Boolean) as string[];
  }

  async findExchanges(): Promise<string[]> {
    const entries = await BlacklistEntry.findAll({ where: { exchange: { [Op.ne]: null } } });
    return entries.map((e) => e.exchange).filter(Boolean) as string[];
  }

  async create(data: { id: string; symbol?: string; exchange?: string; category?: string; reason?: string }): Promise<BlacklistEntry> {
    return BlacklistEntry.create({ ...data, addedAt: Date.now() } as any);
  }

  async delete(id: string): Promise<void> {
    await BlacklistEntry.destroy({ where: { id } });
  }
}
