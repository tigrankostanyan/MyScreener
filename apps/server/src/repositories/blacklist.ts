import crypto from 'crypto';
import { BlacklistEntry as BlacklistEntryModel } from '../models/index.js';
import type { BlacklistEntry } from '../types/index.js';

const listeners = new Set<() => void>();

function toBlacklistEntry(b: any): BlacklistEntry {
  return {
    id: b.id,
    symbol: (b.symbol as string) || undefined,
    exchange: (b.exchange as any) || undefined,
    category: (b.category as any) || undefined,
    reason: b.reason,
    addedAt: Number(b.addedAt),
  };
}

export const blacklistRepo = {
  onChange(listener: () => void): void {
    listeners.add(listener);
  },

  async findAll(): Promise<BlacklistEntry[]> {
    const entries = await BlacklistEntryModel.findAll({ order: [['added_at', 'DESC']] });
    return entries.map(toBlacklistEntry);
  },

  async create(entry: Omit<BlacklistEntry, 'id' | 'addedAt'>): Promise<BlacklistEntry> {
    const id = `blk_${crypto.randomBytes(6).toString('hex')}`;
    const created = await BlacklistEntryModel.create({
      id,
      ...entry,
      addedAt: Date.now(),
    } as any);
    for (const listener of listeners) listener();
    return { id, ...entry, addedAt: Number(created.addedAt) };
  },

  async delete(id: string): Promise<void> {
    await BlacklistEntryModel.destroy({ where: { id } });
    for (const listener of listeners) listener();
  },
};

export default blacklistRepo;
