import { z } from 'zod';
import {
  PROJECT_TITLE_MIN, PROJECT_TITLE_MAX, PROJECT_ROLE_MIN, PROJECT_ROLE_MAX, STUDENT_ID_LENGTH,
} from '../config/constants.js';
import { paginationFields } from '../utils/pagination.js';

const projectTitle = z
  .string()
  .trim()
  .min(PROJECT_TITLE_MIN, `Project title must be at least ${PROJECT_TITLE_MIN} characters.`)
  .max(PROJECT_TITLE_MAX, `Project title must be at most ${PROJECT_TITLE_MAX} characters.`);

const studentId = z
  .string()
  .regex(new RegExp(`^[0-9]{${STUDENT_ID_LENGTH}}$`), `Student ID must be exactly ${STUDENT_ID_LENGTH} digits.`);

export const createTeamBody = z.object({
  section: z.string().trim().min(1, 'Section is required.'),
  projectTitle,
  repositoryUrl: z.string().trim().min(1, 'Repository URL is required.'),
});

// repositoryUrl is accepted here only so the service can answer REPOSITORY_LOCKED.
export const updateTitleBody = z.object({
  projectTitle: projectTitle.optional(),
  repositoryUrl: z.unknown().optional(),
});

export const addMemberBody = z.object({
  studentId,
  projectRole: z
    .string()
    .trim()
    .min(PROJECT_ROLE_MIN, `Project role must be at least ${PROJECT_ROLE_MIN} characters.`)
    .max(PROJECT_ROLE_MAX, `Project role must be at most ${PROJECT_ROLE_MAX} characters.`),
});

export const removeMemberParams = z.object({
  teamId: z.string(),
  userId: z.string().uuid('User ID is not valid.'),
});

export const transferLeaderBody = z.object({
  userId: z.string().uuid('User ID is not valid.'),
});

export const lookupQuery = z.object({ studentId });

export const listTeamsQuery = z.object({
  search: z.string().trim().optional(),
  section: z.string().trim().optional(),
  ...paginationFields,
});