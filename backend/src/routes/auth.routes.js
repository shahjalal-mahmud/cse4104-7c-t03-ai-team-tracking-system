import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { registerBody, loginBody } from '../validators/authSchemas.js';
import * as ctrl from '../controllers/authController.js';

const router = Router();

router.post('/auth/register', validate({ body: registerBody }), ctrl.register);
router.post('/auth/login', validate({ body: loginBody }), ctrl.login);
router.get('/auth/me', requireAuth, ctrl.me);

export default router;