import 'dotenv/config';
import { pool } from '../src/config/db.js';

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}/api`;
const INS_EMAIL = process.env.SEED_INSTRUCTOR_EMAIL;
const INS_PASS = process.env.SEED_INSTRUCTOR_PASSWORD;
const DAY = 24 * 3600 * 1000;
const NOID = '00000000-0000-4000-8000-000000000000';

let passed = 0;
let failed = 0;
const check = (name, cond, info = '') => {
  if (cond) { passed += 1; console.log(`  PASS  ${name}`); }
  else { failed += 1; console.log(`  FAIL  ${name}${info ? `  -> ${info}` : ''}`); }
};

async function call(method, path, { token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await res.json(); } catch { /* no json */ }
  return { status: res.status, json };
}

const got = (r) => `got ${r.status} ${r.json?.error?.code ?? ''}`;
const expectErr = (name, r, status, code) =>
  check(name, r.status === status && r.json?.success === false && r.json?.error?.code === code, got(r));
const expectOk = (name, r, status = 200) =>
  check(name, r.status === status && r.json?.success === true, got(r));
const D = (r) => r.json?.data;
const hasField = (r, part) => Object.keys(r.json?.error?.details?.fields || {}).some((k) => k.includes(part));
const iso = (ms) => new Date(ms).toISOString();
const rnd = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const tag = Math.random().toString(36).slice(2, 8);
let studentId = null;

async function main() {
  if (!INS_EMAIL || !INS_PASS) { console.error('Set SEED_INSTRUCTOR_EMAIL and SEED_INSTRUCTOR_PASSWORD in backend/.env'); process.exit(1); }
  console.log(`Testing ${BASE}\n`);
  try { await fetch(BASE + '/health'); } catch { console.error('Cannot reach the server. Start it with: npm run dev'); process.exit(1); }

  let r = await call('POST', '/auth/login', { body: { email: INS_EMAIL, password: INS_PASS } });
  const ins = D(r)?.token;
  if (!ins) { console.error('Instructor login failed.'); process.exit(1); }
  r = await call('GET', '/course', { token: ins });
  const regCode = D(r)?.registrationCode || undefined;
  const sReg = {
    fullName: `Smoke Ms ${tag}`, studentId: '9' + rnd(10), email: `smoke+ms${tag}@example.com`,
    githubUsername: `smoke-ms-${tag}`, password: 'Passw0rd123', ...(regCode ? { registrationCode: regCode } : {}),
  };
  r = await call('POST', '/auth/register', { body: sReg });
  if (r.status !== 201) { console.error('Student registration failed', JSON.stringify(r.json)); process.exit(1); }
  const S = { id: D(r).user.id, token: D(r).token };
  studentId = S.id;

  console.log('Guards');
  r = await call('GET', '/milestones');
  expectErr('list without token', r, 401, 'UNAUTHENTICATED');
  const forbidden = [
    ['POST', '/milestones', {}], ['PATCH', `/milestones/${NOID}`, {}], ['DELETE', `/milestones/${NOID}`],
    ['PUT', `/milestones/${NOID}/documents`, { documents: [] }], ['PUT', `/milestones/${NOID}/rubric`, { criteria: [] }],
    ['POST', `/milestones/${NOID}/publish`], ['POST', `/milestones/${NOID}/unpublish`],
  ];
  for (const [m, p, b] of forbidden) {
    r = await call(m, p, { token: S.token, body: b });
    expectErr(`student ${m} ${p.replace(NOID, ':id')}`, r, 403, 'FORBIDDEN');
  }

  r = await call('GET', '/milestones', { token: ins });
  const existing = D(r) || [];
  const maxWeek = Math.max(0, ...existing.map((m) => m.weekNumber));
  if (maxWeek > 11) { console.error(`Weeks up to ${maxWeek} are used. Delete old milestones so 3 higher weeks are free.`); process.exit(1); }
  const base = Math.max(Date.now(), ...existing.filter((m) => m.status === 'published').map((m) => Date.parse(m.deadline)));
  const [wA, wB, wC] = [maxWeek + 1, maxWeek + 2, maxWeek + 3];
  const [dA, dB, dC] = [iso(base + 30 * DAY), iso(base + 60 * DAY), iso(base + 90 * DAY)];
  const mk = (extra = {}) => ({ weekNumber: wA, title: `Smoke ${tag} A`, deadline: dA, maxMarks: 20, ...extra });

  console.log('\nCreate validation');
  const bad = [
    ['week 0', { weekNumber: 0 }], ['week 15', { weekNumber: 15 }], ['short title', { title: 'ab' }],
    ['maxMarks 0', { maxMarks: 0 }], ['maxMarks 3 decimals', { maxMarks: 10.123 }],
    ['deadline not ISO', { deadline: 'tomorrow' }], ['description too long', { description: 'x'.repeat(5001) }],
    ['unknown field', { status: 'published' }],
  ];
  for (const [name, extra] of bad) {
    r = await call('POST', '/milestones', { token: ins, body: mk(extra) });
    expectErr(name, r, 422, 'VALIDATION_ERROR');
  }
  const { deadline: _d, ...noDeadline } = mk();
  r = await call('POST', '/milestones', { token: ins, body: noDeadline });
  expectErr('missing deadline', r, 422, 'VALIDATION_ERROR');

  console.log('\nCreate');
  r = await call('POST', '/milestones', { token: ins, body: mk({ description: 'desc', guidelines: 'guide' }) });
  expectOk('create A', r, 201);
  const A = D(r);
  if (!A?.id) { console.error('Cannot continue without milestone A.'); process.exit(1); }
  check('A is draft, maxMarks number, defaults', A.status === 'draft' && A.maxMarks === 20 && A.requireLiveUrl === false && A.publishedAt === null);
  check('A hasSubmissions false, empty documents/rubric', A.hasSubmissions === false && A.documents.length === 0 && A.rubric.length === 0);
  r = await call('POST', '/milestones', { token: ins, body: mk() });
  expectErr('duplicate week', r, 409, 'MILESTONE_WEEK_TAKEN');
  r = await call('POST', '/milestones', { token: ins, body: { weekNumber: wB, title: `Smoke ${tag} B`, deadline: dB, maxMarks: 20 } });
  const B = D(r);
  expectOk('create B', r, 201);
  r = await call('POST', '/milestones', { token: ins, body: { weekNumber: wC, title: `Smoke ${tag} C`, deadline: dC, maxMarks: 10, requireLiveUrl: true } });
  const C = D(r);
  expectOk('create C', r, 201);
  check('C requireLiveUrl true', C?.requireLiveUrl === true);

  console.log('\nRead');
  r = await call('GET', '/milestones', { token: ins });
  const mine = D(r)?.find((m) => m.id === A.id);
  check('instructor list has draft A without documents/rubric', !!mine && !('documents' in mine) && !('rubric' in mine) && 'hasSubmissions' in mine);
  check('list ordered by week', D(r).every((m, i, a) => i === 0 || a[i - 1].weekNumber < m.weekNumber));
  r = await call('GET', '/milestones', { token: S.token });
  check('student list hides drafts', !D(r)?.some((m) => m.id === A.id));
  r = await call('GET', `/milestones/${A.id}`, { token: S.token });
  expectErr('student GET draft', r, 404, 'NOT_FOUND');
  r = await call('GET', `/milestones/${A.id}`, { token: ins });
  expectOk('instructor GET draft', r);
  r = await call('GET', '/milestones/not-a-uuid', { token: ins });
  expectErr('malformed id', r, 404, 'NOT_FOUND');
  r = await call('GET', `/milestones/${NOID}`, { token: ins });
  expectErr('unknown id', r, 404, 'NOT_FOUND');

  console.log('\nUpdate (no submissions)');
  r = await call('PATCH', `/milestones/${A.id}`, { token: ins, body: { title: `Smoke ${tag} A2`, maxMarks: 25, requireLiveUrl: true } });
  expectOk('edit title, maxMarks, requireLiveUrl', r);
  check('values changed', D(r)?.title === `Smoke ${tag} A2` && D(r)?.maxMarks === 25 && D(r)?.requireLiveUrl === true);
  r = await call('PATCH', `/milestones/${A.id}`, { token: ins, body: { title: `Smoke ${tag} A`, maxMarks: 20, requireLiveUrl: false } });
  expectOk('restore A', r);
  r = await call('PATCH', `/milestones/${A.id}`, { token: ins, body: { weekNumber: wB } });
  expectErr('week already used', r, 409, 'MILESTONE_WEEK_TAKEN');
  r = await call('PATCH', `/milestones/${A.id}`, { token: ins, body: { title: 'x' } });
  expectErr('short title', r, 422, 'VALIDATION_ERROR');
  r = await call('PATCH', `/milestones/${A.id}`, { token: ins, body: { status: 'published' } });
  expectErr('status not editable', r, 422, 'VALIDATION_ERROR');

  console.log('\nDocument requirements');
  const doc = (o = {}) => ({ key: 'proposal', label: 'Project proposal', filenamePattern: '{TEAM}_Proposal.pdf', ...o });
  const badDocs = [
    ['wrong extension', doc({ filenamePattern: '{TEAM}_x.txt' })],
    ['other placeholder', doc({ filenamePattern: '{OTHER}_x.pdf' })],
    ['space in pattern', doc({ filenamePattern: 'bad name.pdf' })],
    ['unclosed placeholder', doc({ filenamePattern: '{TEAM_x.pdf' })],
    ['uppercase key', doc({ key: 'Proposal' })],
    ['short label', doc({ label: 'x' })],
  ];
  for (const [name, d] of badDocs) {
    r = await call('PUT', `/milestones/${A.id}/documents`, { token: ins, body: { documents: [d] } });
    expectErr(name, r, 422, 'VALIDATION_ERROR');
  }
  r = await call('PUT', `/milestones/${A.id}/documents`, { token: ins, body: { documents: [doc(), doc()] } });
  expectErr('duplicate keys', r, 422, 'VALIDATION_ERROR');
  r = await call('PUT', `/milestones/${A.id}/documents`, { token: ins, body: { documents: [doc({ extra: 1 })] } });
  expectErr('unknown field in item', r, 422, 'VALIDATION_ERROR');
  r = await call('PUT', `/milestones/${A.id}/documents`, {
    token: ins, body: { documents: [doc(), doc({ key: 'report', label: 'Report', filenamePattern: '{TEAM}-report.docx', isRequired: false })] },
  });
  expectOk('replace documents', r);
  check('2 documents in order, isRequired default true',
    D(r)?.documents.length === 2 && D(r).documents[0].key === 'proposal' && D(r).documents[0].isRequired === true
    && D(r).documents[1].isRequired === false && D(r).documents[1].sortOrder === 1);
  r = await call('PUT', `/milestones/${A.id}/documents`, { token: ins, body: { documents: [doc({ key: 'only_one' })] } });
  check('replacement drops old documents', D(r)?.documents.length === 1 && D(r).documents[0].key === 'only_one');
  r = await call('PUT', `/milestones/${NOID}/documents`, { token: ins, body: { documents: [] } });
  expectErr('documents of unknown milestone', r, 404, 'NOT_FOUND');

  console.log('\nRubric');
  const crit = (title, maxPoints) => ({ title, maxPoints });
  for (const [name, c] of [['zero points', crit('Clarity', 0)], ['3 decimals', crit('Clarity', 1.005)], ['short title', crit('x', 5)]]) {
    r = await call('PUT', `/milestones/${A.id}/rubric`, { token: ins, body: { criteria: [c] } });
    expectErr(name, r, 422, 'VALIDATION_ERROR');
  }
  r = await call('PUT', `/milestones/${A.id}/rubric`, { token: ins, body: { criteria: [crit('Problem', 10), { ...crit('Design', 5.5), description: 'd' }] } });
  expectOk('replace rubric', r);
  check('rubricTotal 15.5, numbers, order', D(r)?.rubricTotal === 15.5 && D(r).rubric.length === 2 && D(r).rubric[0].maxPoints === 10 && D(r).rubric[1].sortOrder === 1);

  console.log('\nPublish rules');
  r = await call('POST', `/milestones/${B.id}/publish`, { token: ins });
  expectErr('no rubric criteria', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', `/milestones/${A.id}/publish`, { token: ins });
  expectErr('rubric total 15.5 vs 20', r, 422, 'RUBRIC_TOTAL_MISMATCH');
  check('details rubricTotal/maxMarks', r.json?.error?.details?.rubricTotal === 15.5 && r.json?.error?.details?.maxMarks === 20);
  r = await call('PUT', `/milestones/${A.id}/rubric`, { token: ins, body: { criteria: [crit('Problem', 12), crit('Design', 8)] } });
  expectOk('fix rubric to 20', r);
  r = await call('POST', `/milestones/${A.id}/publish`, { token: ins });
  expectOk('publish A', r);
  check('A published with publishedAt', D(r)?.status === 'published' && !!D(r)?.publishedAt);

  await call('PUT', `/milestones/${B.id}/rubric`, { token: ins, body: { criteria: [crit('Everything', 20)] } });
  r = await call('PATCH', `/milestones/${B.id}`, { token: ins, body: { deadline: iso(Date.now() - DAY) } });
  expectOk('draft B deadline set in the past', r);
  r = await call('POST', `/milestones/${B.id}/publish`, { token: ins });
  expectErr('deadline in the past', r, 422, 'VALIDATION_ERROR');
  check('fields.deadline reported', hasField(r, 'deadline'));
  r = await call('PATCH', `/milestones/${B.id}`, { token: ins, body: { deadline: iso(Date.parse(dA) - DAY) } });
  expectOk('B deadline before A (draft)', r);
  r = await call('POST', `/milestones/${B.id}/publish`, { token: ins });
  expectErr('B (week higher) earlier than A', r, 422, 'VALIDATION_ERROR');
  check('order message on deadline', hasField(r, 'deadline'));
  await call('PATCH', `/milestones/${B.id}`, { token: ins, body: { deadline: dB } });
  r = await call('POST', `/milestones/${B.id}/publish`, { token: ins });
  expectOk('publish B in order', r);
  await call('PUT', `/milestones/${C.id}/rubric`, { token: ins, body: { criteria: [crit('All', 10)] } });
  r = await call('POST', `/milestones/${C.id}/publish`, { token: ins });
  expectOk('publish C in order', r);
  r = await call('POST', `/milestones/${A.id}/publish`, { token: ins });
  expectOk('publish A again is harmless', r);

  console.log('\nEdit deadline of published');
  r = await call('PATCH', `/milestones/${B.id}`, { token: ins, body: { deadline: iso(Date.parse(dA) - DAY) } });
  expectErr('B before A rejected', r, 422, 'VALIDATION_ERROR');
  r = await call('PATCH', `/milestones/${B.id}`, { token: ins, body: { deadline: iso(Date.parse(dC) + DAY) } });
  expectErr('B after C rejected', r, 422, 'VALIDATION_ERROR');
  r = await call('PATCH', `/milestones/${B.id}`, { token: ins, body: { deadline: iso(Date.parse(dB) + DAY) } });
  expectOk('B moved within neighbours', r);

  console.log('\nStudent view of published');
  r = await call('GET', '/milestones', { token: S.token });
  const sl = D(r) || [];
  check('only published items', sl.length > 0 && sl.every((m) => m.status === 'published'));
  check('A, B, C visible, mySubmission null, no hasSubmissions',
    [A, B, C].every((x) => { const m = sl.find((i) => i.id === x.id); return m && m.mySubmission === null && !('hasSubmissions' in m); }));
  r = await call('GET', `/milestones/${A.id}`, { token: S.token });
  expectOk('student GET published', r);
  check('has documents and rubric, no hasSubmissions', D(r)?.documents.length === 1 && D(r)?.rubric.length === 2 && !('hasSubmissions' in D(r)));

  console.log('\nUnpublish');
  r = await call('POST', `/milestones/${C.id}/unpublish`, { token: ins });
  expectOk('unpublish C', r);
  check('C draft, publishedAt null', D(r)?.status === 'draft' && D(r)?.publishedAt === null);
  r = await call('GET', `/milestones/${C.id}`, { token: S.token });
  expectErr('student cannot see unpublished C', r, 404, 'NOT_FOUND');
  r = await call('POST', `/milestones/${C.id}/publish`, { token: ins });
  expectOk('republish C', r);

  console.log('\nLock after first submission (rows inserted by SQL)');
  const off = (await pool.query('SELECT id FROM course_offerings WHERE is_active = true LIMIT 1')).rows[0].id;
  const teamId = (await pool.query(
    `INSERT INTO teams (course_offering_id, name, section, team_number, project_title, repository_url, repo_owner, repo_name, created_by)
     VALUES ($1, $2, 'ZZ', 99, 'Smoke', $3, $4, 'x', $5) RETURNING id`,
    [off, `SMOKE-ZZ-T99-${tag}`, `https://github.com/smoke-${tag}/x`, `smoke-${tag}`, S.id]
  )).rows[0].id;
  await pool.query(
    `INSERT INTO team_members (team_id, user_id, course_offering_id, project_role, is_leader) VALUES ($1, $2, $3, 'Team Leader', true)`,
    [teamId, S.id, off]
  );
  const subId = (await pool.query(
    `INSERT INTO submissions (team_id, milestone_id, submitted_by, submitted_at) VALUES ($1, $2, $3, now()) RETURNING id`,
    [teamId, B.id, S.id]
  )).rows[0].id;
  r = await call('GET', `/milestones/${B.id}`, { token: ins });
  check('hasSubmissions true', D(r)?.hasSubmissions === true);
  for (const [name, body] of [['weekNumber', { weekNumber: 14 }], ['maxMarks', { maxMarks: 30 }], ['requireLiveUrl', { requireLiveUrl: true }]]) {
    r = await call('PATCH', `/milestones/${B.id}`, { token: ins, body });
    expectErr(`PATCH ${name} locked`, r, 409, 'MILESTONE_LOCKED');
  }
  r = await call('PATCH', `/milestones/${B.id}`, { token: ins, body: { title: `Smoke ${tag} B2`, description: 'new', guidelines: 'new', deadline: iso(Date.parse(dB) + 2 * DAY) } });
  expectOk('title/description/guidelines/deadline still editable', r);
  r = await call('PUT', `/milestones/${B.id}/documents`, { token: ins, body: { documents: [] } });
  expectErr('documents locked', r, 409, 'MILESTONE_LOCKED');
  r = await call('PUT', `/milestones/${B.id}/rubric`, { token: ins, body: { criteria: [crit('Everything', 20)] } });
  expectErr('rubric locked', r, 409, 'MILESTONE_LOCKED');
  r = await call('POST', `/milestones/${B.id}/unpublish`, { token: ins });
  expectErr('unpublish locked', r, 409, 'MILESTONE_LOCKED');
  r = await call('DELETE', `/milestones/${B.id}`, { token: ins });
  expectErr('delete locked', r, 409, 'MILESTONE_LOCKED');

  console.log('\nmySubmission and student status');
  const mySub = async () => D(await call('GET', '/milestones', { token: S.token }))?.find((m) => m.id === B.id)?.mySubmission;
  let ms = await mySub();
  check('checked -> submitted', ms?.id === subId && ms.status === 'submitted' && ms.isLate === false, JSON.stringify(ms));
  await pool.query(`UPDATE submissions SET status = 'ai_reviewed' WHERE id = $1`, [subId]);
  check('ai_reviewed -> submitted', (await mySub())?.status === 'submitted');
  await pool.query(`UPDATE submissions SET status = 'graded' WHERE id = $1`, [subId]);
  check('graded -> submitted', (await mySub())?.status === 'submitted');
  await pool.query(`UPDATE submissions SET status = 'published' WHERE id = $1`, [subId]);
  check('published -> published', (await mySub())?.status === 'published');

  console.log('\nDelete');
  await pool.query('DELETE FROM submissions WHERE id = $1', [subId]);
  for (const [name, m] of [['B (published, no submissions)', B], ['A', A], ['C', C]]) {
    r = await call('DELETE', `/milestones/${m.id}`, { token: ins });
    expectOk(`delete ${name}`, r);
    check('data is null', D(r) === null);
  }
  r = await call('GET', `/milestones/${A.id}`, { token: ins });
  expectErr('deleted milestone is gone', r, 404, 'NOT_FOUND');
  r = await call('DELETE', `/milestones/${A.id}`, { token: ins });
  expectErr('delete again', r, 404, 'NOT_FOUND');
}

let crashed = false;
main()
  .catch((err) => { crashed = true; console.error('Test run crashed:', err); })
  .finally(async () => {
    try {
      await pool.query(`DELETE FROM submissions WHERE team_id IN (SELECT id FROM teams WHERE name LIKE 'SMOKE-ZZ-%')`);
      await pool.query(`DELETE FROM teams WHERE name LIKE 'SMOKE-ZZ-%'`);
      await pool.query(`DELETE FROM milestones WHERE title LIKE 'Smoke %'`);
      if (studentId) await pool.query('DELETE FROM users WHERE id = $1', [studentId]);
    } catch (err) {
      console.error('Cleanup failed:', err.message);
    }
    await pool.end();
    console.log(`\nResult: ${passed} passed, ${failed} failed`);
    process.exit(failed || crashed ? 1 : 0);
  });