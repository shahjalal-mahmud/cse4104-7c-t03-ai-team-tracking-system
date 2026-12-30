import { createHash } from 'node:crypto';
import { AppError } from '../utils/AppError.js';
import { withTransaction } from '../config/db.js';
import { SIGNED_URL_SECONDS } from '../config/constants.js';
import { toStudentStatus } from '../utils/studentStatus.js';
import * as courseModel from '../models/courseOfferingModel.js';
import * as memberModel from '../models/teamMemberModel.js';
import * as milestoneModel from '../models/milestoneModel.js';
import * as requirementModel from '../models/documentRequirementModel.js';
import * as submissionModel from '../models/submissionModel.js';
import * as fileModel from '../models/submissionFileModel.js';
import * as validationModel from '../models/validationResultModel.js';
import * as aiReportModel from '../models/aiReportModel.js';
import { assertCanViewTeam } from './teamAccessService.js';
import { validateSubmission } from './validationService.js';
import { detectFileType } from './fileTypeService.js';
import * as storage from './storageService.js';
import { startSync } from './githubSyncService.js';

const notFound = () => new AppError('NOT_FOUND', 404, 'Submission not found.');
const statusFor = (user, stored) => (user.role === 'instructor' ? stored : toStudentStatus(stored));

const summaryDto = (user, s) => ({
  id: s.id,
  teamId: s.team_id,
  milestoneId: s.milestone_id,
  status: statusFor(user, s.status),
  liveUrl: s.live_url,
  notes: s.notes,
  submittedBy: { id: s.submitted_by, fullName: s.submitted_by_name },
  submittedAt: s.submitted_at,
  isLate: s.is_late,
  createdAt: s.created_at,
});

const fileDto = (f) => ({
  id: f.id,
  requirementKey: f.requirement_key,
  requirementLabel: f.requirement_label,
  originalFilename: f.original_filename,
  sizeBytes: f.size_bytes,
  mimeType: f.mime_type,
  createdAt: f.created_at,
});

const checkDto = (v) => ({
  checkType: v.check_type,
  status: v.status,
  message: v.message,
  details: v.details,
  checkedAt: v.checked_at,
});

async function fullDto(user, row) {
  const [files, checks] = await Promise.all([
    fileModel.listBySubmission(row.id),
    validationModel.listBySubmission(row.id),
  ]);

  const dto = { ...summaryDto(user, row), files: files.map(fileDto), validation: checks.map(checkDto) };
  if (user.role !== 'instructor') return dto;

  const reports = await aiReportModel.listBySubmission(row.id, true);
  dto.aiReviews = reports.map((r) => ({
    id: r.id,
    status: r.status,
    createdAt: r.created_at,
    dismissed: r.dismissed_at !== null,
  }));
  return dto;
}

// Steps 2-6 of doc 08 section 7.3 (step 1, receivedAt, is the route middleware).
export async function createSubmission({ user, team, milestoneId, receivedAt, body, files }) {
  // 2. guards (leader is checked by the route middleware)
  const milestone = await milestoneModel.findById(milestoneId);
  if (!milestone || milestone.course_offering_id !== team.course_offering_id) {
    throw new AppError('NOT_FOUND', 404, 'Milestone not found.');
  }
  if (milestone.status !== 'published') {
    throw new AppError('MILESTONE_NOT_PUBLISHED', 409, 'This milestone is not published.');
  }
  if ((await submissionModel.findByTeamAndMilestones(team.id, [milestone.id])).length) {
    throw new AppError('SUBMISSION_EXISTS', 409, 'This team has already submitted this milestone.');
  }
  const course = await courseModel.getActive();
  if ((await memberModel.countByTeam(team.id)) < course.min_team_size) {
    throw new AppError('TEAM_TOO_SMALL', 409, 'The team is smaller than the minimum team size.');
  }

  // 3. validation before anything is stored (throws 422)
  const requirements = await requirementModel.listByMilestone(milestone.id);
  const byKey = Object.fromEntries((files || []).map((f) => [f.fieldname, f]));
  const liveUrl = typeof body?.liveUrl === 'string' ? body.liveUrl.trim() : '';
  const notes = typeof body?.notes === 'string' ? body.notes.trim() : '';
  const checks = await validateSubmission({ team, milestone, requirements, files: byKey, liveUrl, notes, course });

  // 4. upload outside any transaction
  const items = [];
  for (const r of requirements) {
    const f = byKey[r.key];
    if (!f || !f.size) continue;
    const type = await detectFileType(f.buffer);
    items.push({
      requirement: r,
      file: f,
      mime: type.mime,
      path: storage.buildObjectPath({
        teamId: team.id,
        milestoneId: milestone.id,
        requirementKey: r.key,
        filename: f.originalname,
      }),
    });
  }
  await storage.uploadMany(items.map((i) => ({ path: i.path, buffer: i.file.buffer, contentType: i.mime })));
  const paths = items.map((i) => i.path);

  // 5. one transaction
  let row;
  try {
    row = await withTransaction(async (client) => {
      const s = await submissionModel.create(
        {
          teamId: team.id,
          milestoneId: milestone.id,
          liveUrl: milestone.require_live_url ? liveUrl : null,
          notes: notes || null,
          submittedBy: user.id,
          submittedAt: receivedAt,
          isLate: receivedAt.getTime() > new Date(milestone.deadline).getTime(),
        },
        client
      );
      for (const i of items) {
        await fileModel.insert(
          {
            submissionId: s.id,
            requirementId: i.requirement.id,
            originalFilename: i.file.originalname,
            storagePath: i.path,
            sizeBytes: i.file.size,
            mimeType: i.mime,
            sha256: createHash('sha256').update(i.file.buffer).digest('hex'),
          },
          client
        );
      }
      for (const c of checks) await validationModel.insert({ submissionId: s.id, ...c }, client);
      return s;
    });
  } catch (err) {
    await storage.removeObjects(paths);
    if (err.code === '23505') {
      throw new AppError('SUBMISSION_EXISTS', 409, 'This team has already submitted this milestone.');
    }
    throw err;
  }

  // 6. background sync; never fails the request
  try {
    await startSync(team.id, 'submission', null);
  } catch (err) {
    console.error('Could not start GitHub sync after submission:', err.message);
  }

  return fullDto(user, { ...row, submitted_by_name: user.fullName });
}

export async function getSubmission(user, submissionId) {
  const row = await submissionModel.findById(submissionId);
  if (!row) throw notFound();
  await assertCanViewTeam(user, row.team_id);
  return fullDto(user, row);
}

export async function listTeamSubmissions(user, teamId) {
  const rows = await submissionModel.listByTeam(teamId);
  return rows.map((s) => ({
    ...summaryDto(user, s),
    milestone: {
      id: s.milestone_id,
      weekNumber: s.milestone_week_number,
      title: s.milestone_title,
      deadline: s.milestone_deadline,
    },
  }));
}

export async function getDownloadUrl(user, submissionId, fileId) {
  const row = await submissionModel.findById(submissionId);
  if (!row) throw notFound();
  await assertCanViewTeam(user, row.team_id);
  const file = await fileModel.findById(fileId);
  if (!file || file.submission_id !== row.id) throw new AppError('NOT_FOUND', 404, 'File not found.');
  const url = await storage.createSignedUrl(file.storage_path);
  return { url, expiresInSeconds: SIGNED_URL_SECONDS };
}