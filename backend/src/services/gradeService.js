import { withTransaction } from '../config/db.js';
import { GRADE_COMMENT_MIN_FOR_APPROVAL } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import * as submissionModel from '../models/submissionModel.js';
import * as milestoneModel from '../models/milestoneModel.js';
import * as rubricModel from '../models/rubricCriterionModel.js';
import * as gradeModel from '../models/gradeModel.js';
import * as scoreModel from '../models/gradeScoreModel.js';
import { assertCanViewTeam } from './teamAccessService.js';
import { recomputeSubmissionStatus } from './submissionStatusService.js';

const notFound = () => new AppError('NOT_FOUND', 404, 'Submission not found.');
const published = () => new AppError('GRADE_PUBLISHED', 409, 'A published grade cannot be edited. Unpublish it first.');
const transition = (msg) => new AppError('INVALID_GRADE_TRANSITION', 409, msg);

async function buildDto(grade, sub, db) {
  const milestone = await milestoneModel.findById(sub.milestone_id, db);
  const scores = await scoreModel.listForGrade(grade.id, sub.milestone_id, db);
  return {
    id: grade.id,
    submissionId: grade.submission_id,
    status: grade.status,
    totalScore: grade.total_score === null ? null : Number(grade.total_score),
    maxMarks: Number(milestone.max_marks),
    feedback: grade.feedback,
    scores: scores.map((s) => ({
      criterionId: s.criterion_id,
      title: s.title,
      maxPoints: Number(s.max_points),
      score: s.score === null ? null : Number(s.score),
      comment: s.comment,
    })),
    approvedAt: grade.approved_at,
    publishedAt: grade.published_at,
    updatedAt: grade.updated_at,
  };
}

// Loads and locks the submission, then the grade (inside a transaction).
async function lockAll(submissionId, c) {
  const sub = await submissionModel.findById(submissionId, c);
  if (!sub) throw notFound();
  await submissionModel.lockById(sub.id, c);
  const grade = await gradeModel.findBySubmission(sub.id, c, true);
  return { sub, grade };
}

export async function getGrade(user, submissionId) {
  const sub = await submissionModel.findById(submissionId);
  if (!sub) throw notFound();
  await assertCanViewTeam(user, sub.team_id);
  const grade = await gradeModel.findBySubmission(sub.id);
  if (!grade) return null;
  if (user.role !== 'instructor' && grade.status !== 'published') return null;
  return buildDto(grade, sub, undefined);
}

export function saveDraft(user, submissionId, body) {
  return withTransaction(async (c) => {
    const { sub, grade: existing } = await lockAll(submissionId, c);
    if (existing?.status === 'published') throw published();

    const criteria = await rubricModel.listByMilestone(sub.milestone_id, c);
    const byId = new Map(criteria.map((x) => [x.id, x]));
    const fields = {};
    body.scores.forEach((s, i) => {
      const crit = byId.get(s.criterionId);
      if (!crit) fields[`scores.${i}.criterionId`] = 'Criterion does not belong to this milestone.';
      else if (s.score !== null && s.score > Number(crit.max_points)) {
        fields[`scores.${i}.score`] = `Score cannot be more than ${Number(crit.max_points)}.`;
      }
    });
    if (Object.keys(fields).length) {
      throw new AppError('VALIDATION_ERROR', 422, 'Validation failed.', { fields });
    }

    const grade = existing || (await gradeModel.insert({ submissionId: sub.id, userId: user.id }, c));
    await scoreModel.upsertMany(grade.id, body.scores, c);
    const rows = await scoreModel.listForGrade(grade.id, sub.milestone_id, c);
    const cents = rows.reduce((sum, r) => sum + Math.round(Number(r.score ?? 0) * 100), 0);
    const saved = await gradeModel.saveDraft(
      grade.id,
      { feedback: body.feedback ?? grade.feedback, totalScore: cents / 100, userId: user.id },
      c
    );
    await recomputeSubmissionStatus(sub.id, c);
    return buildDto(saved, sub, c);
  });
}

export function approve(user, submissionId) {
  return withTransaction(async (c) => {
    const { sub, grade } = await lockAll(submissionId, c);
    const rows = grade ? await scoreModel.listForGrade(grade.id, sub.milestone_id, c) : await incompleteAll(sub, c);
    if (!grade) throw incomplete(rows);
    if (grade.status === 'published') throw published();
    if (grade.status === 'approved') throw transition('The grade is already approved.');
    const bad = rows.filter((r) => r.score === null || r.comment.trim().length < GRADE_COMMENT_MIN_FOR_APPROVAL);
    if (bad.length) throw incomplete(bad);
    const saved = await gradeModel.setApproved(grade.id, user.id, c);
    await recomputeSubmissionStatus(sub.id, c);
    return buildDto(saved, sub, c);
  });
}

// No grade saved yet: every criterion counts as incomplete.
const incompleteAll = async (sub, c) =>
  (await rubricModel.listByMilestone(sub.milestone_id, c)).map((x) => ({
    criterion_id: x.id, title: x.title, score: null, comment: '',
  }));

const incomplete = (rows) =>
  new AppError('GRADE_INCOMPLETE', 422, 'Every criterion needs a score and a comment of at least 10 characters.', {
    criteria: rows.map((r) => ({
      criterionId: r.criterion_id,
      title: r.title,
      missingScore: r.score === null,
      missingComment: r.comment.trim().length < GRADE_COMMENT_MIN_FOR_APPROVAL,
    })),
  });

export function publish(user, submissionId) {
  return withTransaction(async (c) => {
    const { sub, grade } = await lockAll(submissionId, c);
    if (!grade || grade.status !== 'approved') throw transition('Only an approved grade can be published.');
    const saved = await gradeModel.setPublished(grade.id, user.id, c);
    await recomputeSubmissionStatus(sub.id, c);
    return buildDto(saved, sub, c);
  });
}

export function unpublish(user, submissionId) {
  return withTransaction(async (c) => {
    const { sub, grade } = await lockAll(submissionId, c);
    if (!grade || grade.status !== 'published') throw transition('Only a published grade can be unpublished.');
    const saved = await gradeModel.setUnpublished(grade.id, user.id, c);
    await recomputeSubmissionStatus(sub.id, c);
    return buildDto(saved, sub, c);
  });
}