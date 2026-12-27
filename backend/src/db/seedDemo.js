import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { pool, withTransaction } from '../config/db.js';
import {
  DEMO_PASSWORD,
  DEMO_EMAIL_DOMAIN,
  DEMO_REGISTRATION_CODE,
  demoId,
  assertNotProduction,
  purgeDemoRows,
} from './demoShared.js';

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const NOW = Date.now();
const daysFromNow = (d) => new Date(NOW + d * DAY);

/* ---------- Data ---------- */

// handle, full name. Order defines the fixed IDs and student IDs.
const STUDENTS = [
  ['arif', 'Arif Hossain'],
  ['nusrat', 'Nusrat Jahan'],
  ['tanvir', 'Tanvir Ahmed'],
  ['sadia', 'Sadia Islam'],
  ['rakib', 'Rakib Hasan'],
  ['mitu', 'Mitu Akter'],
  ['sabbir', 'Sabbir Rahman'],
  ['farhana', 'Farhana Yasmin'],
  ['imran', 'Imran Kabir'],
  ['tasnim', 'Tasnim Ferdous'],
  ['nayeem', 'Nayeem Uddin'],
  ['lamia', 'Lamia Chowdhury'],
  ['solo1', 'Shuvo Das'], // no team: test "create team"
  ['solo2', 'Priya Roy'], // no team: test "add member"
];

// First member is the leader. weight = share of commits.
const TEAMS = [
  {
    section: '7A',
    title: 'Smart Library Management System',
    repo: 'smart-library',
    members: [
      ['arif', 'Backend Developer', 4],
      ['nusrat', 'Frontend Developer', 4],
      ['tanvir', 'Database Manager', 3],
      ['sadia', 'UI/UX and Testing', 3],
    ],
  },
  {
    section: '7B',
    title: 'Online Blood Donation Network',
    repo: 'blood-network',
    bulkPush: true, // most work lands just before a deadline
    members: [
      ['rakib', 'Full Stack Developer', 10],
      ['mitu', 'Frontend Developer', 3],
      ['sabbir', 'Documentation', 0], // inactive member
    ],
  },
  {
    section: '7C',
    title: 'Campus Lost and Found Portal',
    repo: 'lost-and-found',
    members: [
      ['farhana', 'Team Lead and Backend', 3],
      ['imran', 'Frontend Developer', 3],
      ['tasnim', 'QA Engineer', 1],
    ],
  },
  {
    section: '7C',
    title: 'Hostel Meal Tracking App',
    repo: 'meal-tracker',
    empty: true, // no commits, no submissions: test empty states
    members: [
      ['nayeem', 'Backend Developer', 0],
      ['lamia', 'Frontend Developer', 0],
    ],
  },
];

const MILESTONES = [
  { title: 'Project Proposal', doc: 'Proposal', due: -28, status: 'published' },
  { title: 'Software Requirements Specification', doc: 'SRS', due: -21, status: 'published' },
  { title: 'System Design and ER Diagram', doc: 'Design', due: -14, status: 'published' },
  { title: 'UI Wireframes', doc: 'Wireframes', due: -3, status: 'published' },
  { title: 'Backend API Progress', doc: 'Progress', due: 6, status: 'published' },
  { title: 'Testing Report', doc: 'Testing', due: 20, status: 'draft' },
];

const RUBRIC = [
  ['Completeness', 'All required sections are present.', 4],
  ['Quality', 'Clear, correct and well organised.', 4],
  ['Presentation', 'Formatting and readability.', 2],
];
const MAX_MARKS = RUBRIC.reduce((sum, r) => sum + r[2], 0);

// [milestone index, team index, grade state, rubric scores, late?]
const SUBMISSIONS = [
  [0, 0, 'published', [4, 3.5, 2]],
  [0, 1, 'published', [3, 2.5, 1.5]],
  [0, 2, 'published', [3.5, 3, 1.5]],
  [1, 0, 'published', [3.5, 3.5, 2]],
  [1, 1, 'approved', [2.5, 2, 1], true],
  [1, 2, 'draft', [3, null, null]],
  [2, 0, 'approved', [4, 3, 1.5]],
  [2, 1, null, null],
  [2, 2, null, null, true],
  [3, 0, null, null],
];

/* ---------- Helpers ---------- */

