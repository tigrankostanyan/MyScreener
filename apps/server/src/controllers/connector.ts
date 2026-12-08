import type { Request, Response } from 'express';
import { ConnectorManager } from '../services/connectors/ConnectorManager.js';

export const connectorController = {
  health: (_req: Request, res: Response): void => {
    res.json(ConnectorManager.getInstance().getConnectorStatuses());
  },
};

export default connectorController;
