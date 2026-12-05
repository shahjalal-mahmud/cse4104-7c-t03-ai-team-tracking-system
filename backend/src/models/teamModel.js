import { pool } from '../config/db.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v) => typeof v === 'string' && UUID_RE.test(v);

export async function findById(id, db = pool) {
  if (!isUuid(id)) return null;
  const { rows } = await db.query('SELECT * FROM teams WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function findByRepo(offeringId, owner, name, db = pool) {
  const { rows } = await db.query(
    `SELECT * FROM teams
     WHERE course_offering_id = $1 AND lower(repo_owner) = lower($2) AND lower(repo_name) = lower($3)`,
    [offeringId, owner, name]
  );
  return rows[0] || null;
}

export async function findByMember(userId, offeringId, db = pool) {
  const { rows } = await db.query(
    `SELECT t.*, m.is_leader, m.project_role
     FROM teams t JOIN team_members m ON m.team_id = t.id
     WHERE m.user_id = $1 AND t.course_offering_id = $2`,
    [userId, offeringId]
  );
  return rows[0] || null;
}

export async function lockOffering(offeringId, db) {
  await db.query('SELECT id FROM course_offerings WHERE id = $1 FOR UPDATE', [offeringId]);
}

export async function lockTeam(teamId, db) {
  await db.query('SELECT id FROM teams WHERE id = $1 FOR UPDATE', [teamId]);
}

export async function maxTeamNumber(offeringId, section, db) {
  const { rows } = await db.query(
    `SELECT COALESCE(MAX(team_number), 0)::int AS max
     FROM teams WHERE course_offering_id = $1 AND section = $2`,
    [offeringId, section]
  );
  return rows[0].max;
}

export async function insert(t, db) {
  const { rows } = await db.query(
    `INSERT INTO teams (course_offering_id, name, section, team_number, project_title,
       repository_url, repo_owner, repo_name, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [t.offeringId, t.name, t.section, t.teamNumber, t.projectTitle,
      t.repositoryUrl, t.repoOwner, t.repoName, t.createdBy]
  );
  return rows[0];
}

export async function updateTitle(id, projectTitle, db = pool) {
  const { rows } = await db.query(
    'UPDATE teams SET project_title = $2 WHERE id = $1 RETURNING *',
    [id, projectTitle]
  );
  return rows[0] || null;
}

export async function list({ offeringId, search, section, limit, offset }, db = pool) {
  const like = search ? `%${search.replace(/[\\%_]/g, '\\$&')}%` : null;
  const where = `t.course_offering_id = $1
    AND ($2::text IS NULL OR t.name ILIKE $2)
    AND ($3::text IS NULL OR t.section = $3)`;
  const { rows } = await db.query(
    `SELECT t.*,
       (SELECT count(*)::int FROM team_members x WHERE x.team_id = t.id) AS member_count,
       l.user_id AS leader_user_id, u.full_name AS leader_full_name
     FROM teams t
     LEFT JOIN team_members l ON l.team_id = t.id AND l.is_leader = true
     LEFT JOIN users u ON u.id = l.user_id
     WHERE ${where}
     ORDER BY t.section, t.team_number
     LIMIT $4 OFFSET $5`,
    [offeringId, like, section, limit, offset]
  );
  const count = await db.query(`SELECT count(*)::int AS total FROM teams t WHERE ${where}`, [offeringId, like, section]);
  return { rows, total: count.rows[0].total };
}