import type { Request, Response } from 'express';
import catchAsync from '../utils/catchAsync.js';
import { billingService } from '../services/billing.js';

export const billingController = {
  config: (_req: Request, res: Response): void => {
    res.json(billingService.getConfig());
  },

  plans: catchAsync(async (_req, res) => {
    res.json(await billingService.getPlans());
  }),

  subscription: catchAsync(async (req, res) => {
    res.json(await billingService.getSubscription(req.user!.id));
  }),

  events: catchAsync(async (req, res) => {
    res.json(await billingService.getEvents(req.user!.id));
  }),
};

export default billingController;