function makePdf(text) {
  const stream = `BT /F1 16 Tf 60 780 Td (${text.replace(/[()\\]/g, '')}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

// Small seeded random generator, so every run produces the same pattern.
function randomFrom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const sha1 = (text) => crypto.createHash('sha1').update(text).digest('hex');

const MESSAGES = [
  'feat: add login form validation',
  'feat: create dashboard layout',
  'fix: handle empty list state',
  'docs: update README setup steps',
  'refactor: move queries into models',
  'test: add API test cases',
  'style: tidy spacing and naming',
  'feat: add search and pagination',
  'update',
  'fix',
];

function buildCommits(team, repoFullName) {
  if (team.empty) return [];
  const rand = randomFrom(sha1(team.repo).charCodeAt(0) * 1000 + 7);
  const pool_ = team.members.flatMap(([handle, , weight]) => Array(weight).fill(handle));
  const commits = [];

  const add = (n, at, fields) => {
    const sha = sha1(`${team.repo}-${n}`);
    commits.push({
      sha,
      authored_at: at.toISOString(),
      committed_at: at.toISOString(),
      additions: 5 + Math.floor(rand() * 180),
      deletions: Math.floor(rand() * 60),
      files_changed: 1 + Math.floor(rand() * 8),
      is_merge: false,
      is_bot: false,
      branches: ['main'],
      html_url: `https://github.com/${repoFullName}/commit/${sha}`,
      ...fields,
    });
  };

  const byHandle = (handle) => {
    const index = STUDENTS.findIndex((s) => s[0] === handle);
    return {
      author_login: `cl-demo-${handle}`,
      author_name: STUDENTS[index][1],
      author_email: `${handle}@${DEMO_EMAIL_DOMAIN}`,
      member_user_id: demoId('user', index + 1),
    };
  };

  for (let n = 0; n < 70; n += 1) {
    const handle = pool_[Math.floor(rand() * pool_.length)];
    const bulk = team.bulkPush && n >= 25;
    const at = bulk
      ? new Date(daysFromNow(-14).getTime() - rand() * 6 * HOUR)
      : new Date(NOW - (0.1 + rand() * 40) * DAY);
    add(n, at, { ...byHandle(handle), message: MESSAGES[Math.floor(rand() * MESSAGES.length)] });
  }

  const leader = byHandle(team.members[0][0]);
  add('merge', daysFromNow(-5), { ...leader, message: "Merge branch 'frontend'", is_merge: true });
  add('bot', daysFromNow(-4), {
    author_login: 'dependabot[bot]',
    author_name: 'dependabot[bot]',
    author_email: 'bot@users.noreply.github.com',
    member_user_id: null,
    message: 'chore(deps): bump express',
    is_bot: true,
  });
  add('unknown', daysFromNow(-2), {
    author_login: null,
    author_name: 'Unknown PC',
    author_email: 'user@localhost',
    member_user_id: null,
    message: 'fix: config change',
  });
  return commits;
}

/* ---------- Inserts ---------- */

async function loadContext(client) {
  const offering = (
    await client.query('SELECT id, allowed_sections FROM course_offerings WHERE is_active = true')
  ).rows[0];
  const instructor = (
    await client.query(
      "SELECT id FROM users WHERE lower(email) = lower($1) AND role = 'instructor'",
      [env.SEED_INSTRUCTOR_EMAIL]
    )
  ).rows[0];
  if (!offering || !instructor) {
    throw new Error('Course offering or instructor missing. Run "npm run seed" first.');
  }
  return { offering, instructorId: instructor.id };
}

async function insertStudents(client, passwordHash) {
  for (const [i, [handle, name]] of STUDENTS.entries()) {
    await client.query(
      `INSERT INTO users (id, full_name, student_id, email, password_hash, role, github_username)
       VALUES ($1, $2, $3, $4, $5, 'student', $6)`,
      [
        demoId('user', i + 1),
        name,
        String(99000000001 + i),
        `${handle}@${DEMO_EMAIL_DOMAIN}`,
        passwordHash,
        `cl-demo-${handle}`,
      ]
    );
  }
}

async function insertTeams(client, offering) {
  const result = [];
  for (const [i, team] of TEAMS.entries()) {
    const id = demoId('team', i + 1);
    const section = offering.allowed_sections.includes(team.section)
      ? team.section
      : offering.allowed_sections[0];
    const { rows } = await client.query(
      `SELECT COALESCE(MAX(team_number), 0) + 1 AS next
         FROM teams WHERE course_offering_id = $1 AND section = $2`,
      [offering.id, section]
    );
    const number = rows[0].next;
    const name = `CSE4104-${section}-T${String(number).padStart(2, '0')}`;
    const owner = 'courselens-demo';
    const userId = (handle) => demoId('user', STUDENTS.findIndex((s) => s[0] === handle) + 1);

    await client.query(
      `INSERT INTO teams (id, course_offering_id, name, section, team_number, project_title,
                          repository_url, repo_owner, repo_name, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        id, offering.id, name, section, number, team.title,
        `https://github.com/${owner}/${team.repo}`, owner, team.repo,
        userId(team.members[0][0]),
      ]
    );

    for (const [m, [handle, role]] of team.members.entries()) {
      await client.query(
        `INSERT INTO team_members (team_id, user_id, course_offering_id, project_role, is_leader)
         VALUES ($1,$2,$3,$4,$5)`,
        [id, userId(handle), offering.id, role, m === 0]
      );
    }
    result.push({ ...team, id, name, repoFullName: `${owner}/${team.repo}`, leaderId: userId(team.members[0][0]) });
  }
  return result;
}

