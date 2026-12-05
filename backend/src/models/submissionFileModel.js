import { pool } from '../config/db.js';
import { isUuid } from './teamModel.js';

export async function insert(f, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO submission_files
       (submission_id, requirement_id, original_filename, storage_path, size_bytes, mime_type, sha256)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [f.submissionId, f.requirementId, f.originalFilename, f.storagePath, f.sizeBytes, f.mimeType, f.sha256]
  );
  return rows[0];
}

export async function listBySubmission(submissionId, db = pool) {
  const { rows } = await db.query(
    `SELECT f.*, r.key AS requirement_key, r.label AS requirement_label
     FROM submission_files f
     JOIN milestone_document_requirements r ON r.id = f.requirement_id
     WHERE f.submission_id = $1
     ORDER BY r.sort_order, f.created_at`,
    [submissionId]
  );
  return rows;
}

export async function findById(id, db = pool) {
  if (!isUuid(id)) return null;
  const { rows } = await db.query('SELECT * FROM submission_files WHERE id = $1', [id]);
  return rows[0] || null;
}