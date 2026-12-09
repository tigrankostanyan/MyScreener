import catchAsync from '../utils/catchAsync.js';
import { adminService } from '../services/admin.js';
import { cmsService } from '../services/cms.js';

export const adminController = {
  users: catchAsync(async (_req, res) => {
    res.json(await adminService.listUsers());
  }),

  setPlan: catchAsync(async (req, res) => {
    const { plan, status } = req.body;
    const subscription = await adminService.setUserPlan(
      req.user!.id,
      req.params.id,
      plan,
      status,
      req.ip,
    );
    res.json({ status: 'ok', subscription });
  }),

  setRole: catchAsync(async (req, res) => {
    const role = await adminService.setUserRole(req.user!.id, req.params.id, req.body.role, req.ip);
    res.json({ status: 'ok', role });
  }),

  setStatus: catchAsync(async (req, res) => {
    const status = await adminService.setUserStatus(req.user!.id, req.params.id, req.body.status, req.ip);
    res.json({ status: 'ok', userStatus: status });
  }),

  deleteUser: catchAsync(async (req, res) => {
    const result = await adminService.deleteUsers(req.user!.id, [req.params.id], req.ip);
    res.json({ status: 'ok', ...result });
  }),

  bulkDeleteUsers: catchAsync(async (req, res) => {
    const result = await adminService.deleteUsers(req.user!.id, req.body?.userIds, req.ip);
    res.json({ status: 'ok', ...result });
  }),

  notificationDeliveries: catchAsync(async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
    const status = req.query.status as string | undefined;
    const deliveries = await adminService.listNotificationDeliveries(status, limit);
    res.json({ count: deliveries.length, data: deliveries });
  }),

  retryNotification: catchAsync(async (req, res) => {
    await adminService.retryNotification(req.params.id);
    res.json({ status: 'ok', message: 'Notification delivery re-queued for immediate dispatch' });
  }),

  stats: catchAsync(async (_req, res) => {
    res.json(await adminService.getStats());
  }),

  receipts: catchAsync(async (_req, res) => {
    res.json(await adminService.listReceipts());
  }),

  activateReceipt: catchAsync(async (req, res) => {
    const subscription = await adminService.activateReceipt(req.user!.id, req.params.id, req.ip);
    res.json({ status: 'ok', subscription });
  }),

  rejectReceipt: catchAsync(async (req, res) => {
    await adminService.rejectReceipt(req.user!.id, req.params.id, req.ip);
    res.json({ status: 'ok', message: 'Receipt rejected.' });
  }),

  getPlans: catchAsync(async (_req, res) => {
    res.json(await cmsService.getEffectivePlans());
  }),

  updatePlan: catchAsync(async (req, res) => {
    const plan = await cmsService.updatePlanConfig(req.params.planId, req.body);
    res.json({ status: 'ok', plan });
  }),

  getSiteSettings: catchAsync(async (_req, res) => {
    res.json(await cmsService.getSiteSettings());
  }),

  updateSiteSettings: catchAsync(async (req, res) => {
    const data = await cmsService.updateSiteSettings(req.body, (req as any).files);
    res.json({ status: 'ok', data });
  }),

  deleteSiteLogo: catchAsync(async (_req, res) => {
    await cmsService.deleteSiteLogo();
    res.json({ status: 'ok' });
  }),

  getHeroSettings: catchAsync(async (_req, res) => {
    res.json(await cmsService.getHeroSettings());
  }),

  updateHeroSettings: catchAsync(async (req, res) => {
    const data = await cmsService.updateHeroSettings(req.body, (req as any).files);
    res.json({ status: 'ok', data });
  }),

  deleteHeroImage: catchAsync(async (_req, res) => {
    await cmsService.deleteHeroImage();
    res.json({ status: 'ok' });
  }),

  listMedia: catchAsync(async (_req, res) => {
    res.json(await cmsService.listMedia());
  }),

  deleteMedia: catchAsync(async (req, res) => {
    await cmsService.deleteMedia(req.params.id);
    res.json({ status: 'ok' });
  }),

  listReviews: catchAsync(async (_req, res) => {
    res.json(await cmsService.listReviews(false));
  }),

  createReview: catchAsync(async (req, res) => {
    const review = await cmsService.createReview(req.body);
    res.status(201).json({ status: 'ok', review });
  }),

  updateReview: catchAsync(async (req, res) => {
    const review = await cmsService.updateReview(req.params.id, req.body);
    res.json({ status: 'ok', review });
  }),

  deleteReview: catchAsync(async (req, res) => {
    await cmsService.deleteReview(req.params.id);
    res.json({ status: 'ok' });
  }),

  getStepsSection: catchAsync(async (_req, res) => {
    res.json(await cmsService.getStepsSection());
  }),

  updateStepsSection: catchAsync(async (req, res) => {
    const data = await cmsService.updateStepsSection(req.body);
    res.json({ status: 'ok', data });
  }),
};

export default adminController;
