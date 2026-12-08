import { Router } from 'express';
import ctrls from '../controllers/index.js';

const router = Router();

router.get('/public', ctrls.content.publicContent);

export default router;
