import { pool } from '../config/db.js';
import { isUuid } from './teamModel.js';

const SELECT = `m.*, EXISTS (SELECT 1 FROM submissions s WHERE s.milestone_id = m.id) AS has_submissions`;

const COLS = {
  weekNumber: 'week_number',
  title: 'title',
  description: 'description',
  guidelines: 'guidelines',
  deadline: 'deadline',
  maxMarks: 'max_marks',
  requireLiveUrl: 'require_live_url',
};

export async function findById(id, db = pool) {
  if (!isUuid(id)) return null;
  const { rows } = await db.query(`SELECT ${SELECT} FROM milestones m WHERE m.id = $1`, [id]);
  return rows[0] || null;
}

export async function findByWeek(offeringId, weekNumber, db = pool) {
  const { rows } = await db.query(
    'SELECT id FROM milestones WHERE course_offering_id = $1 AND week_number = $2',
    [offeringId, weekNumber]
  );
  return rows[0] || null;
}

export async function list({ offeringId, publishedOnly }, db = pool) {
  const { rows } = await db.query(
    `SELECT ${SELECT} FROM milestones m
     WHERE m.course_offering_id = $1 AND ($2::boolean = false OR m.status = 'published')
     ORDER BY m.week_number`,
    [offeringId, publishedOnly]
  );
  return rows;
}

export const listPublished = (offeringId, db = pool) => list({ offeringId, publishedOnly: true }, db);

export async function insert(m, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO milestones (course_offering_id, week_number, title, description, guidelines,
       deadline, max_marks, require_live_url, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    [m.offeringId, m.weekNumber, m.title, m.description ?? '', m.guidelines ?? '',
      m.deadline, m.maxMarks, m.requireLiveUrl ?? false, m.createdBy]
  );
  return rows[0];
}

export async function update(id, fields, db = pool) {
  const keys = Object.keys(fields).filter((k) => COLS[k] && fields[k] !== undefined);
  if (!keys.length) return;
  const sets = keys.map((k, i) => `${COLS[k]} = $${i + 2}`).join(', ');
  await db.query(`UPDATE milestones SET ${sets} WHERE id = $1`, [id, ...keys.map((k) => fields[k])]);
}

export async function setStatus(id, status, db = pool) {
  await db.query(
    `UPDATE milestones SET status = $2::text,
       published_at = CASE WHEN $2::text = 'published' THEN now() ELSE NULL END
     WHERE id = $1`,
    [id, status]
  );
}

export async function remove(id, db = pool) {
  await db.query('DELETE FROM milestones WHERE id = $1', [id]);
}