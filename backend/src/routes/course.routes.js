import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as ctrl from '../controllers/courseController.js';

const router = Router();

router.get('/course', requireAuth, ctrl.getCourse);

export default router;