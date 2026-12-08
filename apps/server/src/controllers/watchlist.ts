import catchAsync from '../utils/catchAsync.js';
import { watchlistService } from '../services/watchlist.js';

export const watchlistController = {
  list: catchAsync(async (req, res) => {
    res.json(await watchlistService.list(req.user!.id));
  }),

  create: catchAsync(async (req, res) => {
    const wl = await watchlistService.create(req.body.name, req.user!.id);
    res.status(201).json(wl);
  }),

  remove: catchAsync(async (req, res) => {
    await watchlistService.remove(req.params.id, req.user!.id);
    res.json({ status: 'ok' });
  }),

  addItem: catchAsync(async (req, res) => {
    const result = await watchlistService.addItem(req.params.id, req.body, req.user!.id);
    if (result.allowed === false && 'payload' in result) {
      res.status(403).json(result.payload);
      return;
    }
    res.json(result.item);
  }),

  removeItem: catchAsync(async (req, res) => {
    const { symbol, exchange, marketType } = req.body;
    await watchlistService.removeItem(req.params.id, symbol, exchange, marketType, req.user!.id);
    res.json({ status: 'ok' });
  }),
};

export default watchlistController;
