import catchAsync from '../utils/catchAsync.js';
import { blacklistService } from '../services/blacklist.js';

export const blacklistController = {
  list: catchAsync(async (_req, res) => {
    res.json(await blacklistService.list());
  }),

  add: catchAsync(async (req, res) => {
    const entry = await blacklistService.add(req.body, req.user!.id, req.ip);
    res.json(entry);
  }),

  remove: catchAsync(async (req, res) => {
    await blacklistService.remove(req.params.id, req.user!.id, req.ip);
    res.json({ status: 'ok' });
  }),
};

export default blacklistController;
