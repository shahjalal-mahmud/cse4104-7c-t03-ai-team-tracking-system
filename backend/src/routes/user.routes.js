import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { resetPasswordParams, resetPasswordBody } from '../validators/authSchemas.js';
import * as ctrl from '../controllers/userController.js';

const router = Router();

router.post(
  '/students/:studentId/reset-password',
  requireAuth,
  requireRole('instructor'),
  validate({ params: resetPasswordParams, body: resetPasswordBody }),
  ctrl.resetStudentPassword
);

export default router;