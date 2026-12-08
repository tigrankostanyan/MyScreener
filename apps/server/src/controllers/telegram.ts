import catchAsync from '../utils/catchAsync.js';
import { TelegramLinkingService } from '../services/notifications/TelegramLinkingService.js';

export const telegramController = {
  status: catchAsync(async (req, res) => {
    res.json(await TelegramLinkingService.getInstance().getStatus(req.user!.id));
  }),

  linkToken: catchAsync(async (req, res) => {
    res.json(await TelegramLinkingService.getInstance().createLinkingToken(req.user!.id));
  }),

  testAlert: catchAsync(async (req, res) => {
    const result = await TelegramLinkingService.getInstance().sendTestAlert(req.user!.id);
    if (!result.success) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  }),

  disconnect: catchAsync(async (req, res) => {
    await TelegramLinkingService.getInstance().disconnect(req.user!.id, req.ip);
    res.json({ success: true, message: 'Telegram account disconnected successfully.' });
  }),

  webhook: catchAsync(async (req, res) => {
    const secretHeader = req.headers['x-telegram-bot-api-secret-token'] as string | undefined;
    const result = await TelegramLinkingService.getInstance().processWebhookUpdate(
      req.body,
      secretHeader,
    );
    if (result.unauthorized) {
      res.status(401).json({ error: 'UNAUTHORIZED_WEBHOOK', message: result.error });
      return;
    }
    res.json({ ok: true, action: result.action });
  }),
};

export default telegramController;
