import { pool } from '../config/db.js';

export async function insertMany(reportId, flags, db = pool) {
  for (const f of flags) {
    await db.query(
      `INSERT INTO ai_flags (ai_report_id, flag_type, severity, member_user_id, title,
         description, evidence_commit_shas)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [reportId, f.flagType, f.severity, f.memberUserId, f.title, f.description, f.evidenceShas]
    );
  }
}

export async function listByReport(reportId, db = pool) {
  const { rows } = await db.query(
    `SELECT * FROM ai_flags WHERE ai_report_id = $1
     ORDER BY CASE severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, title`,
    [reportId]
  );
  return rows;
}