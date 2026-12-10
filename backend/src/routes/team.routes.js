import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { loadTeamAccess, requireTeamLeader } from '../middleware/teamAccess.js';
import { validate } from '../middleware/validate.js';
import {
  createTeamBody, updateTitleBody, addMemberBody, removeMemberParams,
  transferLeaderBody, lookupQuery, listTeamsQuery,
} from '../validators/teamSchemas.js';
import * as ctrl from '../controllers/teamController.js';

const router = Router();
const leaderChain = [requireAuth, requireRole('student'), loadTeamAccess, requireTeamLeader];

router.post('/teams', requireAuth, requireRole('student'), validate({ body: createTeamBody }), ctrl.createTeam);
router.get('/teams', requireAuth, requireRole('instructor'), validate({ query: listTeamsQuery }), ctrl.listTeams);
router.get('/teams/me', requireAuth, requireRole('student'), ctrl.getMyTeam);
router.get('/teams/:teamId', requireAuth, loadTeamAccess, ctrl.getTeam);
router.patch('/teams/:teamId', ...leaderChain, validate({ body: updateTitleBody }), ctrl.updateTitle);
router.post('/teams/:teamId/members', ...leaderChain, validate({ body: addMemberBody }), ctrl.addMember);
router.delete('/teams/:teamId/members/:userId', ...leaderChain, validate({ params: removeMemberParams }), ctrl.removeMember);
router.post('/teams/:teamId/leader', ...leaderChain, validate({ body: transferLeaderBody }), ctrl.transferLeader);
router.get('/teams/:teamId/students/lookup', ...leaderChain, validate({ query: lookupQuery }), ctrl.studentLookup);

export default router;