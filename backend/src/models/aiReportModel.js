import { pool } from '../config/db.js';

// Startup recovery.
export async function failPending(db = pool) {
  const res = await db.query(
    `UPDATE ai_reports
     SET status = 'failed', error_code = 'INTERRUPTED',
         error_message = 'The server restarted before the review finished.'
     WHERE status = 'pending'`
  );
  return res.rowCount;
}

// Used by recomputeSubmissionStatus (doc 06 Section 6, step 4).
export async function hasCompletedUndismissed(submissionId, client = pool) {
  const { rows } = await client.query(
    `SELECT 1 FROM ai_reports
     WHERE submission_id = $1 AND status = 'completed' AND dismissed_at IS NULL LIMIT 1`,
    [submissionId]
  );
  return rows.length > 0;
}