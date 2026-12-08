import { Request, Response } from 'express';
import { ConnectorManager } from '../services/connectors/ConnectorManager.js';

export class ConnectorController {
  constructor(private readonly connectorManager: ConnectorManager) {}

  health = (_req: Request, res: Response): void => {
    res.json(this.connectorManager.getConnectorStatuses());
  };
}
