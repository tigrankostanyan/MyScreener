import catchAsync from '../utils/catchAsync.js';
import { alertService } from '../services/alert.js';

export const alertController = {
  listRules: catchAsync(async (req, res) => {
    res.json(await alertService.listRules(req.user!.id));
  }),

  createRule: catchAsync(async (req, res) => {
    const result = await alertService.createRule(req.user!.id, req.body, req.ip);
    if (result.allowed === false && 'payload' in result) {
      res.status(403).json(result.payload);
      return;
    }
    res.json(result.rule);
  }),

  deleteRule: catchAsync(async (req, res) => {
    await alertService.deleteRule(req.params.id, req.user!.id, req.ip);
    res.json({ status: 'ok' });
  }),

  listTriggers: catchAsync(async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 100;
    res.json(await alertService.listTriggers(req.user!.id, limit));
  }),

  markTriggerRead: catchAsync(async (req, res) => {
    await alertService.markTriggerRead(req.body.id, req.user!.id);
    res.json({ status: 'ok' });
  }),

  clearTriggers: catchAsync(async (req, res) => {
    await alertService.clearTriggers(req.user!.id);
    res.json({ status: 'ok' });
  }),

  testTrigger: catchAsync(async (req, res) => {
    const trigger = await alertService.testTrigger(req.user!.id);
    res.json(trigger);
  }),
};

export default alertController;
