import catchAsync from '../utils/catchAsync.js';
import { userService } from '../services/user.js';
import { clearAuthCookies } from '../middleware/authenticate.js';

export const userController = {
  exportData: catchAsync(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'User not authenticated' });
      return;
    }
    res.json(await userService.exportData(userId));
  }),

  deleteAccount: catchAsync(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'User not authenticated' });
      return;
    }
    await userService.deleteAccount(userId, req.body?.confirm);
    clearAuthCookies(res);
    res.json({ status: 'ok', message: 'Account deleted successfully' });
  }),
};

export default userController;
