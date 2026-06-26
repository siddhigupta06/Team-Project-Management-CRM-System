import { Router } from 'express';
import { getSummary } from '../controllers/dashboard.controller.js';
import { listActivity } from '../controllers/activity.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.use(protect);

router.get('/summary', getSummary);
router.get('/activity', listActivity);

export default router;
