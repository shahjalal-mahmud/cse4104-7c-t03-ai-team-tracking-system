import { AppError } from '../utils/AppError.js';
import { startOfDhakaDay } from '../utils/dates.js';
import * as courseModel from '../models/courseOfferingModel.js';
import * as milestoneModel from '../models/milestoneModel.js';
import * as submissionModel from '../models/submissionModel.js';

// BR-22. Returns { start: Date, end: Date, milestoneId, excludeMerge, excludeBot }.
export async function resolvePeriod(user, team, milestoneId) {
  const course = await courseModel.getActive();
  if (!course) throw new AppError('NOT_FOUND', 404, 'No active course offering.');
  const base = { excludeMerge: course.exclude_merge_commits, excludeBot: course.exclude_bot_commits };
  const courseStart = startOfDhakaDay(course.start_date);
  if (!milestoneId) return { ...base, start: courseStart, end: new Date(), milestoneId: null };

  const m = await milestoneModel.findById(milestoneId);
  if (
    !m ||
    m.course_offering_id !== team.course_offering_id ||
    (user.role !== 'instructor' && m.status !== 'published')
  ) {
    throw new AppError('NOT_FOUND', 404, 'Milestone not found.');
  }
  const lower = (await milestoneModel.listPublished(m.course_offering_id))
    .filter((p) => p.week_number < m.week_number)
    .at(-1);
  const start = lower ? lower.deadline : courseStart;
  let end = m.deadline;
  const submittedAt = await submissionModel.findSubmittedAt(team.id, m.id);
  if (submittedAt && submittedAt > end) end = submittedAt;
  return { ...base, start, end, milestoneId: m.id };
}