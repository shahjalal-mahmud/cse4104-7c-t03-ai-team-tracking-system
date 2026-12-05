import { pool } from '../config/db.js';

export async function insert({ teamId, triggeredBy, trigger, repoFullName }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO github_sync_runs (team_id, triggered_by, trigger, repo_full_name)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [teamId, triggeredBy, trigger, repoFullName]
  );
  return rows[0];
}

export async function findLatest(teamId, db = pool) {
  const { rows } = await db.query(
    'SELECT * FROM github_sync_runs WHERE team_id = $1 ORDER BY created_at DESC LIMIT 1',
    [teamId]
  );
  return rows[0] || null;
}

export async function findActive(teamId, db = pool) {
  const { rows } = await db.query(
    `SELECT * FROM github_sync_runs WHERE team_id = $1 AND status IN ('queued', 'running') LIMIT 1`,
    [teamId]
  );
  return rows[0] || null;
}

// Interrupted runs (server restart) do not start a cooldown.
export async function findLastFinished(teamId, db = pool) {
  const { rows } = await db.query(
    `SELECT * FROM github_sync_runs
     WHERE team_id = $1 AND finished_at IS NOT NULL AND status IN ('completed', 'failed')
       AND error_code IS DISTINCT FROM 'INTERRUPTED'
     ORDER BY finished_at DESC LIMIT 1`,
    [teamId]
  );
  return rows[0] || null;
}

export async function markRunning(id, db = pool) {
  await db.query(`UPDATE github_sync_runs SET status = 'running', started_at = now() WHERE id = $1`, [id]);
}

export async function complete(id, { found, added, truncated }, db = pool) {
  await db.query(
    `UPDATE github_sync_runs
     SET status = 'completed', finished_at = now(), commits_found = $2, commits_new = $3, truncated = $4
     WHERE id = $1`,
    [id, found, added, truncated]
  );
}

export async function fail(id, { found, added, truncated, errorCode, errorMessage }, db = pool) {
  await db.query(
    `UPDATE github_sync_runs
     SET status = 'failed', finished_at = now(), commits_found = $2, commits_new = $3, truncated = $4,
         error_code = $5, error_message = $6
     WHERE id = $1`,
    [id, found, added, truncated, errorCode, errorMessage]
  );
}

export async function failUnfinished(db = pool) {
  const res = await db.query(
    `UPDATE github_sync_runs
     SET status = 'failed', finished_at = now(), error_code = 'INTERRUPTED',
         error_message = 'The server restarted before the sync finished.'
     WHERE status IN ('queued', 'running')`
  );
  return res.rowCount;
}