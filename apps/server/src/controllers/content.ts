import catchAsync from '../utils/catchAsync.js';
import { cmsService } from '../services/cms.js';

export const contentController = {
  publicContent: catchAsync(async (_req, res) => {
    const data = await cmsService.getPublicContent();
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(data);
  }),
};

export default contentController;
