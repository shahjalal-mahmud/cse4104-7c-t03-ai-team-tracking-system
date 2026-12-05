import { pool } from '../config/db.js';

export async function insert(r, db = pool) {
  await db.query(
    `INSERT INTO validation_results (submission_id, check_type, status, message, details)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [r.submissionId, r.checkType, r.status, r.message, JSON.stringify(r.details ?? {})]
  );
}

export async function listBySubmission(submissionId, db = pool) {
  const { rows } = await db.query(
    'SELECT * FROM validation_results WHERE submission_id = $1 ORDER BY checked_at, check_type',
    [submissionId]
  );
  return rows;
}