import { userRepo } from '../repositories/index.js';
import type { UserSettings } from '../types/index.js';

function maskSecrets(settings: UserSettings): Record<string, any> {
  return {
    ...settings,
    telegramBotToken: settings.telegramBotToken
      ? '••••••••' + settings.telegramBotToken.slice(-4)
      : undefined,
    finnhubApiKey: settings.finnhubApiKey
      ? '••••••••' + settings.finnhubApiKey.slice(-4)
      : undefined,
    polygonApiKey: settings.polygonApiKey
      ? '••••••••' + settings.polygonApiKey.slice(-4)
      : undefined,
  };
}

export const settingsService = {
  async get(userId: string): Promise<Record<string, any>> {
    const settings = await userRepo.getSettings(userId);
    return maskSecrets(settings);
  },

  async update(
    userId: string,
    body: Record<string, any>,
    ipAddress?: string,
  ): Promise<Record<string, any>> {
    const patch = { ...body };
    for (const secretField of ['telegramBotToken', 'finnhubApiKey', 'polygonApiKey'] as const) {
      if (typeof patch[secretField] === 'string' && patch[secretField].startsWith('••••')) {
        delete patch[secretField];
      }
    }

    await userRepo.updateSettings(patch, userId);

    if (patch.telegramBotToken || patch.webhookUrl || patch.emailRecipient) {
      await userRepo.addAuditLog({
        userId,
        action: 'SETTINGS_NOTIFICATIONS_CHANGED',
        resource: 'USER_SETTINGS',
        details: {
          hasTelegram: Boolean(patch.telegramBotToken),
          hasWebhook: Boolean(patch.webhookUrl),
          hasEmail: Boolean(patch.emailRecipient),
        },
        ipAddress,
      });
    }

    const settings = await userRepo.getSettings(userId);
    return maskSecrets(settings);
  },
};

export default settingsService;
