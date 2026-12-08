import { Op } from 'sequelize';
import { NotificationDelivery } from '../models/NotificationDelivery.js';

export class NotificationDeliveryRepository {
  async findPending(limit = 25): Promise<NotificationDelivery[]> {
    return NotificationDelivery.findAll({
      where: { status: { [Op.in]: ['pending', 'sending'] }, nextAttemptAt: { [Op.or]: [{ [Op.lte]: Date.now() }, null] } },
      order: [['created_at', 'ASC']],
      limit,
    });
  }

  async findById(id: string): Promise<NotificationDelivery | null> {
    return NotificationDelivery.findByPk(id);
  }

  async findByStatus(status: string, limit = 100): Promise<NotificationDelivery[]> {
    return NotificationDelivery.findAll({ where: { status }, order: [['created_at', 'DESC']], limit });
  }

  async findFailed(limit = 100): Promise<NotificationDelivery[]> {
    return this.findByStatus('failed', limit);
  }

  async countRecentByUser(userId: string, hours = 24): Promise<number> {
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    return NotificationDelivery.count({ where: { userId, createdAt: { [Op.gte]: cutoff } } });
  }

  async create(data: Partial<NotificationDelivery> & { id: string; userId: string; channel: string }): Promise<NotificationDelivery> {
    return NotificationDelivery.create({ ...data, createdAt: Date.now(), attempts: 0 } as any);
  }

  async update(id: string, data: Partial<NotificationDelivery>): Promise<void> {
    await NotificationDelivery.update(data as any, { where: { id } });
  }
}
