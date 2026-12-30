import { pool } from '../config/db.js';
import { isUuid } from './teamModel.js';

const SELECT = `SELECT r.*, u.full_name AS requested_by_name
  FROM ai_reports r JOIN users u ON u.id = r.requested_by`;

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

// A second pending report for the same submission raises 23505.
export async function insert(r, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO ai_reports (submission_id, requested_by, model, prompt_version,
       period_start, period_end, label_map, metrics_snapshot)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb) RETURNING *`,
    [r.submissionId, r.requestedBy, r.model, r.promptVersion, r.periodStart, r.periodEnd,
      JSON.stringify(r.labelMap), JSON.stringify(r.metricsSnapshot)]
  );
  return rows[0];
}

export async function complete(id, { result, inputHash, tokensInput, tokensOutput }, db = pool) {
  const res = await db.query(
    `UPDATE ai_reports
     SET status = 'completed', result = $2::jsonb, input_hash = $3,
         tokens_input = $4, tokens_output = $5, completed_at = now()
     WHERE id = $1 AND status = 'pending'`,
    [id, JSON.stringify(result), inputHash, tokensInput, tokensOutput]
  );
  return res.rowCount === 1;
}

export async function fail(id, f, db = pool) {
  await db.query(
    `UPDATE ai_reports
     SET status = 'failed', error_code = $2, error_message = $3, input_hash = $4,
         tokens_input = $5, tokens_output = $6, completed_at = now()
     WHERE id = $1 AND status = 'pending'`,
    [id, f.errorCode, f.errorMessage, f.inputHash, f.tokensInput, f.tokensOutput]
  );
}

export async function findById(id, db = pool) {
  if (!isUuid(id)) return null;
  const { rows } = await db.query(`${SELECT} WHERE r.id = $1`, [id]);
  return rows[0] || null;
}

export async function listBySubmission(submissionId, includeDismissed = false, db = pool) {
  const { rows } = await db.query(
    `${SELECT}
     WHERE r.submission_id = $1 AND ($2::boolean OR r.dismissed_at IS NULL)
     ORDER BY r.created_at DESC`,
    [submissionId, includeDismissed]
  );
  return rows;
}

// Keeps the first dismissal if called twice.
export async function dismiss(id, userId, db = pool) {
  await db.query(
    `UPDATE ai_reports
     SET dismissed_at = COALESCE(dismissed_at, now()), dismissed_by = COALESCE(dismissed_by, $2)
     WHERE id = $1`,
    [id, userId]
  );
}

export async function countRecentByUser(userId, db = pool) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS n FROM ai_reports
     WHERE requested_by = $1 AND created_at > now() - interval '1 hour'`,
    [userId]
  );
  return rows[0].n;
}