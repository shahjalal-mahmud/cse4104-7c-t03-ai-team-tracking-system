import { AppError } from '../utils/AppError.js';
import * as teamModel from '../models/teamModel.js';
import * as memberModel from '../models/teamMemberModel.js';

// Returns { team (row), membership: { isLeader, projectRole } | null (instructor) }
export async function assertCanViewTeam(user, teamId) {
  const team = await teamModel.findById(teamId);
  if (!team) throw new AppError('NOT_FOUND', 404, 'Team not found.');
  if (user.role === 'instructor') return { team, membership: null };
  const row = await memberModel.findMembership(team.id, user.id);
  if (!row) throw new AppError('NOT_TEAM_MEMBER', 403, 'You are not a member of this team.');
  return { team, membership: { isLeader: row.is_leader, projectRole: row.project_role } };
}

export async function assertIsLeader(user, teamId) {
  const access = await assertCanViewTeam(user, teamId);
  if (!access.membership?.isLeader) {
    throw new AppError('NOT_TEAM_LEADER', 403, 'Only the Team Leader can do this.');
  }
  return access;
}