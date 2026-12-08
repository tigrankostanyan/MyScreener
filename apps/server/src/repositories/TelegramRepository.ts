import { TelegramLinkToken } from '../models/TelegramLinkToken.js';
import { UserTelegramLink } from '../models/UserTelegramLink.js';

export class TelegramRepository {

  async createToken(data: { id: string; userId: string; tokenHash: string; expiresAt: number }): Promise<TelegramLinkToken> {
    return TelegramLinkToken.create({ ...data, createdAt: Date.now() } as any);
  }

  async findTokenByHash(tokenHash: string): Promise<TelegramLinkToken | null> {
    return TelegramLinkToken.findOne({ where: { tokenHash } });
  }

  async markTokenUsed(id: string): Promise<void> {
    await TelegramLinkToken.update({ usedAt: Date.now() }, { where: { id } });
  }

  async findByUser(userId: string): Promise<UserTelegramLink | null> {
    return UserTelegramLink.findByPk(userId);
  }

  async findByTelegramUserId(telegramUserId: string): Promise<UserTelegramLink | null> {
    return UserTelegramLink.findOne({ where: { telegramUserId } });
  }

  async findByChatId(chatId: string): Promise<UserTelegramLink | null> {
    return UserTelegramLink.findOne({ where: { telegramChatId: chatId } });
  }

  async upsertLink(data: { userId: string; telegramChatId: string; telegramUserId: string; telegramUsername?: string; enabled?: boolean | number }): Promise<UserTelegramLink> {
    const now = Date.now();
    const existing = await this.findByUser(data.userId);
    if (existing) {
      await UserTelegramLink.update({ ...data, updatedAt: now } as any, { where: { userId: data.userId } });
      return (await this.findByUser(data.userId))!;
    }
    return UserTelegramLink.create({ ...data, linkedAt: now, updatedAt: now } as any);
  }

  async delete(userId: string): Promise<void> {
    await UserTelegramLink.destroy({ where: { userId } });
  }
}
