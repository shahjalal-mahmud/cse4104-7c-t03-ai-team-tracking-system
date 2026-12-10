import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { saveGradeBody } from '../validators/gradeSchemas.js';
import * as ctrl from '../controllers/gradeController.js';

const router = Router();
const ins = [requireAuth, requireRole('instructor')];

router.get('/submissions/:submissionId/grade', requireAuth, ctrl.getGrade);
router.put('/submissions/:submissionId/grade', ...ins, validate({ body: saveGradeBody }), ctrl.saveDraft);
router.post('/submissions/:submissionId/grade/approve', ...ins, ctrl.approve);
router.post('/submissions/:submissionId/grade/publish', ...ins, ctrl.publish);
router.post('/submissions/:submissionId/grade/unpublish', ...ins, ctrl.unpublish);

export default router;