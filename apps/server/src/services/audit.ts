import { userRepo } from '../repositories/index.js';
import type { AuditLogEntry } from '../types/index.js';

export const auditService = {
  async list(userId: string, role: string | undefined, limit = 50): Promise<AuditLogEntry[]> {
    const capped = Math.min(limit, 200);
    const scopeUserId = (role || '').toUpperCase() === 'ADMIN' ? undefined : userId;
    return userRepo.getAuditLogs(capped, scopeUserId);
  },
};

export default auditService;
