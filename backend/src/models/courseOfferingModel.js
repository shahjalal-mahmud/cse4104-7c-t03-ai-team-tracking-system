import { pool } from '../config/db.js';

const COLUMNS = `id, course_code, title, semester_label,
  to_char(start_date, 'YYYY-MM-DD') AS start_date,
  to_char(end_date, 'YYYY-MM-DD') AS end_date,
  allowed_sections, team_name_pattern, registration_code, min_team_size, max_team_size,
  exclude_merge_commits, exclude_bot_commits`;

export async function getActive(db = pool) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM course_offerings WHERE is_active = true LIMIT 1`
  );
  return rows[0] || null;
}