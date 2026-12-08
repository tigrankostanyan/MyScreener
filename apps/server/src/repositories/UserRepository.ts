import { literal, Op } from 'sequelize';
import { User } from '../models/User.js';
import { UserSettings } from '../models/UserSettings.js';
import { AuditLog } from '../models/AuditLog.js';
import { SavedFilterPreset } from '../models/SavedFilterPreset.js';

export class UserRepository {
  async findById(id: string): Promise<User | null> {
    return User.findByPk(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return User.findOne({ where: { email: email.toLowerCase().trim() } });
  }

  async create(data: {
    id: string;
    email?: string;
    passwordHash?: string;
    passwordSalt?: string;
    name?: string;
    role?: string;
    trialStartDate?: number;
    trialEndDate?: number;
  }): Promise<User> {
    return User.create({ ...data, createdAt: Date.now(), updatedAt: Date.now() } as any);
  }

  async update(id: string, data: Partial<{ email: string; name: string; role: string; passwordHash: string; passwordSalt: string }>): Promise<void> {
    await User.update({ ...data, updatedAt: Date.now() }, { where: { id } });
  }

  async updateRole(id: string, role: string): Promise<void> {
    await User.update({ role, updatedAt: Date.now() }, { where: { id } });
  }

  async findAll(): Promise<User[]> {
    return User.findAll({
      where: { email: { [Op.not]: null } },
      attributes: ['id', 'email', 'name', 'role', 'createdAt'],
      order: [['createdAt', 'DESC']],
    });
  }

  async findSettings(userId: string): Promise<UserSettings | null> {
    return UserSettings.findOne({ where: { userId } });
  }

  async upsertSettings(userId: string, settings: Record<string, any>): Promise<UserSettings> {
    const existing = await this.findSettings(userId);
    if (existing) {
      await UserSettings.update({ ...settings, updatedAt: Date.now() }, { where: { userId } });
      return (await this.findSettings(userId))!;
    }
    return UserSettings.create({ id: `set_${userId}`, userId, ...settings, updatedAt: Date.now() } as any);
  }

  async createAuditLog(data: {
    id: string;
    userId?: string;
    action?: string;
    resource?: string;
    resourceId?: string;
    detailsJson?: string;
    ipAddress?: string;
  }): Promise<AuditLog> {
    return AuditLog.create({ ...data, createdAt: Date.now() } as any);
  }

  async findAuditLogs(limit = 100, userId?: string): Promise<AuditLog[]> {
    const where: any = {};
    if (userId) where.userId = userId;
    return AuditLog.findAll({ where, order: [['created_at', 'DESC']], limit });
  }

  async findPresets(userId: string): Promise<SavedFilterPreset[]> {
    return SavedFilterPreset.findAll({ where: { userId }, order: [['createdAt', 'ASC']] });
  }

  async createPreset(data: { id: string; userId: string; name?: string; isDefault?: number; filtersJson?: string }): Promise<SavedFilterPreset> {
    return SavedFilterPreset.create({ ...data, createdAt: Date.now() } as any);
  }

  async deletePreset(id: string, userId: string): Promise<boolean> {
    const deleted = await SavedFilterPreset.destroy({ where: { id, userId } });
    return deleted > 0;
  }
}
