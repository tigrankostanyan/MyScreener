import { userRepo } from '../repositories/index.js';
import type { SavedFilterPreset } from '../types/index.js';
import { AppError } from '../utils/appError.js';

export const presetService = {
  async list(userId: string): Promise<SavedFilterPreset[]> {
    return userRepo.getFilterPresets(userId);
  },

  async save(
    preset: Omit<SavedFilterPreset, 'id' | 'createdAt'> & { id?: string },
    userId: string,
  ): Promise<SavedFilterPreset> {
    return userRepo.saveFilterPreset(preset, userId);
  },

  async remove(presetId: string, userId: string): Promise<void> {
    const deleted = await userRepo.deleteFilterPreset(presetId, userId);
    if (!deleted) {
      throw new AppError('Filter preset not found or unauthorized', 404, 'NOT_FOUND');
    }
  },
};

export default presetService;
