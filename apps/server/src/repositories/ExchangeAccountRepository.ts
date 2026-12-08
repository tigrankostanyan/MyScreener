import { ExchangeAccount } from '../models/ExchangeAccount.js';

export class ExchangeAccountRepository {
  async findByUser(userId: string): Promise<ExchangeAccount[]> {
    return ExchangeAccount.findAll({ where: { userId }, order: [['createdAt', 'DESC']] });
  }

  async findById(id: string): Promise<ExchangeAccount | null> {
    return ExchangeAccount.findByPk(id);
  }

  async findOwned(id: string, userId: string): Promise<ExchangeAccount | null> {
    return ExchangeAccount.findOne({ where: { id, userId } });
  }

  async countByUser(userId: string): Promise<number> {
    return ExchangeAccount.count({ where: { userId } });
  }

  async create(data: {
    id: string;
    userId: string;
    exchange: string;
    label?: string | null;
    mode: string;
    status?: string;
    apiKeyEnc: string;
    apiSecretEnc: string;
    passphraseEnc?: string | null;
    lastValidatedAt?: number | null;
  }): Promise<ExchangeAccount> {
    const now = Date.now();
    return ExchangeAccount.create({ ...data, createdAt: now, updatedAt: now } as any);
  }

  async update(id: string, userId: string, data: Partial<{
    label: string | null;
    mode: string;
    status: string;
    apiKeyEnc: string;
    apiSecretEnc: string;
    passphraseEnc: string | null;
    lastValidatedAt: number | null;
  }>): Promise<void> {
    await ExchangeAccount.update({ ...data, updatedAt: Date.now() }, { where: { id, userId } });
  }

  async delete(id: string, userId: string): Promise<boolean> {
    const deleted = await ExchangeAccount.destroy({ where: { id, userId } });
    return deleted > 0;
  }
}
