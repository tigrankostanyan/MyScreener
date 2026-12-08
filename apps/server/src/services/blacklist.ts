import { blacklistRepo, userRepo } from '../repositories/index.js';
import type { BlacklistEntry } from '../types/index.js';

export const blacklistService = {
  async list(): Promise<BlacklistEntry[]> {
    return blacklistRepo.findAll();
  },

  async add(
    entry: Omit<BlacklistEntry, 'id' | 'addedAt'>,
    userId: string,
    ipAddress?: string,
  ): Promise<BlacklistEntry> {
    const created = await blacklistRepo.create(entry);
    await userRepo.addAuditLog({
      userId,
      action: 'BLACKLIST_ENTRY_ADDED',
      resource: 'BLACKLIST',
      resourceId: created.id,
      details: { symbol: created.symbol, exchange: created.exchange, reason: created.reason },
      ipAddress,
    });
    return created;
  },

  async remove(id: string, userId: string, ipAddress?: string): Promise<void> {
    await blacklistRepo.delete(id);
    await userRepo.addAuditLog({
      userId,
      action: 'BLACKLIST_ENTRY_REMOVED',
      resource: 'BLACKLIST',
      resourceId: id,
      ipAddress,
    });
  },
};

export default blacklistService;
