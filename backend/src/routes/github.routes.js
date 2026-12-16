import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { loadTeamAccess, requireLeaderOrInstructor } from '../middleware/teamAccess.js';
import { validate } from '../middleware/validate.js';
import { commitsQuery, metricsQuery } from '../validators/githubSchemas.js';
import * as ctrl from '../controllers/githubController.js';

const router = Router();

router.post('/teams/:teamId/github/sync', requireAuth, loadTeamAccess, requireLeaderOrInstructor, ctrl.startSync);
router.get('/teams/:teamId/github/sync-runs/latest', requireAuth, loadTeamAccess, ctrl.latestRun);
router.get('/teams/:teamId/commits', requireAuth, loadTeamAccess, validate({ query: commitsQuery }), ctrl.listCommits);
router.get('/teams/:teamId/metrics', requireAuth, loadTeamAccess, validate({ query: metricsQuery }), ctrl.metrics);

export default router;