import { Request, Response, NextFunction } from 'express';
import { DatabaseService } from '../db/database.js';
import { WallEngine } from '../services/wall-engine/WallEngine.js';

export class SettingsController {
  constructor(
    private readonly db: DatabaseService,
    private readonly wallEngine: WallEngine
  ) {}

  private mask(settings: Record<string, any>): Record<string, any> {
    return {
      ...settings,
      telegramBotToken: settings.telegramBotToken ? '••••••••' + settings.telegramBotToken.slice(-4) : undefined,
      finnhubApiKey: settings.finnhubApiKey ? '••••••••' + settings.finnhubApiKey.slice(-4) : undefined,
      polygonApiKey: settings.polygonApiKey ? '••••••••' + settings.polygonApiKey.slice(-4) : undefined
    };
  }

  get = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const settings = await this.db.getUserSettings(req.user!.id);
      res.json(this.mask(settings));
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const patch = { ...req.body };
      for (const secretField of ['telegramBotToken', 'finnhubApiKey', 'polygonApiKey'] as const) {
        if (typeof patch[secretField] === 'string' && patch[secretField].startsWith('••••')) {
          delete patch[secretField];
        }
      }

      await this.db.updateUserSettings(patch, req.user!.id);

      if (patch.telegramBotToken || patch.webhookUrl || patch.emailRecipient) {
        await this.db.addAuditLog({
          userId: req.user!.id,
          action: 'SETTINGS_NOTIFICATIONS_CHANGED',
          resource: 'USER_SETTINGS',
          details: {
            hasTelegram: Boolean(patch.telegramBotToken),
            hasWebhook: Boolean(patch.webhookUrl),
            hasEmail: Boolean(patch.emailRecipient)
          },
          ipAddress: req.ip
        });
      }

      const settings = await this.db.getUserSettings(req.user!.id);
      res.json({ status: 'ok', settings: this.mask(settings) });
    } catch (err) {
      next(err);
    }
  };
}
