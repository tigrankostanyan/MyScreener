import {
  userRepo,
  subscriptionRepo,
  notificationRepo,
  paymentProofRepo,
} from '../repositories/index.js';
import { ExchangeAccount, TradingOrder, PaymentProof } from '../models/index.js';
import { UsageService } from './billing/UsageService.js';
import { SSEManager } from './realtime/sseManager.js';
import { cmsService } from './cms.js';
import { AppError } from '../utils/appError.js';
import type { SubscriptionPlanId, UserRole } from '../types/index.js';

export const adminService = {
  async listUsers() {
    const users = await userRepo.findAll();
    const usageService = UsageService.getInstance();
    const sse = SSEManager.getInstance();
    const onlineIds = sse.getActiveUserIds();

    const [exchangeAccounts, orders, approvedProofs] = await Promise.all([
      ExchangeAccount.findAll({ attributes: ['userId', 'exchange', 'mode', 'status'] }).catch(() => []),
      TradingOrder.findAll({ attributes: ['userId'] }).catch(() => []),
      PaymentProof.findAll({ where: { status: 'approved' }, attributes: ['userId', 'amountUsd'] }).catch(() => []),
    ]);

    const accountsByUser = new Map<string, Array<{ exchange: string; mode: string; status: string }>>();
    for (const acc of exchangeAccounts) {
      const list = accountsByUser.get(acc.userId) || [];
      list.push({ exchange: acc.exchange, mode: acc.mode, status: acc.status });
      accountsByUser.set(acc.userId, list);
    }

    const ordersCountByUser = new Map<string, number>();
    for (const o of orders) {
      ordersCountByUser.set(o.userId, (ordersCountByUser.get(o.userId) || 0) + 1);
    }

    const paidByUser = new Map<string, number>();
    for (const p of approvedProofs) {
      paidByUser.set(p.userId, (paidByUser.get(p.userId) || 0) + Number(p.amountUsd || 0));
    }

    return Promise.all(
      users.map(async (u) => {
        const sub = await subscriptionRepo.getByUser(u.id);
        const usage = await usageService.getUsage(u.id);
        const userAccounts = accountsByUser.get(u.id) || [];
        return {
          ...u,
          displayName: u.name || u.email,
          plan: sub?.plan || 'FREE',
          subscriptionStatus: sub?.status || 'active',
          status: u.status || 'active',
          isOnline: onlineIds.has(u.id),
          activeConnections: sse.getUserConnectionCount(u.id),
          exchangeAccounts: userAccounts,
          exchangeAccountsCount: userAccounts.length,
          ordersCount: ordersCountByUser.get(u.id) || 0,
          totalPaidUsd: paidByUser.get(u.id) || 0,
          subscription: sub,
          usage,
        };
      }),
    );
  },

  async setUserStatus(
    adminId: string,
    targetUserId: string,
    status: unknown,
    ipAddress?: string,
  ): Promise<'active' | 'suspended'> {
    if (adminId === targetUserId) {
      throw new AppError('You cannot suspend your own admin account.', 400, 'SELF_SUSPEND_FORBIDDEN');
    }
    const normalized = typeof status === 'string' ? status.toLowerCase() : '';
    if (normalized !== 'active' && normalized !== 'suspended') {
      throw new AppError('Status must be active or suspended.', 400, 'INVALID_STATUS');
    }

    await userRepo.updateStatus(targetUserId, normalized);
    if (normalized === 'suspended') {
      SSEManager.getInstance().disconnectUser(targetUserId);
    }

    await userRepo.addAuditLog({
      userId: adminId,
      action: normalized === 'suspended' ? 'ADMIN_USER_SUSPENDED' : 'ADMIN_USER_ACTIVATED',
      resource: 'USER',
      resourceId: targetUserId,
      details: { targetUserId, status: normalized },
      ipAddress,
    });

    return normalized;
  },

  async setUserPlan(
    adminId: string,
    targetUserId: string,
    plan: string,
    status: string | undefined,
    ipAddress?: string,
  ) {
    if (!plan || !['FREE', 'PRO', 'ADVANCED'].includes(plan)) {
      throw new AppError('Plan must be FREE, PRO, or ADVANCED', 400, 'INVALID_PLAN');
    }

    const updated = await subscriptionRepo.update(targetUserId, {
      plan: plan as SubscriptionPlanId,
      status: (status as any) || 'active',
      billingProvider: 'manual_admin',
    });

    await subscriptionRepo.recordBillingEvent({
      userId: targetUserId,
      eventType: 'manual_override',
      plan: plan as SubscriptionPlanId,
      provider: 'admin',
      details: { overriddenBy: adminId, newPlan: plan },
    });

    await userRepo.addAuditLog({
      userId: adminId,
      action: 'ADMIN_PLAN_MODIFIED',
      resource: 'USER_SUBSCRIPTION',
      resourceId: targetUserId,
      details: { targetUserId, plan, status },
      ipAddress,
    });

    SSEManager.getInstance().broadcastUser(targetUserId, 'subscription_updated', updated);
    return updated;
  },

  async setUserRole(
    adminId: string,
    targetUserId: string,
    role: unknown,
    ipAddress?: string,
  ): Promise<UserRole> {
    const normalizedRole = typeof role === 'string' ? role.toUpperCase() : role;
    if (
      !normalizedRole ||
      !['TRADER', 'ADMIN', 'USER'].includes(normalizedRole as string)
    ) {
      throw new AppError('Role must be USER, TRADER or ADMIN', 400, 'INVALID_ROLE');
    }

    await userRepo.updateRole(targetUserId, normalizedRole as UserRole);
    await userRepo.addAuditLog({
      userId: adminId,
      action: 'ADMIN_ROLE_MODIFIED',
      resource: 'USER',
      resourceId: targetUserId,
      details: { targetUserId, role: normalizedRole },
      ipAddress,
    });

    return normalizedRole as UserRole;
  },

  async deleteUsers(
    adminId: string,
    rawUserIds: unknown,
    ipAddress?: string,
  ): Promise<{ deletedCount: number; deletedIds: string[]; skippedIds: string[] }> {
    if (!Array.isArray(rawUserIds) || rawUserIds.length === 0) {
      throw new AppError('At least one user ID is required.', 400, 'INVALID_USER_IDS');
    }

    const uniqueIds = Array.from(
      new Set(
        rawUserIds
          .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          .map((id) => id.trim()),
      ),
    );

    if (uniqueIds.length === 0) {
      throw new AppError('At least one valid user ID is required.', 400, 'INVALID_USER_IDS');
    }

    if (uniqueIds.length > 500) {
      throw new AppError('Cannot delete more than 500 users in a single request.', 400, 'TOO_MANY_USERS');
    }

    const targetIds = uniqueIds.filter((id) => id !== adminId);
    const skippedIds: string[] = uniqueIds.filter((id) => id === adminId);

    if (targetIds.length === 0) {
      throw new AppError('You cannot delete your own admin account.', 400, 'SELF_DELETE_FORBIDDEN');
    }

    const sse = SSEManager.getInstance();
    const deletedIds: string[] = [];

    for (const targetId of targetIds) {
      try {
        sse.disconnectUser(targetId);
        await userRepo.deleteUserAccount(targetId, { blockEmailReRegistration: false });
        deletedIds.push(targetId);
      } catch {
        skippedIds.push(targetId);
      }
    }

    if (deletedIds.length > 0) {
      await userRepo.addAuditLog({
        userId: adminId,
        action: 'ADMIN_USERS_DELETED',
        resource: 'USER',
        resourceId: deletedIds.length === 1 ? deletedIds[0] : 'bulk',
        details: { deletedCount: deletedIds.length, deletedIds, skippedIds },
        ipAddress,
      });
    }

    return { deletedCount: deletedIds.length, deletedIds, skippedIds };
  },

  async listNotificationDeliveries(status?: string, limit = 50) {
    return notificationRepo.findByStatus(status, limit);
  },

  async retryNotification(deliveryId: string) {
    await notificationRepo.update(deliveryId, {
      status: 'pending',
      attempts: 0,
      nextAttemptAt: Date.now(),
    });
  },

  async getStats() {
    const users = await userRepo.findAll();
    const plansCount: Record<string, number> = { FREE: 0, PRO: 0, ADVANCED: 0 };
    const sse = SSEManager.getInstance();
    const onlineIds = sse.getActiveUserIds();
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;

    let activeLast24hCount = 0;
    let suspendedUsersCount = 0;

    await Promise.all(
      users.map(async (u) => {
        if (u.status === 'suspended') suspendedUsersCount++;
        if (onlineIds.has(u.id) || (u.lastActiveAt && u.lastActiveAt >= dayAgo)) {
          activeLast24hCount++;
        }
        const sub = await subscriptionRepo.getByUser(u.id);
        if (plansCount[sub.plan] !== undefined) {
          plansCount[sub.plan]++;
        }
      }),
    );

    const [failedDeliveries, allProofs, plans] = await Promise.all([
      notificationRepo.findByStatus('failed', 500),
      paymentProofRepo.findAll(500),
      cmsService.getEffectivePlans(),
    ]);

    const approvedProofs = allProofs.filter((p) => p.status === 'approved');
    const pendingProofs = allProofs.filter((p) => p.status === 'pending');
    const totalRevenueUsd = approvedProofs.reduce((sum, p) => sum + Number(p.amountUsd || 0), 0);

    const priceMap = new Map(plans.map((p) => [p.id, Number(p.priceMonthlyUsd || 0)]));
    const monthlyRecurringEstimateUsd =
      (plansCount.PRO || 0) * (priceMap.get('PRO') || 35) +
      (plansCount.ADVANCED || 0) * (priceMap.get('ADVANCED') || 49);

    return {
      totalUsers: users.length,
      onlineUsersCount: onlineIds.size,
      activeLast24hCount,
      suspendedUsersCount,
      planDistribution: plansCount,
      totalRevenueUsd,
      monthlyRecurringEstimateUsd,
      pendingReceiptsCount: pendingProofs.length,
      approvedReceiptsCount: approvedProofs.length,
      activeWsClients: sse.getActiveClientCount(),
      failedDeliveriesCount: failedDeliveries.length,
    };
  },

  async listReceipts() {
    const proofs = await paymentProofRepo.findAll(200);
    return Promise.all(
      proofs.map(async (p) => {
        const u = await userRepo.findById(p.userId);
        return {
          ...p,
          userEmail: u?.email,
          userName: u?.name,
        };
      }),
    );
  },

  async activateReceipt(adminId: string, receiptId: string, ipAddress?: string) {
    const proof = await paymentProofRepo.findById(receiptId);
    if (!proof) {
      throw new AppError('Receipt not found.', 404, 'NOT_FOUND');
    }
    if (proof.status === 'approved') {
      throw new AppError('This receipt is already approved.', 409, 'ALREADY_APPROVED');
    }

    const updatedProof = await paymentProofRepo.updateStatus(
      proof.id,
      'approved',
      adminId,
      'pending',
    );
    if (!updatedProof) {
      throw new AppError(
        'This receipt was already processed by another admin.',
        409,
        'ALREADY_PROCESSED',
      );
    }

    const periodMs =
      proof.interval === 'yearly' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    const updated = await subscriptionRepo.update(proof.userId, {
      plan: proof.plan,
      status: 'active',
      billingProvider: 'manual_qr',
      currentPeriodStart: now,
      currentPeriodEnd: now + periodMs,
      cancelAtPeriodEnd: false,
    });

    await subscriptionRepo.recordBillingEvent({
      userId: proof.userId,
      eventType: 'subscription_activated',
      plan: proof.plan,
      provider: 'manual_qr',
      details: {
        proofId: proof.id,
        amountUsd: proof.amountUsd,
        interval: proof.interval,
        activatedBy: adminId,
      },
      ipAddress,
    });

    await userRepo.addAuditLog({
      userId: adminId,
      action: 'ADMIN_RECEIPT_ACTIVATED',
      resource: 'PAYMENT_PROOF',
      resourceId: proof.id,
      details: {
        targetUserId: proof.userId,
        plan: proof.plan,
        interval: proof.interval,
        amountUsd: proof.amountUsd,
      },
      ipAddress,
    });

    SSEManager.getInstance().broadcastUser(proof.userId, 'subscription_updated', updated);
    return updated;
  },

  async rejectReceipt(adminId: string, receiptId: string, ipAddress?: string) {
    const proof = await paymentProofRepo.findById(receiptId);
    if (!proof) {
      throw new AppError('Receipt not found.', 404, 'NOT_FOUND');
    }

    const updatedProof = await paymentProofRepo.updateStatus(
      proof.id,
      'rejected',
      adminId,
      'pending',
    );
    if (!updatedProof) {
      throw new AppError(
        'This receipt was already processed by another admin.',
        409,
        'ALREADY_PROCESSED',
      );
    }

    await userRepo.addAuditLog({
      userId: adminId,
      action: 'ADMIN_RECEIPT_REJECTED',
      resource: 'PAYMENT_PROOF',
      resourceId: proof.id,
      details: { targetUserId: proof.userId, plan: proof.plan },
      ipAddress,
    });
  },
};

export default adminService;
