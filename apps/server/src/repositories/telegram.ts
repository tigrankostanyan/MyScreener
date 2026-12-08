import crypto from 'crypto';
import { TelegramLinkToken, UserTelegramLink as UserTelegramLinkModel, UserSettings } from '../models/index.js';
import type { UserTelegramLink } from '../types/index.js';

function toTelegramLink(l: any): UserTelegramLink {
  return {
    userId: l.userId,
    telegramChatId: l.telegramChatId,
    telegramUserId: l.telegramUserId,
    telegramUsername: l.telegramUsername || undefined,
    linkedAt: Number(l.linkedAt),
    enabled: Boolean(l.enabled),
  };
}

export const telegramRepo = {
  async createLinkToken(
    userId: string,
    tokenHash: string,
    ttlMs = 10 * 60 * 1000,
  ): Promise<{ id: string; expiresAt: number }> {
    const id = `tgl_${crypto.randomBytes(6).toString('hex')}`;
    const expiresAt = Date.now() + ttlMs;
    await TelegramLinkToken.create({
      id,
      userId,
      tokenHash,
      expiresAt,
      createdAt: Date.now(),
    } as any);
    return { id, expiresAt };
  },

  async findTokenByHash(
    tokenHash: string,
  ): Promise<{
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: number;
    usedAt: number | null;
    createdAt: number;
  } | null> {
    const token = await TelegramLinkToken.findOne({ where: { tokenHash } });
    if (!token) return null;
    return {
      id: token.id,
      userId: token.userId,
      tokenHash: token.tokenHash,
      expiresAt: Number(token.expiresAt),
      usedAt: token.usedAt ? Number(token.usedAt) : null,
      createdAt: Number(token.createdAt),
    };
  },

  async markTokenUsed(tokenId: string): Promise<void> {
    await TelegramLinkToken.update({ usedAt: Date.now() }, { where: { id: tokenId } });
  },

  async findByUser(userId: string): Promise<UserTelegramLink | null> {
    const link = await UserTelegramLinkModel.findByPk(userId);
    return link ? toTelegramLink(link) : null;
  },

  async findByTelegramUserId(telegramUserId: string): Promise<UserTelegramLink | null> {
    const link = await UserTelegramLinkModel.findOne({ where: { telegramUserId } });
    return link ? toTelegramLink(link) : null;
  },

  async findByChatId(chatId: string): Promise<UserTelegramLink | null> {
    const link = await UserTelegramLinkModel.findOne({ where: { telegramChatId: chatId } });
    return link ? toTelegramLink(link) : null;
  },

  async saveLink(link: {
    userId: string;
    telegramChatId: string;
    telegramUserId: string;
    telegramUsername?: string;
    enabled?: boolean;
  }): Promise<UserTelegramLink> {
    const now = Date.now();
    const existing = await UserTelegramLinkModel.findByPk(link.userId);
    let saved: UserTelegramLinkModel;
    if (existing) {
      await UserTelegramLinkModel.update({ ...link, updatedAt: now } as any, {
        where: { userId: link.userId },
      });
      saved = (await UserTelegramLinkModel.findByPk(link.userId))!;
    } else {
      saved = await UserTelegramLinkModel.create({ ...link, linkedAt: now, updatedAt: now } as any);
    }

    await UserSettings.update(
      { telegramChatId: String(link.telegramChatId), updatedAt: now },
      { where: { userId: link.userId } },
    );

    return toTelegramLink(saved);
  },

  async disconnect(userId: string): Promise<void> {
    await UserTelegramLinkModel.destroy({ where: { userId } });
    await UserSettings.update({ telegramChatId: null }, { where: { userId } });
  },
};

export default telegramRepo;
