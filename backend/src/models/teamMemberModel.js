import { pool } from '../config/db.js';

export async function insert({ teamId, userId, offeringId, projectRole, isLeader }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO team_members (team_id, user_id, course_offering_id, project_role, is_leader)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [teamId, userId, offeringId, projectRole, isLeader]
  );
  return rows[0];
}

export async function listByTeam(teamId, db = pool) {
  const { rows } = await db.query(
    `SELECT m.user_id, m.project_role, m.is_leader,
       u.full_name, u.student_id, u.github_username, u.email
     FROM team_members m JOIN users u ON u.id = m.user_id
     WHERE m.team_id = $1
     ORDER BY m.is_leader DESC, m.created_at, u.full_name`,
    [teamId]
  );
  return rows;
}

export async function countByTeam(teamId, db = pool) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM team_members WHERE team_id = $1', [teamId]);
  return rows[0].n;
}

export async function findMembership(teamId, userId, db = pool) {
  const { rows } = await db.query(
    'SELECT * FROM team_members WHERE team_id = $1 AND user_id = $2',
    [teamId, userId]
  );
  return rows[0] || null;
}

export async function findByUser(userId, offeringId, db = pool) {
  const { rows } = await db.query(
    `SELECT team_id, is_leader, project_role FROM team_members
     WHERE user_id = $1 AND course_offering_id = $2`,
    [userId, offeringId]
  );
  return rows[0] || null;
}

export async function deleteMember(teamId, userId, db = pool) {
  await db.query('DELETE FROM team_members WHERE team_id = $1 AND user_id = $2', [teamId, userId]);
}

export async function setLeader(teamId, userId, isLeader, db = pool) {
  await db.query(
    'UPDATE team_members SET is_leader = $3 WHERE team_id = $1 AND user_id = $2',
    [teamId, userId, isLeader]
  );
}