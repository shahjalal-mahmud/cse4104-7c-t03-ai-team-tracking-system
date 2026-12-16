import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { loadTeamAccess, requireTeamLeader } from '../middleware/teamAccess.js';
import { receivedAt } from '../middleware/receivedAt.js';
import { upload } from '../middleware/upload.js';
import * as c from '../controllers/submissionController.js';

const router = Router();

router.post(
  '/teams/:teamId/milestones/:milestoneId/submissions',
  requireAuth,
  requireRole('student'),
  loadTeamAccess,
  requireTeamLeader,
  receivedAt,
  upload,
  c.createSubmission
);
router.get('/teams/:teamId/submissions', requireAuth, loadTeamAccess, c.listTeamSubmissions);
router.get('/submissions/:submissionId', requireAuth, c.getSubmission);
router.get('/submissions/:submissionId/files/:fileId/download', requireAuth, c.downloadFile);

export default router;