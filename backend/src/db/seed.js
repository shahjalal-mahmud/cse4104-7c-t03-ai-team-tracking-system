import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';

async function seedOffering() {
  const { rowCount } = await pool.query(
    `INSERT INTO course_offerings (course_code, title, semester_label, start_date, end_date, is_active)
     SELECT $1, $2, $3, $4::date, $5::date, true
     WHERE NOT EXISTS (SELECT 1 FROM course_offerings)`,
    ['CSE4104', 'Software Development III', 'Fall 2026', '2026-09-01', '2027-01-31']
  );
  console.log(rowCount ? 'Created course offering.' : 'Course offering already exists.');
}

async function seedInstructor() {
  const { SEED_INSTRUCTOR_NAME: name, SEED_INSTRUCTOR_EMAIL: email, SEED_INSTRUCTOR_PASSWORD: password } = env;
  if (!name || !email || !password) {
    throw new Error('SEED_INSTRUCTOR_NAME, SEED_INSTRUCTOR_EMAIL and SEED_INSTRUCTOR_PASSWORD must be set.');
  }
  const existing = await pool.query('SELECT 1 FROM users WHERE lower(email) = lower($1)', [email]);
  if (existing.rowCount) {
    console.log('Instructor already exists.');
    return;
  }
  const hash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'instructor')
     ON CONFLICT DO NOTHING`,
    [name, email, hash]
  );
  console.log('Created instructor.');
}

async function run() {
  await seedOffering();
  await seedInstructor();
}

run()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());