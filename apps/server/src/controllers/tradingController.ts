import { Request, Response, NextFunction } from 'express';
import { TradingService } from '../services/trading/TradingService.js';
import { EntitlementService } from '../services/billing/EntitlementService.js';

export class TradingController {
  constructor(
    private readonly tradingService: TradingService,
    private readonly entitlementService: EntitlementService
  ) {}

  private clientIp(req: Request): string | undefined {
    const forwarded = req.headers['x-forwarded-for'];
    const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress) || undefined;
    return ip;
  }

  listAccounts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.json(await this.tradingService.listAccounts(req.user!.id));
    } catch (err) {
      next(err);
    }
  };

  createAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.id;
      const check = await this.entitlementService.canTrade(userId, req.body.exchange, req.body.mode, 'ACCOUNT');
      if (!check.allowed) {
        res.status(403).json({
          error: check.code || 'PLAN_LIMIT_REACHED',
          message: check.reason,
          limit: check.limit,
          currentUsage: check.currentUsage
        });
        return;
      }

      const account = await this.tradingService.createAccount(userId, req.body, this.clientIp(req));
      res.status(201).json(account);
    } catch (err) {
      next(err);
    }
  };

  deleteAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await this.tradingService.deleteAccount(req.user!.id, req.params.id, this.clientIp(req));
      if (!deleted) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Exchange account not found or unauthorized' });
        return;
      }
      res.json({ status: 'ok' });
    } catch (err) {
      next(err);
    }
  };

  setAccountStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const account = await this.tradingService.setAccountStatus(
        req.user!.id,
        req.params.id,
        req.body.status,
        this.clientIp(req)
      );
      if (!account) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Exchange account not found or unauthorized' });
        return;
      }
      res.json(account);
    } catch (err) {
      next(err);
    }
  };

  getBalances = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const marketType = req.query.marketType === 'FUTURES' ? 'FUTURES' : 'SPOT';
      res.json(await this.tradingService.getBalances(req.user!.id, req.params.id, marketType));
    } catch (err) {
      next(err);
    }
  };

  validateAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.tradingService.validateAccount(req.user!.id, req.params.id, this.clientIp(req));
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  listOrders = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const limit = req.query.limit ? Math.min(parseInt(req.query.limit as string, 10), 200) : 50;
      const orders = await this.tradingService.listOrders(req.user!.id, {
        accountId: req.query.accountId as string | undefined,
        status: req.query.status as string | undefined,
        limit
      });
      res.json({ count: orders.length, data: orders });
    } catch (err) {
      next(err);
    }
  };

  placeOrder = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.id;

      const account = await this.tradingService.getAccount(userId, req.body.accountId);
      if (!account) {
        res.status(404).json({ error: 'ACCOUNT_NOT_FOUND', message: 'Exchange account not found or unauthorized' });
        return;
      }

      const check = await this.entitlementService.canTrade(userId, account.exchange, account.mode, 'ORDER');
      if (!check.allowed) {
        res.status(403).json({
          error: check.code || 'PLAN_LIMIT_REACHED',
          message: check.reason,
          limit: check.limit,
          currentUsage: check.currentUsage
        });
        return;
      }

      const notionalUsd = await this.tradingService.computeNotional(account.exchange, req.body);
      if (notionalUsd === null && account.mode === 'LIVE') {
        res.status(400).json({
          error: 'PRICE_UNAVAILABLE',
          message: 'Cannot determine a market price to enforce risk limits for this live order.'
        });
        return;
      }
      const riskCheck = await this.entitlementService.canPlaceNotional(userId, notionalUsd ?? 0);
      if (!riskCheck.allowed) {
        res.status(403).json({
          error: riskCheck.code || 'PLAN_LIMIT_REACHED',
          message: riskCheck.reason,
          limit: riskCheck.limit,
          currentUsage: riskCheck.currentUsage
        });
        return;
      }

      const order = await this.tradingService.placeOrder(userId, req.body, this.clientIp(req));
      res.status(201).json(order);
    } catch (err) {
      next(err);
    }
  };

  cancelOrder = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const order = await this.tradingService.cancelOrder(req.user!.id, req.params.id, this.clientIp(req));
      res.json(order);
    } catch (err) {
      next(err);
    }
  };

  refreshOrder = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const order = await this.tradingService.refreshOrder(req.user!.id, req.params.id);
      if (!order) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Order not found or unauthorized' });
        return;
      }
      res.json(order);
    } catch (err) {
      next(err);
    }
  };
}
