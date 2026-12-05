import { pool } from '../config/db.js';
import { isUuid } from './teamModel.js';

export async function findByTeamAndMilestones(teamId, milestoneIds, db = pool) {
  if (!milestoneIds.length) return [];
  const { rows } = await db.query(
    `SELECT id, milestone_id, status, is_late FROM submissions
     WHERE team_id = $1 AND milestone_id = ANY($2::uuid[])`,
    [teamId, milestoneIds]
  );
  return rows;
}

export async function countByMilestone(milestoneId, db = pool) {
  const { rows } = await db.query(
    'SELECT count(*)::int AS n FROM submissions WHERE milestone_id = $1',
    [milestoneId]
  );
  return rows[0].n;
}

export async function findSubmittedAt(teamId, milestoneId, db = pool) {
  const { rows } = await db.query(
    'SELECT submitted_at FROM submissions WHERE team_id = $1 AND milestone_id = $2',
    [teamId, milestoneId]
  );
  return rows[0]?.submitted_at ?? null;
}

// Call with a transaction client. A unique violation (23505) bubbles up to the caller.
export async function create(s, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO submissions
       (team_id, milestone_id, status, live_url, notes, submitted_by, submitted_at, is_late)
     VALUES ($1, $2, 'checked', $3, $4, $5, $6, $7) RETURNING *`,
    [s.teamId, s.milestoneId, s.liveUrl, s.notes, s.submittedBy, s.submittedAt, s.isLate]
  );
  return rows[0];
}

export async function findById(id, db = pool) {
  if (!isUuid(id)) return null;
  const { rows } = await db.query(
    `SELECT s.*, u.full_name AS submitted_by_name
     FROM submissions s JOIN users u ON u.id = s.submitted_by
     WHERE s.id = $1`,
    [id]
  );
  return rows[0] || null;
}

export async function listByTeam(teamId, db = pool) {
  const { rows } = await db.query(
    `SELECT s.*, u.full_name AS submitted_by_name,
       m.week_number AS milestone_week_number, m.title AS milestone_title, m.deadline AS milestone_deadline
     FROM submissions s
     JOIN users u ON u.id = s.submitted_by
     JOIN milestones m ON m.id = s.milestone_id
     WHERE s.team_id = $1
     ORDER BY m.week_number
     LIMIT 14`,
    [teamId]
  );
  return rows;
}

export async function updateStatus(id, status, db = pool) {
  await db.query('UPDATE submissions SET status = $2 WHERE id = $1', [id, status]);
}

export async function lockById(id, db) {
  await db.query('SELECT id FROM submissions WHERE id = $1 FOR UPDATE', [id]);
}