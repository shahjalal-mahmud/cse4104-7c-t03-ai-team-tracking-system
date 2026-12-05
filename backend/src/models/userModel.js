import { pool } from '../config/db.js';

const COLUMNS = `id, full_name, student_id, email, password_hash, role, github_username,
  last_login_at, created_at`;

export async function findAuthUserById(id, db = pool) {
  const { rows } = await db.query('SELECT id, role, full_name FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function findById(id, db = pool) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM users WHERE id = $1`, [id]);
  return rows[0] || null;
}

export async function findByEmail(email, db = pool) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM users WHERE lower(email) = lower($1)`, [email]);
  return rows[0] || null;
}

export async function findByStudentId(studentId, db = pool) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM users WHERE student_id = $1`, [studentId]);
  return rows[0] || null;
}

export async function findByGithubUsername(username, db = pool) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM users WHERE lower(github_username) = lower($1)`,
    [username]
  );
  return rows[0] || null;
}

export async function createStudent({ fullName, studentId, email, passwordHash, githubUsername }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO users (full_name, student_id, email, password_hash, role, github_username)
     VALUES ($1, $2, $3, $4, 'student', $5)
     RETURNING ${COLUMNS}`,
    [fullName, studentId, email, passwordHash, githubUsername]
  );
  return rows[0];
}

export async function touchLastLogin(id, db = pool) {
  const { rows } = await db.query(
    `UPDATE users SET last_login_at = now() WHERE id = $1 RETURNING ${COLUMNS}`,
    [id]
  );
  return rows[0] || null;
}

export async function updatePasswordHash(id, passwordHash, db = pool) {
  await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, passwordHash]);
}