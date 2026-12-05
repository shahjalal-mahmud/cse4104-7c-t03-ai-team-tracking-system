import { pool } from '../config/db.js';

export async function findBySubmission(submissionId, db = pool, lock = false) {
  const { rows } = await db.query(
    `SELECT * FROM grades WHERE submission_id = $1 ${lock ? 'FOR UPDATE' : ''}`,
    [submissionId]
  );
  return rows[0] || null;
}

export async function insert({ submissionId, userId }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO grades (submission_id, created_by, updated_by) VALUES ($1, $2, $2) RETURNING *`,
    [submissionId, userId]
  );
  return rows[0];
}

// Save always returns the grade to draft and clears the approval.
export async function saveDraft(id, { feedback, totalScore, userId }, db = pool) {
  const { rows } = await db.query(
    `UPDATE grades SET status = 'draft', feedback = $2, total_score = $3, updated_by = $4,
       approved_by = NULL, approved_at = NULL
     WHERE id = $1 RETURNING *`,
    [id, feedback, totalScore, userId]
  );
  return rows[0];
}

export async function setApproved(id, userId, db = pool) {
  const { rows } = await db.query(
    `UPDATE grades SET status = 'approved', approved_by = $2, approved_at = now(), updated_by = $2
     WHERE id = $1 RETURNING *`,
    [id, userId]
  );
  return rows[0];
}

export async function setPublished(id, userId, db = pool) {
  const { rows } = await db.query(
    `UPDATE grades SET status = 'published', published_by = $2, published_at = now(), updated_by = $2
     WHERE id = $1 RETURNING *`,
    [id, userId]
  );
  return rows[0];
}

export async function setUnpublished(id, userId, db = pool) {
  const { rows } = await db.query(
    `UPDATE grades SET status = 'approved', published_by = NULL, published_at = NULL, updated_by = $2
     WHERE id = $1 RETURNING *`,
    [id, userId]
  );
  return rows[0];
}