async function insertMilestones(client, offeringId, instructorId) {
  const { rows } = await client.query(
    'SELECT week_number FROM milestones WHERE course_offering_id = $1',
    [offeringId]
  );
  const used = new Set(rows.map((r) => r.week_number));
  // Start at week 2, skip weeks you already use, fall back to week 1.
  const free = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1].filter((w) => !used.has(w));
  if (free.length < MILESTONES.length) {
    throw new Error(`Need ${MILESTONES.length} free week numbers, found ${free.length}.`);
  }
  const weeks = free.slice(0, MILESTONES.length).sort((a, b) => a - b);

  const result = [];
  for (const [i, m] of MILESTONES.entries()) {
    const id = demoId('milestone', i + 1);
    const deadline = daysFromNow(m.due);
    const published = m.status === 'published';
    await client.query(
      `INSERT INTO milestones (id, course_offering_id, week_number, title, description, guidelines,
                               deadline, max_marks, require_live_url, status, published_at, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,false,$9,$10,$11)`,
      [
        id, offeringId, weeks[i], m.title,
        `Submit your ${m.title.toLowerCase()} for review.`,
        'Upload one PDF using the exact file name shown. Maximum size is 10 MB.',
        deadline, MAX_MARKS, m.status,
        published ? new Date(deadline.getTime() - 7 * DAY) : null,
        instructorId,
      ]
    );

    const requirement = await client.query(
      `INSERT INTO milestone_document_requirements (milestone_id, key, label, filename_pattern)
       VALUES ($1,$2,$3,$4) RETURNING id`,
      [id, m.doc.toLowerCase(), `${m.doc} document`, `{TEAM}_${m.doc}.pdf`]
    );

    const criteria = [];
    for (const [order, [title, description, points]] of RUBRIC.entries()) {
      const inserted = await client.query(
        `INSERT INTO rubric_criteria (milestone_id, title, description, max_points, sort_order)
         VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [id, title, description, points, order]
      );
      criteria.push(inserted.rows[0].id);
    }
    result.push({ ...m, id, deadline, requirementId: requirement.rows[0].id, criteria });
  }
  return result;
}

async function insertGrade(client, { submissionId, milestone, state, scores, instructorId, at }) {
  const approved = state === 'approved' || state === 'published';
  const published = state === 'published';
  const total = scores.every((s) => s === null) ? null : scores.reduce((sum, s) => sum + (s ?? 0), 0);

  const { rows } = await client.query(
    `INSERT INTO grades (submission_id, status, total_score, feedback, approved_by, approved_at,
                         published_by, published_at, created_by, updated_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9) RETURNING id`,
    [
      submissionId, state, total,
      state === 'draft'
        ? 'Still reviewing.'
        : 'Good work overall. Add more detail to the weaker sections next time.',
      approved ? instructorId : null, approved ? at : null,
      published ? instructorId : null, published ? at : null,
      instructorId,
    ]
  );

  for (const [i, score] of scores.entries()) {
    await client.query(
      'INSERT INTO grade_scores (grade_id, criterion_id, score, comment) VALUES ($1,$2,$3,$4)',
      [rows[0].id, milestone.criteria[i], score, score === null ? '' : 'Reviewed.']
    );
  }
}

async function insertSubmissions(client, { teams, milestones, instructorId, supabase, uploaded }) {
  const statusFor = { published: 'published', approved: 'graded' };
  const checks = [
    ['required_fields', 'passed', 'All required fields are present.'],
    ['team_name_format', 'passed', 'Team name format is valid.'],
    ['file_names', 'passed', 'File names match the requirements.'],
    ['file_types', 'passed', 'File types are allowed.'],
    ['file_sizes', 'passed', 'File sizes are within the limit.'],
    ['repository_accessible', 'passed', 'Repository is publicly accessible.'],
    ['live_url', 'skipped', 'No live URL required.'],
  ];

  for (const [i, [mi, ti, state, scores, late]] of SUBMISSIONS.entries()) {
    const id = demoId('submission', i + 1);
    const milestone = milestones[mi];
    const team = teams[ti];
    const at = new Date(milestone.deadline.getTime() + (late ? 5 : -20) * HOUR);

    await client.query(
      `INSERT INTO submissions (id, team_id, milestone_id, status, notes, submitted_by, submitted_at, is_late)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, team.id, milestone.id, statusFor[state] ?? 'checked', 'Demo submission.', team.leaderId, at, Boolean(late)]
    );

    const filename = `${team.name}_${milestone.doc}.pdf`;
    const path = `demo-seed/${id}/${filename}`;
    const buffer = makePdf(`${team.name} - ${milestone.title} (demo file)`);
    const { error } = await supabase.storage
      .from(env.SUPABASE_BUCKET)
      .upload(path, buffer, { contentType: 'application/pdf', upsert: true });
    if (error) throw new Error(`Storage upload failed: ${error.message}`);
    uploaded.add(path);

    await client.query(
      `INSERT INTO submission_files (submission_id, requirement_id, original_filename, storage_path,
                                     size_bytes, mime_type, sha256)
       VALUES ($1,$2,$3,$4,$5,'application/pdf',$6)`,
      [id, milestone.requirementId, filename, path, buffer.length,
       crypto.createHash('sha256').update(buffer).digest('hex')]
    );

    for (const [type, status, message] of checks) {
      await client.query(
        'INSERT INTO validation_results (submission_id, check_type, status, message) VALUES ($1,$2,$3,$4)',
        [id, type, status, message]
      );
    }

    if (state) {
      const reviewedAt = new Date(Math.min(at.getTime() + 2 * DAY, NOW));
      await insertGrade(client, { submissionId: id, milestone, state, scores, instructorId, at: reviewedAt });
    }
  }
}

