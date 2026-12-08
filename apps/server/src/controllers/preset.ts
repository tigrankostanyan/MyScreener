import catchAsync from '../utils/catchAsync.js';
import { presetService } from '../services/preset.js';

export const presetController = {
  list: catchAsync(async (req, res) => {
    res.json(await presetService.list(req.user!.id));
  }),

  save: catchAsync(async (req, res) => {
    res.json(await presetService.save(req.body, req.user!.id));
  }),

  remove: catchAsync(async (req, res) => {
    await presetService.remove(req.params.id, req.user!.id);
    res.json({ status: 'ok' });
  }),
};

export default presetController;
