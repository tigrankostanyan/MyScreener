import { Router } from 'express';
import { ServerContext } from '../context.js';
import { UserController } from '../controllers/userController.js';
import { requireAuth } from '../security/authMiddleware.js';
import { requireActiveAccess } from '../security/accessMiddleware.js';

export function createUserRouter(ctx: ServerContext): Router {
  const router = Router();
  const controller = new UserController(ctx.db);

  router.use(requireAuth);
  router.use(requireActiveAccess);

  router.get('/export', controller.exportData);
  router.delete('/me', controller.deleteAccount);

  return router;
}
