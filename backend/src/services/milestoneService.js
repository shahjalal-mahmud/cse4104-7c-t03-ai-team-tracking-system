import { withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { toStudentStatus } from '../utils/studentStatus.js';
import * as milestoneModel from '../models/milestoneModel.js';
import * as docModel from '../models/documentRequirementModel.js';
import * as rubricModel from '../models/rubricCriterionModel.js';
import * as submissionModel from '../models/submissionModel.js';
import * as teamModel from '../models/teamModel.js';
import { getActiveCourse } from './teamService.js';

const LOCK_ALLOWED = ['title', 'description', 'guidelines', 'deadline'];

const COLUMN_FOR = {
  weekNumber: 'week_number',
  title: 'title',
  description: 'description',
  guidelines: 'guidelines',
  deadline: 'deadline',
  maxMarks: 'max_marks',
  requireLiveUrl: 'require_live_url',
};

const notFound = () => new AppError('NOT_FOUND', 404, 'Milestone not found.');
const locked = () => new AppError('MILESTONE_LOCKED', 409, 'Milestone has submissions; this change is not allowed.');
const weekTaken = () => new AppError('MILESTONE_WEEK_TAKEN', 409, 'This week number is already used.');
const fieldErr = (field, msg) =>
  new AppError('VALIDATION_ERROR', 422, 'Validation failed.', { fields: { [field]: msg } });
const cents = (n) => Math.round(Number(n) * 100);

const docDto = (d) => ({
  id: d.id, key: d.key, label: d.label, filenamePattern: d.filename_pattern,
  isRequired: d.is_required, sortOrder: d.sort_order,
});
const critDto = (c) => ({
  id: c.id, title: c.title, description: c.description,
  maxPoints: Number(c.max_points), sortOrder: c.sort_order,
});

function toDto(m, viewer, extra = {}) {
  const dto = {
    id: m.id,
    weekNumber: m.week_number,
    title: m.title,
    description: m.description,
    guidelines: m.guidelines,
    deadline: m.deadline,
    maxMarks: Number(m.max_marks),
    requireLiveUrl: m.require_live_url,
    status: m.status,
    publishedAt: m.published_at,
    createdAt: m.created_at,
  };
  if (viewer.role === 'instructor') dto.hasSubmissions = m.has_submissions;
  return { ...dto, ...extra };
}

async function detail(row, viewer) {
  const docs = await docModel.listByMilestone(row.id);
  const crit = await rubricModel.listByMilestone(row.id);
  return toDto(row, viewer, { documents: docs.map(docDto), rubric: crit.map(critDto) });
}

async function load(id) {
  const row = await milestoneModel.findById(id);
  if (!row) throw notFound();
  return row;
}

// BR-09: later week -> later deadline, among published milestones
async function assertDeadlineOrder(offeringId, selfId, week, deadline) {
  for (const p of await milestoneModel.listPublished(offeringId)) {
    if (p.id === selfId) continue;
    if (p.week_number < week && !(deadline > p.deadline)) {
      throw fieldErr('deadline', `Deadline must be later than the deadline of week ${p.week_number}.`);
    }
    if (p.week_number > week && !(deadline < p.deadline)) {
      throw fieldErr('deadline', `Deadline must be earlier than the deadline of week ${p.week_number}.`);
    }
  }
}

export async function create(user, body) {
  const course = await getActiveCourse();
  if (await milestoneModel.findByWeek(course.id, body.weekNumber)) throw weekTaken();
  let created;
  try {
    created = await milestoneModel.insert({ offeringId: course.id, ...body, createdBy: user.id });
  } catch (err) {
    if (err.code === '23505') throw weekTaken();
    throw err;
  }
  return detail(await milestoneModel.findById(created.id), user);
}

export async function list(user) {
  const course = await getActiveCourse();
  const isInstructor = user.role === 'instructor';
  const rows = await milestoneModel.list({ offeringId: course.id, publishedOnly: !isInstructor });
  let mine = new Map();
  if (!isInstructor) {
    const team = await teamModel.findByMember(user.id, course.id);
    if (team) {
      const subs = await submissionModel.findByTeamAndMilestones(team.id, rows.map((r) => r.id));
      mine = new Map(subs.map((s) => [s.milestone_id, s]));
    }
  }
  return rows.map((m) => {
    if (isInstructor) return toDto(m, user);
    const s = mine.get(m.id);
    return toDto(m, user, {
      mySubmission: s ? { id: s.id, status: toStudentStatus(s.status), isLate: s.is_late } : null,
    });
  });
}

export async function get(user, id) {
  const row = await load(id);
  if (user.role !== 'instructor' && row.status !== 'published') throw notFound();
  return detail(row, user);
}

export async function update(user, id, body) {
  const row = await load(id);

  // Only fields whose value actually changes count against the lock.
  const changed = Object.keys(body).filter(
    (k) =>
      body[k] !== undefined &&
      COLUMN_FOR[k] &&
      String(body[k]) !== String(row[COLUMN_FOR[k]])
  );

  if (row.has_submissions && changed.some((k) => !LOCK_ALLOWED.includes(k))) throw locked();

  if (body.weekNumber !== undefined && body.weekNumber !== row.week_number) {
    const other = await milestoneModel.findByWeek(row.course_offering_id, body.weekNumber);
    if (other && other.id !== row.id) throw weekTaken();
  }
  if (row.status === 'published' && (body.deadline !== undefined || body.weekNumber !== undefined)) {
    await assertDeadlineOrder(
      row.course_offering_id, row.id,
      body.weekNumber ?? row.week_number,
      body.deadline !== undefined ? new Date(body.deadline) : row.deadline
    );
  }
  try {
    await milestoneModel.update(id, body);
  } catch (err) {
    if (err.code === '23505') throw weekTaken();
    throw err;
  }
  return detail(await milestoneModel.findById(id), user);
}

export async function remove(id) {
  const row = await load(id);
  if (row.status !== 'draft' && (await submissionModel.countByMilestone(id)) > 0) throw locked();
  await milestoneModel.remove(id);
}

export async function replaceDocuments(user, id, body) {
  await load(id);
  if ((await submissionModel.countByMilestone(id)) > 0) throw locked();
  await withTransaction(async (c) => {
    await docModel.deleteByMilestone(id, c);
    await docModel.insertMany(id, body.documents, c);
  });
  return detail(await milestoneModel.findById(id), user);
}

export async function replaceRubric(user, id, body) {
  await load(id);
  if ((await submissionModel.countByMilestone(id)) > 0) throw locked();
  await withTransaction(async (c) => {
    await rubricModel.deleteByMilestone(id, c);
    await rubricModel.insertMany(id, body.criteria, c);
  });
  const dto = await detail(await milestoneModel.findById(id), user);
  return { ...dto, rubricTotal: (await rubricModel.totals(id)).total };
}

export async function publish(user, id) {
  const row = await load(id);
  if (row.status === 'published') return detail(row, user);
  const { count, total } = await rubricModel.totals(id);
  if (!count) throw fieldErr('criteria', 'At least one rubric criterion is required.');
  if (cents(total) !== cents(row.max_marks)) {
    throw new AppError('RUBRIC_TOTAL_MISMATCH', 422, 'The rubric total must equal the max marks.', {
      rubricTotal: total,
      maxMarks: Number(row.max_marks),
    });
  }
  if (!(row.deadline > new Date())) throw fieldErr('deadline', 'Deadline must be in the future.');
  await assertDeadlineOrder(row.course_offering_id, row.id, row.week_number, row.deadline);
  await milestoneModel.setStatus(id, 'published');
  return detail(await milestoneModel.findById(id), user);
}

export async function unpublish(user, id) {
  const row = await load(id);
  if ((await submissionModel.countByMilestone(id)) > 0) throw locked();
  if (row.status === 'draft') return detail(row, user);
  await milestoneModel.setStatus(id, 'draft');
  return detail(await milestoneModel.findById(id), user);
}