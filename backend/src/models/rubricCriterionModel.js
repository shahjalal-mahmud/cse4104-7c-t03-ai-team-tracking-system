import { pool } from '../config/db.js';

export async function listByMilestone(milestoneId, db = pool) {
  const { rows } = await db.query(
    'SELECT * FROM rubric_criteria WHERE milestone_id = $1 ORDER BY sort_order, created_at',
    [milestoneId]
  );
  return rows;
}

export async function deleteByMilestone(milestoneId, db = pool) {
  await db.query('DELETE FROM rubric_criteria WHERE milestone_id = $1', [milestoneId]);
}

export async function insertMany(milestoneId, criteria, db = pool) {
  for (const [i, c] of criteria.entries()) {
    await db.query(
      `INSERT INTO rubric_criteria (milestone_id, title, description, max_points, sort_order)
       VALUES ($1, $2, $3, $4, $5)`,
      [milestoneId, c.title, c.description ?? '', c.maxPoints, i]
    );
  }
}

export async function totals(milestoneId, db = pool) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS n, COALESCE(SUM(max_points), 0) AS total
     FROM rubric_criteria WHERE milestone_id = $1`,
    [milestoneId]
  );
  return { count: rows[0].n, total: Number(rows[0].total) };
}