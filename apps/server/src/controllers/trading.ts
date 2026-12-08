import type { Request } from 'express';
import catchAsync from '../utils/catchAsync.js';
import { TradingService } from '../services/trading/TradingService.js';
import { EntitlementService } from '../services/billing/EntitlementService.js';

function clientIp(req: Request): string | undefined {
  const forwarded = req.headers['x-forwarded-for'];
  return (
    (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress) ||
    undefined
  );
}

export const tradingController = {
  listAccounts: catchAsync(async (req, res) => {
    res.json(await TradingService.getInstance().listAccounts(req.user!.id));
  }),

  createAccount: catchAsync(async (req, res) => {
    const userId = req.user!.id;
    const check = await EntitlementService.getInstance().canTrade(
      userId,
      req.body.exchange,
      req.body.mode,
      'ACCOUNT',
    );
    if (!check.allowed) {
      res.status(403).json({
        error: check.code || 'PLAN_LIMIT_REACHED',
        message: check.reason,
        limit: check.limit,
        currentUsage: check.currentUsage,
      });
      return;
    }

    const account = await TradingService.getInstance().createAccount(
      userId,
      req.body,
      clientIp(req),
    );
    res.status(201).json(account);
  }),

  deleteAccount: catchAsync(async (req, res) => {
    const deleted = await TradingService.getInstance().deleteAccount(
      req.user!.id,
      req.params.id,
      clientIp(req),
    );
    if (!deleted) {
      res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Exchange account not found or unauthorized',
      });
      return;
    }
    res.json({ status: 'ok' });
  }),

  setAccountStatus: catchAsync(async (req, res) => {
    const account = await TradingService.getInstance().setAccountStatus(
      req.user!.id,
      req.params.id,
      req.body.status,
      clientIp(req),
    );
    if (!account) {
      res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Exchange account not found or unauthorized',
      });
      return;
    }
    res.json(account);
  }),

  getBalances: catchAsync(async (req, res) => {
    const marketType = req.query.marketType === 'FUTURES' ? 'FUTURES' : 'SPOT';
    res.json(await TradingService.getInstance().getBalances(req.user!.id, req.params.id, marketType));
  }),

  validateAccount: catchAsync(async (req, res) => {
    res.json(
      await TradingService.getInstance().validateAccount(req.user!.id, req.params.id, clientIp(req)),
    );
  }),

  listOrders: catchAsync(async (req, res) => {
    const limit = req.query.limit ? Math.min(parseInt(req.query.limit as string, 10), 200) : 50;
    const orders = await TradingService.getInstance().listOrders(req.user!.id, {
      accountId: req.query.accountId as string | undefined,
      status: req.query.status as string | undefined,
      limit,
    });
    res.json({ count: orders.length, data: orders });
  }),

  placeOrder: catchAsync(async (req, res) => {
    const userId = req.user!.id;
    const tradingService = TradingService.getInstance();
    const entitlementService = EntitlementService.getInstance();

    const account = await tradingService.getAccount(userId, req.body.accountId);
    if (!account) {
      res.status(404).json({
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Exchange account not found or unauthorized',
      });
      return;
    }

    const check = await entitlementService.canTrade(userId, account.exchange, account.mode, 'ORDER');
    if (!check.allowed) {
      res.status(403).json({
        error: check.code || 'PLAN_LIMIT_REACHED',
        message: check.reason,
        limit: check.limit,
        currentUsage: check.currentUsage,
      });
      return;
    }

    const notionalUsd = await tradingService.computeNotional(account.exchange, req.body);
    if (notionalUsd === null && account.mode === 'LIVE') {
      res.status(400).json({
        error: 'PRICE_UNAVAILABLE',
        message: 'Cannot determine a market price to enforce risk limits for this live order.',
      });
      return;
    }

    const riskCheck = await entitlementService.canPlaceNotional(userId, notionalUsd ?? 0);
    if (!riskCheck.allowed) {
      res.status(403).json({
        error: riskCheck.code || 'PLAN_LIMIT_REACHED',
        message: riskCheck.reason,
        limit: riskCheck.limit,
        currentUsage: riskCheck.currentUsage,
      });
      return;
    }

    const order = await tradingService.placeOrder(userId, req.body, clientIp(req));
    res.status(201).json(order);
  }),

  cancelOrder: catchAsync(async (req, res) => {
    res.json(
      await TradingService.getInstance().cancelOrder(req.user!.id, req.params.id, clientIp(req)),
    );
  }),

  refreshOrder: catchAsync(async (req, res) => {
    const order = await TradingService.getInstance().refreshOrder(req.user!.id, req.params.id);
    if (!order) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Order not found or unauthorized' });
      return;
    }
    res.json(order);
  }),
};

export default tradingController;
