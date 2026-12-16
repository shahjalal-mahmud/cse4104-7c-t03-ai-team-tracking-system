import { withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import * as courseModel from '../models/courseOfferingModel.js';
import * as userModel from '../models/userModel.js';
import * as teamModel from '../models/teamModel.js';
import * as memberModel from '../models/teamMemberModel.js';
import { recomputeAttribution } from './attributionService.js';
import { buildTeamDto, getActiveCourse } from './teamService.js';

const notLeader = () => new AppError('NOT_TEAM_LEADER', 403, 'Only the Team Leader can do this.');
const alreadyInTeam = () => new AppError('ALREADY_IN_TEAM', 409, 'This student already belongs to a team.');

async function assertLeaderLocked(team, user, c) {
  await teamModel.lockTeam(team.id, c);
  const me = await memberModel.findMembership(team.id, user.id, c);
  if (!me?.is_leader) throw notLeader();
}

export async function addMember(team, user, { studentId, projectRole }) {
  const course = await courseModel.getActive();
  try {
    await withTransaction(async (c) => {
      await assertLeaderLocked(team, user, c);
      const student = await userModel.findByStudentId(studentId, c);
      if (!student || student.role !== 'student') {
        throw new AppError('STUDENT_NOT_FOUND', 404, 'No student with this ID.');
      }
      if (await memberModel.findByUser(student.id, team.course_offering_id, c)) throw alreadyInTeam();
      if ((await memberModel.countByTeam(team.id, c)) >= course.max_team_size) {
        throw new AppError('TEAM_FULL', 409, `The team already has ${course.max_team_size} members.`);
      }
      await memberModel.insert({
        teamId: team.id, userId: student.id, offeringId: team.course_offering_id,
        projectRole, isLeader: false,
      }, c);
      await recomputeAttribution(team.id, c);
    });
  } catch (err) {
    if (err.code === '23505') throw alreadyInTeam();
    throw err;
  }
  return buildTeamDto(team, user);
}

export async function removeMember(team, user, userId) {
  await withTransaction(async (c) => {
    await assertLeaderLocked(team, user, c);
    const target = await memberModel.findMembership(team.id, userId, c);
    if (!target) throw new AppError('NOT_FOUND', 404, 'Member not found in this team.');
    if (target.is_leader) throw new AppError('CANNOT_REMOVE_LEADER', 409, 'The leader cannot be removed.');
    await memberModel.deleteMember(team.id, userId, c);
    await recomputeAttribution(team.id, c);
  });
}

export async function transferLeader(team, user, { userId }) {
  await withTransaction(async (c) => {
    await assertLeaderLocked(team, user, c);
    const target = await memberModel.findMembership(team.id, userId, c);
    if (!target) {
      throw new AppError('VALIDATION_ERROR', 422, 'Validation failed.', {
        fields: { userId: 'User is not a member of this team.' },
      });
    }
    if (target.user_id === user.id) return;
    await memberModel.setLeader(team.id, user.id, false, c); // old leader first
    await memberModel.setLeader(team.id, userId, true, c);
  });
  return buildTeamDto(team, user);
}

export async function studentLookup(studentId) {
  const course = await getActiveCourse();
  const student = await userModel.findByStudentId(studentId);
  if (!student || student.role !== 'student') {
    throw new AppError('STUDENT_NOT_FOUND', 404, 'No student with this ID.');
  }
  const membership = await memberModel.findByUser(student.id, course.id);
  return {
    id: student.id,
    fullName: student.full_name,
    studentId: student.student_id,
    hasTeam: !!membership,
  };
}