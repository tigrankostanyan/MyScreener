import catchAsync from '../utils/catchAsync.js';
import { auditService } from '../services/audit.js';

export const auditController = {
  list: catchAsync(async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
    const logs = await auditService.list(req.user!.id, req.user!.role, limit);
    res.json({ count: logs.length, data: logs });
  }),
};

export default auditController;