async function insertGithubData(client, teams) {
  for (const team of teams) {
    const commits = buildCommits(team, team.repoFullName);
    if (!commits.length) continue;

    await client.query(
      `INSERT INTO commits (team_id, repo_full_name, sha, author_login, author_name, author_email,
                            authored_at, committed_at, message, additions, deletions, files_changed,
                            is_merge, is_bot, member_user_id, branches, html_url)
       SELECT $1, $2, x.*
         FROM jsonb_to_recordset($3::jsonb) AS x(
           sha text, author_login text, author_name text, author_email text,
           authored_at timestamptz, committed_at timestamptz, message text,
           additions int, deletions int, files_changed int,
           is_merge boolean, is_bot boolean, member_user_id uuid, branches text[], html_url text)`,
      [team.id, team.repoFullName, JSON.stringify(commits)]
    );

    await client.query(
      `INSERT INTO github_sync_runs (team_id, triggered_by, trigger, status, repo_full_name,
                                     started_at, finished_at, commits_found, commits_new)
       VALUES ($1,$2,'manual','completed',$3, now() - interval '1 hour', now() - interval '59 minutes', $4, $4)`,
      [team.id, team.leaderId, team.repoFullName, commits.length]
    );
  }
}

/* ---------- Run ---------- */

async function run() {
  assertNotProduction(env);

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const studentHash = await bcrypt.hash(DEMO_PASSWORD, env.BCRYPT_ROUNDS);
  const instructorHash = await bcrypt.hash(env.SEED_INSTRUCTOR_PASSWORD, env.BCRYPT_ROUNDS);
  const uploaded = new Set();

  const { oldPaths, teams } = await withTransaction(async (client) => {
    const { offering, instructorId } = await loadContext(client);
    const { storagePaths } = await purgeDemoRows(client); // safe to run again and again

    // Development convenience: instructor password always matches .env.
    await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [instructorHash, instructorId]);
    await client.query(
      'UPDATE course_offerings SET registration_code = $1 WHERE id = $2 AND registration_code IS NULL',
      [DEMO_REGISTRATION_CODE, offering.id]
    );

    await insertStudents(client, studentHash);
    const createdTeams = await insertTeams(client, offering);
    const milestones = await insertMilestones(client, offering.id, instructorId);
    await insertSubmissions(client, {
      teams: createdTeams, milestones, instructorId, supabase, uploaded,
    });
    await insertGithubData(client, createdTeams);

    return { oldPaths: storagePaths, teams: createdTeams };
  });

  const stale = oldPaths.filter((p) => !uploaded.has(p));
  if (stale.length) await supabase.storage.from(env.SUPABASE_BUCKET).remove(stale);

  console.log('\nDemo data ready.\n');
  console.log(`Instructor : ${env.SEED_INSTRUCTOR_EMAIL}  (password: SEED_INSTRUCTOR_PASSWORD in .env)`);
  console.log(`Students   : password ${DEMO_PASSWORD}`);
  for (const team of teams) {
    console.log(`  ${team.name}  leader ${team.members[0][0]}@${DEMO_EMAIL_DOMAIN}`);
  }
  console.log(`  No team    : solo1@${DEMO_EMAIL_DOMAIN}, solo2@${DEMO_EMAIL_DOMAIN}`);
}

run()
  .catch((err) => {
    console.error('Demo seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
