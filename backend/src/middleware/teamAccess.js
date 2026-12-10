import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertCanViewTeam } from '../services/teamAccessService.js';

const notLeader = () => new AppError('NOT_TEAM_LEADER', 403, 'Only the Team Leader can do this.');

export const loadTeamAccess = asyncHandler(async (req, res, next) => {
  const { team, membership } = await assertCanViewTeam(req.user, req.params.teamId);
  req.team = team;
  req.membership = membership;
  next();
});

export const requireTeamLeader = (req, res, next) =>
  req.membership?.isLeader ? next() : next(notLeader());

export const requireLeaderOrInstructor = (req, res, next) =>
  req.user?.role === 'instructor' || req.membership?.isLeader ? next() : next(notLeader());