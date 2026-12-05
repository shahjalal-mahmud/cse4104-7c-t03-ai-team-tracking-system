import { pool } from '../config/db.js';

export async function listTeams({ offeringId, milestoneId, limit, offset }, db = pool) {
  const { rows } = await db.query(
    `SELECT t.id AS team_id, t.name AS team_name, t.section,
       l.user_id AS leader_user_id, u.full_name AS leader_full_name,
       s.id AS submission_id, s.status AS submission_status, s.is_late,
       g.status AS grade_status,
       (SELECT r.finished_at FROM github_sync_runs r
        WHERE r.team_id = t.id AND r.finished_at IS NOT NULL
        ORDER BY r.finished_at DESC LIMIT 1) AS last_sync_at
     FROM teams t
     LEFT JOIN team_members l ON l.team_id = t.id AND l.is_leader = true
     LEFT JOIN users u ON u.id = l.user_id
     LEFT JOIN submissions s ON s.team_id = t.id AND s.milestone_id = $2
     LEFT JOIN grades g ON g.submission_id = s.id
     WHERE t.course_offering_id = $1
     ORDER BY t.section, t.team_number
     LIMIT $3 OFFSET $4`,
    [offeringId, milestoneId, limit, offset]
  );
  const count = await db.query('SELECT count(*)::int AS n FROM teams WHERE course_offering_id = $1', [offeringId]);
  return { rows, total: count.rows[0].n };
}