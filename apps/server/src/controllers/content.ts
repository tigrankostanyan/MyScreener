import catchAsync from '../utils/catchAsync.js';
import { cmsService } from '../services/cms.js';

export const contentController = {
  publicContent: catchAsync(async (_req, res) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
      const data = await cmsService.getPublicContent();
      res.json(data);
    } catch {
      // Fallback gracefully when DB is offline so the screener never logs 500s on load.
      res.json({ hero: null, sections: [], reviews: [], settings: {} });
    }
  }),
};

export default contentController;
