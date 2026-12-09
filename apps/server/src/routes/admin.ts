import { Router } from 'express';
import ctrls from '../controllers/index.js';
import { requireAuth, requireRole } from '../middleware/index.js';
import { adminImageUpload } from '../middleware/upload.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

router.get('/users', ...adminOnly, ctrls.admin.users);
router.post('/users/bulk-delete', ...adminOnly, ctrls.admin.bulkDeleteUsers);
router.delete('/users/:id', ...adminOnly, ctrls.admin.deleteUser);
router.post('/users/:id/plan', ...adminOnly, ctrls.admin.setPlan);
router.post('/users/:id/role', ...adminOnly, ctrls.admin.setRole);
router.post('/users/:id/status', ...adminOnly, ctrls.admin.setStatus);

router.get('/notifications/deliveries', ...adminOnly, ctrls.admin.notificationDeliveries);
router.post('/notifications/:id/retry', ...adminOnly, ctrls.admin.retryNotification);

router.get('/stats', ...adminOnly, ctrls.admin.stats);

router.get('/receipts', ...adminOnly, ctrls.admin.receipts);
router.post('/receipts/:id/activate', ...adminOnly, ctrls.admin.activateReceipt);
router.post('/receipts/:id/reject', ...adminOnly, ctrls.admin.rejectReceipt);

router.get('/plans', ...adminOnly, ctrls.admin.getPlans);
router.put('/plans/:planId', ...adminOnly, ctrls.admin.updatePlan);

router.get('/cms/site', ...adminOnly, ctrls.admin.getSiteSettings);
router.put('/cms/site', ...adminOnly, ...adminImageUpload, ctrls.admin.updateSiteSettings);
router.delete('/cms/site/logo', ...adminOnly, ctrls.admin.deleteSiteLogo);

router.get('/cms/hero', ...adminOnly, ctrls.admin.getHeroSettings);
router.put('/cms/hero', ...adminOnly, ...adminImageUpload, ctrls.admin.updateHeroSettings);
router.delete('/cms/hero/image', ...adminOnly, ctrls.admin.deleteHeroImage);

router.get('/media', ...adminOnly, ctrls.admin.listMedia);
router.delete('/media/:id', ...adminOnly, ctrls.admin.deleteMedia);

router.get('/cms/reviews', ...adminOnly, ctrls.admin.listReviews);
router.post('/cms/reviews', ...adminOnly, ctrls.admin.createReview);
router.put('/cms/reviews/:id', ...adminOnly, ctrls.admin.updateReview);
router.delete('/cms/reviews/:id', ...adminOnly, ctrls.admin.deleteReview);

router.get('/cms/steps', ...adminOnly, ctrls.admin.getStepsSection);
router.put('/cms/steps', ...adminOnly, ctrls.admin.updateStepsSection);

export default router;
