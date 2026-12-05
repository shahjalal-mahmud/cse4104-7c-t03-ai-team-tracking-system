import { pool } from '../config/db.js';

// One row per rubric criterion of the milestone, with the saved score/comment (null if none yet).
export async function listForGrade(gradeId, milestoneId, db = pool) {
  const { rows } = await db.query(
    `SELECT c.id AS criterion_id, c.title, c.max_points, s.score, COALESCE(s.comment, '') AS comment
     FROM rubric_criteria c
     LEFT JOIN grade_scores s ON s.criterion_id = c.id AND s.grade_id = $1
     WHERE c.milestone_id = $2
     ORDER BY c.sort_order, c.created_at`,
    [gradeId, milestoneId]
  );
  return rows;
}

export async function upsertMany(gradeId, scores, db = pool) {
  for (const s of scores) {
    await db.query(
      `INSERT INTO grade_scores (grade_id, criterion_id, score, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (grade_id, criterion_id) DO UPDATE SET score = EXCLUDED.score, comment = EXCLUDED.comment`,
      [gradeId, s.criterionId, s.score, s.comment ?? '']
    );
  }
}