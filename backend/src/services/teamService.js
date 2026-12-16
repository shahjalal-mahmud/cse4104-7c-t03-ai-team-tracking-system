import { withTransaction } from '../config/db.js';
import { MAX_TEAMS_PER_SECTION } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { toCamel } from '../utils/caseConverter.js';
import { buildMeta, parsePagination } from '../utils/pagination.js';
import { parseRepositoryUrl, canonicalRepositoryUrl } from '../utils/repositoryUrl.js';
import * as courseModel from '../models/courseOfferingModel.js';
import * as teamModel from '../models/teamModel.js';
import * as memberModel from '../models/teamMemberModel.js';
import * as githubClient from './githubClient.js';

const UNIQUE_ERRORS = {
  teams_offering_name_uq: ['TEAM_NAME_TAKEN', 'Team name already exists in this course.'],
  teams_offering_section_number_uq: ['TEAM_NAME_TAKEN', 'Team name already exists in this course.'],
  teams_offering_repo_uq: ['REPOSITORY_IN_USE', 'Another team already uses this repository.'],
  team_members_offering_user_uq: ['ALREADY_IN_TEAM', 'You already belong to a team.'],
};

export async function getActiveCourse() {
  const course = await courseModel.getActive();
  if (!course) throw new AppError('NOT_FOUND', 404, 'No active course offering.');
  return course;
}

export function memberDto(m, viewer) {
  const dto = {
    userId: m.user_id,
    fullName: m.full_name,
    studentId: m.student_id,
    githubUsername: m.github_username,
    projectRole: m.project_role,
    isLeader: m.is_leader,
  };
  if (viewer.role === 'instructor') dto.email = m.email;
  return dto;
}

const baseDto = (t) => ({
  id: t.id,
  name: t.name,
  section: t.section,
  teamNumber: t.teamNumber,
  projectTitle: t.projectTitle,
  repositoryUrl: t.repositoryUrl,
  repoOwner: t.repoOwner,
  repoName: t.repoName,
  createdAt: t.createdAt,
});

export async function buildTeamDto(team, viewer, db) {
  const members = await memberModel.listByTeam(team.id, db);
  return {
    ...baseDto(toCamel(team)),
    memberCount: members.length,
    members: members.map((m) => memberDto(m, viewer)),
  };
}

export async function createTeam(user, body) {
  const course = await getActiveCourse();
  if (!course.allowed_sections.includes(body.section)) {
    throw new AppError('VALIDATION_ERROR', 422, 'Validation failed.', {
      fields: { section: 'Section is not allowed.' },
    });
  }
  const parsed = parseRepositoryUrl(body.repositoryUrl);
  if (!parsed) throw new AppError('INVALID_REPOSITORY_URL', 422, 'Not a valid github.com repository URL.');
  if (await teamModel.findByMember(user.id, course.id)) {
    throw new AppError('ALREADY_IN_TEAM', 409, 'You already belong to a team.');
  }

  const repo = await githubClient.getRepository(parsed.owner, parsed.name); // before the transaction
  if (await teamModel.findByRepo(course.id, repo.owner, repo.name)) {
    throw new AppError('REPOSITORY_IN_USE', 409, 'Another team already uses this repository.');
  }

  let teamId;
  try {
    teamId = await withTransaction(async (c) => {
      await teamModel.lockOffering(course.id, c);
      const max = await teamModel.maxTeamNumber(course.id, body.section, c);
      if (max >= MAX_TEAMS_PER_SECTION) {
        throw new AppError('TEAM_LIMIT_REACHED', 409, `Section ${body.section} already has ${MAX_TEAMS_PER_SECTION} teams.`);
      }
      const number = max + 1;
      const name = `${course.course_code}-${body.section}-T${String(number).padStart(2, '0')}`;
      if (!new RegExp(course.team_name_pattern).test(name)) {
        throw new AppError('INVALID_TEAM_NAME', 422, `Team name ${name} does not match the name pattern.`);
      }
      const team = await teamModel.insert({
        offeringId: course.id,
        name,
        section: body.section,
        teamNumber: number,
        projectTitle: body.projectTitle,
        repositoryUrl: canonicalRepositoryUrl(repo.owner, repo.name),
        repoOwner: repo.owner,
        repoName: repo.name,
        createdBy: user.id,
      }, c);
      await memberModel.insert({
        teamId: team.id, userId: user.id, offeringId: course.id,
        projectRole: 'Team Leader', isLeader: true,
      }, c);
      return team.id;
    });
  } catch (err) {
    const mapped = err.code === '23505' && UNIQUE_ERRORS[err.constraint];
    if (mapped) throw new AppError(mapped[0], 409, mapped[1]);
    throw err;
  }
  return buildTeamDto(await teamModel.findById(teamId), user);
}

export async function getMyTeam(user) {
  const course = await getActiveCourse();
  const row = await teamModel.findByMember(user.id, course.id);
  if (!row) return null;
  const dto = await buildTeamDto(row, user);
  return { ...dto, myMembership: { isLeader: row.is_leader, projectRole: row.project_role } };
}

export const getTeam = (team, viewer) => buildTeamDto(team, viewer);

export async function listTeams(query) {
  const course = await getActiveCourse();
  const { page, pageSize, limit, offset } = parsePagination(query);
  const { rows, total } = await teamModel.list({
    offeringId: course.id,
    search: query.search || null,
    section: query.section || null,
    limit,
    offset,
  });
  const items = rows.map((r) => ({
    ...baseDto(toCamel(r)),
    memberCount: r.member_count,
    leader: r.leader_user_id ? { userId: r.leader_user_id, fullName: r.leader_full_name } : null,
  }));
  return { items, meta: buildMeta(page, pageSize, total) };
}

export async function updateTitle(team, user, body) {
  if (body.repositoryUrl !== undefined) {
    throw new AppError('REPOSITORY_LOCKED', 409, 'The repository URL can never be changed.');
  }
  if (body.projectTitle === undefined) {
    throw new AppError('VALIDATION_ERROR', 422, 'Validation failed.', {
      fields: { projectTitle: 'Project title is required.' },
    });
  }
  const row = await teamModel.updateTitle(team.id, body.projectTitle);
  return buildTeamDto(row, user);
}