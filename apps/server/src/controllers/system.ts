import type { Request, Response } from 'express';
import { systemService } from '../services/system.js';

export const systemController = {
  health: (_req: Request, res: Response): void => {
    res.json(systemService.getHealth());
  },

  metrics: (_req: Request, res: Response): void => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.send(systemService.getMetrics());
  },

  errors: (_req: Request, res: Response): void => {
    res.json(systemService.getErrors());
  },

  integrationsStatus: (_req: Request, res: Response): void => {
    res.json(systemService.getIntegrationsStatus());
  },
};

export default systemController;
