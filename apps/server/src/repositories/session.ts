import crypto from 'crypto';
import { Op } from 'sequelize';
import { Session, User } from '../models/index.js';
import type { UserProfile } from '../types/index.js';
import { toUserProfile } from './user.js';

export const sessionRepo = {
  async create(
    userId: string,
    tokenHash: string,
    expiresAt: number,
    ipAddress?: string,
    userAgent?: string,
    fingerprintHash?: string,
  ): Promise<void> {
    const id = `sess_${crypto.randomBytes(8).toString('hex')}`;
    await Session.create({
      id,
      tokenHash,
      userId,
      expiresAt,
      ipAddress,
      userAgent,
      fingerprintHash,
      createdAt: Date.now(),
    } as any);
  },

  async findByTokenHash(tokenHash: string): Promise<{ session: any; user: UserProfile } | null> {
    const session = await Session.findOne({
      where: { tokenHash },
      include: [{ model: User, as: 'User', required: true }],
    });
    if (!session) return null;
    const user = (session as any).User as User;
    return {
      session: {
        id: session.id,
        tokenHash: session.tokenHash,
        userId: session.userId,
        expiresAt: Number(session.expiresAt),
        revokedAt: session.revokedAt ? Number(session.revokedAt) : null,
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
        fingerprintHash: session.fingerprintHash,
      },
      user: toUserProfile(user),
    };
  },

  async revoke(tokenHash: string): Promise<void> {
    await Session.update({ revokedAt: Date.now() }, { where: { tokenHash } });
  },

  async revokeAllByUser(userId: string): Promise<void> {
    await Session.update({ revokedAt: Date.now() }, { where: { userId, revokedAt: null } });
  },

  async cleanupExpired(): Promise<void> {
    await Session.destroy({
      where: {
        [Op.or]: [{ expiresAt: { [Op.lt]: Date.now() } }, { revokedAt: { [Op.ne]: null } }],
      },
    });
  },

  async countActive(userId: string): Promise<number> {
    return Session.count({ where: { userId, revokedAt: null } });
  },

  async revokeOldest(userId: string): Promise<void> {
    const sessions = await Session.findAll({
      where: { userId, revokedAt: null },
      order: [['createdAt', 'ASC']],
      limit: 1,
    });
    if (sessions.length > 0) {
      await this.revoke(sessions[0].tokenHash);
    }
  },
};

export default sessionRepo;
