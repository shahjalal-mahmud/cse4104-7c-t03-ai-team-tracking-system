import { pool } from '../config/db.js';

export async function listByMilestone(milestoneId, db = pool) {
  const { rows } = await db.query(
    'SELECT * FROM milestone_document_requirements WHERE milestone_id = $1 ORDER BY sort_order, created_at',
    [milestoneId]
  );
  return rows;
}

export async function deleteByMilestone(milestoneId, db = pool) {
  await db.query('DELETE FROM milestone_document_requirements WHERE milestone_id = $1', [milestoneId]);
}

export async function insertMany(milestoneId, docs, db = pool) {
  for (const [i, d] of docs.entries()) {
    await db.query(
      `INSERT INTO milestone_document_requirements
         (milestone_id, key, label, filename_pattern, is_required, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [milestoneId, d.key, d.label, d.filenamePattern, d.isRequired ?? true, i]
    );
  }
}