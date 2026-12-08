import { Request, Response, NextFunction } from 'express';
import { DatabaseService } from '../db/database.js';

export async function requireActiveAccess(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Authentication required' });
    return;
  }

  if (process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEV_ACCESS_BYPASS === 'true') {
    return next();
  }

  const userId = req.user.id;

  if ((req.user.role || '').toUpperCase() === 'ADMIN') {
    return next();
  }

  try {
    const db = DatabaseService.getInstance();

    const userWithTrial = await db.getUserById(userId);
    if (!userWithTrial) {
      res.status(404).json({ error: 'USER_NOT_FOUND', message: 'User not found' });
      return;
    }

    const now = Date.now();
    const trialEnd = userWithTrial.trialEndDate;
    if (trialEnd && trialEnd > now) {
      return next();
    }

    const subscription = await db.getUserSubscription(userId);
    if (subscription.plan !== 'FREE' && subscription.status === 'active') {
      return next();
    }

    res.status(403).json({
      error: 'ACCESS_RESTRICTED',
      message: 'Your trial has expired. Please subscribe to continue using the service.',
      trialEnded: true,
    });
  } catch {
    res.status(500).json({ error: 'INTERNAL_SERVER_ERROR', message: 'Failed to verify access' });
  }
}
