import catchAsync from '../utils/catchAsync.js';
import { settingsService } from '../services/settings.js';

export const settingsController = {
  get: catchAsync(async (req, res) => {
    res.json(await settingsService.get(req.user!.id));
  }),

  update: catchAsync(async (req, res) => {
    const settings = await settingsService.update(req.user!.id, req.body, req.ip);
    res.json({ status: 'ok', settings });
  }),
};

export default settingsController;
