import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import {
  createMilestoneBody, updateMilestoneBody, replaceDocumentsBody, replaceRubricBody,
} from '../validators/milestoneSchemas.js';
import * as ctrl from '../controllers/milestoneController.js';
import { dashboardQuery } from '../validators/gradeSchemas.js';
import * as dashboardCtrl from '../controllers/dashboardController.js';

const router = Router();
const ins = [requireAuth, requireRole('instructor')];

router.post('/milestones', ...ins, validate({ body: createMilestoneBody }), ctrl.create);
router.get('/milestones', requireAuth, ctrl.list);
router.get('/milestones/:milestoneId', requireAuth, ctrl.get);
router.patch('/milestones/:milestoneId', ...ins, validate({ body: updateMilestoneBody }), ctrl.update);
router.delete('/milestones/:milestoneId', ...ins, ctrl.remove);
router.put('/milestones/:milestoneId/documents', ...ins, validate({ body: replaceDocumentsBody }), ctrl.replaceDocuments);
router.put('/milestones/:milestoneId/rubric', ...ins, validate({ body: replaceRubricBody }), ctrl.replaceRubric);
router.post('/milestones/:milestoneId/publish', ...ins, ctrl.publish);
router.post('/milestones/:milestoneId/unpublish', ...ins, ctrl.unpublish);
router.get('/milestones/:milestoneId/dashboard', ...ins, validate({ query: dashboardQuery }), dashboardCtrl.dashboard);

export default router;