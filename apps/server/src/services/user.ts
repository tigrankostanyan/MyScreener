import { userRepo } from '../repositories/index.js';
import { AppError } from '../utils/appError.js';

export const userService = {
  async exportData(userId: string): Promise<object> {
    return userRepo.exportUserData(userId);
  },

  async deleteAccount(userId: string, confirm: unknown): Promise<void> {
    if (!confirm || confirm !== 'DELETE') {
      throw new AppError(
        'Please confirm deletion by sending { confirm: "DELETE" }',
        400,
        'CONFIRMATION_REQUIRED',
      );
    }
    await userRepo.deleteUserAccount(userId);
  },
};

export default userService;
