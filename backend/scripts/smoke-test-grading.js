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
const expectOk = (name, r, status = 200) => check(name, r.status === status && r.json?.success === true, got(r));
const D = (r) => r.json?.data;
const hasField = (r, part) => Object.keys(r.json?.error?.details?.fields || {}).some((k) => k.includes(part));
const iso = (ms) => new Date(ms).toISOString();
const rnd = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const tag = Math.random().toString(36).slice(2, 8);

const userIds = [];
let teamIds = [];
let regCode;

async function reg(label) {
  const u = {
    fullName: `Smoke Grade ${label} ${tag}`, studentId: '9' + rnd(10), email: `smoke+gr${label}${tag}@example.com`,
    githubUsername: `smoke-gr${label}-${tag}`, password: 'Passw0rd123', ...(regCode ? { registrationCode: regCode } : {}),
  };
  const r = await call('POST', '/auth/register', { body: u });
  if (r.status !== 201) throw new Error(`Could not register ${label}: ${JSON.stringify(r.json)}`);
  userIds.push(D(r).user.id);
  return { ...u, id: D(r).user.id, token: D(r).token };
}
const subStatus = async (id) => (await pool.query('SELECT status FROM submissions WHERE id = $1', [id])).rows[0]?.status;
const gradeCount = async (id) => (await pool.query('SELECT count(*)::int AS n FROM grades WHERE submission_id = $1', [id])).rows[0].n;

// Finds one team in the dashboard of a milestone, walking through the pages.
async function dashRow(token, milestoneId, teamId) {
  for (let page = 1; page < 50; page += 1) {
    const r = await call('GET', `/milestones/${milestoneId}/dashboard?page=${page}&pageSize=100`, { token });
    if (r.status !== 200) return null;
    const hit = D(r).find((x) => x.teamId === teamId);
    if (hit) return hit;
    if (page * 100 >= r.json.meta.total) return null;
  }
  return null;
}

async function main() {
  if (!INS_EMAIL || !INS_PASS) throw new Error('Set SEED_INSTRUCTOR_EMAIL and SEED_INSTRUCTOR_PASSWORD in backend/.env');
  console.log(`Testing ${BASE}\n`);
  try { await fetch(BASE + '/health'); } catch { throw new Error('Cannot reach the server. Start it with: npm run dev'); }

  let r = await call('POST', '/auth/login', { body: { email: INS_EMAIL, password: INS_PASS } });
  const ins = D(r)?.token;
  if (!ins) throw new Error('Instructor login failed.');
  regCode = D(await call('GET', '/course', { token: ins }))?.registrationCode || undefined;

  const L = await reg('l'); // leader
  const M = await reg('m'); // member
  const O = await reg('o'); // outsider

  // Two milestones (never published; submissions are inserted by SQL), rubric 12 + 8 = 20
  const existing = D(await call('GET', '/milestones', { token: ins })) || [];
  const maxWeek = Math.max(0, ...existing.map((m) => m.weekNumber));
  if (maxWeek > 12) throw new Error(`Weeks up to ${maxWeek} are used. Delete old milestones so 2 higher weeks are free.`);
  const base = Date.now() + 30 * DAY;
  const mkMilestone = async (i, label) => {
    const x = await call('POST', '/milestones', {
      token: ins, body: { weekNumber: maxWeek + i, title: `Smoke grade ${tag} ${label}`, deadline: iso(base + i * DAY), maxMarks: 20 },
    });
    if (x.status !== 201) throw new Error(`Create milestone ${label} failed ${JSON.stringify(x.json)}`);
    const id = D(x).id;
    const p = await call('PUT', `/milestones/${id}/rubric`, {
      token: ins, body: { criteria: [{ title: 'Problem', maxPoints: 12 }, { title: 'Design', maxPoints: 8 }] },
    });
    if (p.status !== 200) throw new Error(`Rubric of ${label} failed ${JSON.stringify(p.json)}`);
    const crit = (await pool.query('SELECT id, title, max_points FROM rubric_criteria WHERE milestone_id = $1 ORDER BY sort_order', [id])).rows;
    return { id, c1: crit[0], c2: crit[1] };
  };
  const M1 = await mkMilestone(1, 'A');
  const M2 = await mkMilestone(2, 'B');

  // Team 1 (leader + member, two submissions), team 2 (no members, no submission)
  const off = (await pool.query('SELECT id FROM course_offerings WHERE is_active = true LIMIT 1')).rows[0].id;
  const mkTeam = async (num, ownerId) => {
    const id = (await pool.query(
      `INSERT INTO teams (course_offering_id, name, section, team_number, project_title, repository_url, repo_owner, repo_name, created_by)
       VALUES ($1, $2, 'ZZ', $3, 'Smoke', $4, $5, $6, $7) RETURNING id`,
      [off, `SMOKE-ZZ-T${num}-${tag}`, num, `https://github.com/smoke-gr-${tag}/r${num}`, `smoke-gr-${tag}`, `r${num}`, ownerId]
    )).rows[0].id;
    teamIds.push(id);
    return id;
  };
  const T1 = await mkTeam(97, L.id);
  const T2 = await mkTeam(96, L.id);
  await pool.query(`INSERT INTO team_members (team_id, user_id, course_offering_id, project_role, is_leader) VALUES ($1, $2, $3, 'Team Leader', true)`, [T1, L.id, off]);
  await pool.query(`INSERT INTO team_members (team_id, user_id, course_offering_id, project_role, is_leader) VALUES ($1, $2, $3, 'Developer', false)`, [T1, M.id, off]);
  const mkSub = async (milestoneId) => (await pool.query(
    `INSERT INTO submissions (team_id, milestone_id, submitted_by, submitted_at) VALUES ($1, $2, $3, now()) RETURNING id`,
    [T1, milestoneId, L.id]
  )).rows[0].id;
  const sub1 = await mkSub(M1.id); // main grading flow
  const sub2 = await mkSub(M2.id); // stays without a grade
  const G = `/submissions/${sub1}/grade`;
  const [c1, c2] = [M1.c1.id, M1.c2.id];
  const FULL = { scores: [{ criterionId: c1, score: 10.5, comment: 'Good problem analysis' }, { criterionId: c2, score: 7.25, comment: 'Solid design decisions' }] };

  console.log('Guards');
  expectErr('GET grade without token', await call('GET', G), 401, 'UNAUTHENTICATED');
  expectErr('student PUT grade', await call('PUT', G, { token: L.token, body: { scores: [] } }), 403, 'FORBIDDEN');
  for (const a of ['approve', 'publish', 'unpublish']) {
    expectErr(`student POST ${a}`, await call('POST', `${G}/${a}`, { token: L.token }), 403, 'FORBIDDEN');
  }
  expectErr('dashboard without token', await call('GET', `/milestones/${M1.id}/dashboard`), 401, 'UNAUTHENTICATED');
  expectErr('dashboard as student', await call('GET', `/milestones/${M1.id}/dashboard`, { token: L.token }), 403, 'FORBIDDEN');

  console.log('\nRead before any grade');
  r = await call('GET', G, { token: ins });
  check('instructor: data is null', r.status === 200 && D(r) === null, got(r));
  r = await call('GET', G, { token: M.token });
  check('member: data is null', r.status === 200 && D(r) === null, got(r));
  expectErr('outsider cannot read', await call('GET', G, { token: O.token }), 403, 'NOT_TEAM_MEMBER');
  expectErr('unknown submission', await call('GET', `/submissions/${NOID}/grade`, { token: ins }), 404, 'NOT_FOUND');
  expectErr('malformed submission id', await call('GET', '/submissions/not-a-uuid/grade', { token: ins }), 404, 'NOT_FOUND');
  expectErr('PUT unknown submission', await call('PUT', `/submissions/${NOID}/grade`, { token: ins, body: { scores: [] } }), 404, 'NOT_FOUND');

  console.log('\nSave validation (nothing stored)');
  const ok1 = { criterionId: c1, score: 5, comment: 'fine' };
  const bad = [
    ['missing scores', {}, null],
    ['scores not an array', { scores: 'x' }, null],
    ['unknown body field', { scores: [], status: 'approved' }, null],
    ['unknown field in item', { scores: [{ ...ok1, extra: 1 }] }, null],
    ['bad criterion uuid', { scores: [{ ...ok1, criterionId: 'abc' }] }, 'criterionId'],
    ['score as string', { scores: [{ ...ok1, score: '5' }] }, 'score'],
    ['negative score', { scores: [{ ...ok1, score: -1 }] }, 'score'],
    ['3 decimals', { scores: [{ ...ok1, score: 1.005 }] }, 'score'],
    ['comment too long', { scores: [{ ...ok1, comment: 'x'.repeat(1001) }] }, 'comment'],
    ['feedback too long', { scores: [], feedback: 'x'.repeat(5001) }, 'feedback'],
    ['duplicate criterion', { scores: [ok1, ok1] }, null],
  ];
  for (const [name, body, field] of bad) {
    r = await call('PUT', G, { token: ins, body });
    expectErr(name, r, 422, 'VALIDATION_ERROR');
    if (field) check(`  fields mention ${field}`, hasField(r, field), JSON.stringify(r.json?.error?.details));
  }
  r = await call('PUT', G, { token: ins, body: { scores: [{ ...ok1, criterionId: M2.c1.id }] } });
  expectErr('criterion of another milestone', r, 422, 'VALIDATION_ERROR');
  check('  fields.scores.0.criterionId', !!r.json?.error?.details?.fields?.['scores.0.criterionId']);
  r = await call('PUT', G, { token: ins, body: { scores: [{ ...ok1, score: 13 }] } });
  expectErr('score above criterion max (12)', r, 422, 'VALIDATION_ERROR');
  check('  fields.scores.0.score', !!r.json?.error?.details?.fields?.['scores.0.score']);
  check('no grade row created by failures', (await gradeCount(sub1)) === 0);

  console.log('\nSave draft');
  r = await call('PUT', G, {
    token: ins,
    body: { feedback: 'Overall fine', scores: [{ criterionId: c1, score: 10, comment: 'Good problem analysis' }, { criterionId: c2, score: null, comment: '' }] },
  });
  expectOk('partial draft', r);
  let g = D(r) || {};
  check('draft, total 10, maxMarks 20', g.status === 'draft' && g.totalScore === 10 && g.maxMarks === 20 && g.submissionId === sub1, JSON.stringify(g));
  check('feedback saved', g.feedback === 'Overall fine');
  check('2 scores in rubric order with title/maxPoints',
    g.scores?.length === 2 && g.scores[0].criterionId === c1 && g.scores[0].title === 'Problem' && g.scores[0].maxPoints === 12
    && g.scores[1].criterionId === c2 && g.scores[1].maxPoints === 8);
  check('second score is null, comment empty', g.scores?.[1].score === null && g.scores[1].comment === '');
  check('approvedAt/publishedAt null', g.approvedAt === null && g.publishedAt === null);
  check('submission still checked', (await subStatus(sub1)) === 'checked');
  r = await call('PUT', G, { token: ins, body: { scores: [] } });
  check('empty scores keeps feedback and total', r.status === 200 && D(r)?.feedback === 'Overall fine' && D(r)?.totalScore === 10, got(r));
  r = await call('GET', G, { token: ins });
  check('instructor reads draft', D(r)?.status === 'draft');
  r = await call('GET', G, { token: M.token });
  check('member does not see draft (null)', r.status === 200 && D(r) === null, got(r));
  check('exactly one grade row', (await gradeCount(sub1)) === 1);

  console.log('\nApprove rules');
  r = await call('POST', `${G}/approve`, { token: ins });
  expectErr('score missing -> GRADE_INCOMPLETE', r, 422, 'GRADE_INCOMPLETE');
  let cr = r.json?.error?.details?.criteria || [];
  check('only Design reported: missing score + comment', cr.length === 1 && cr[0].criterionId === c2 && cr[0].missingScore === true && cr[0].missingComment === true, JSON.stringify(cr));
  await call('PUT', G, { token: ins, body: { scores: [{ criterionId: c2, score: 8, comment: 'short' }] } });
  r = await call('POST', `${G}/approve`, { token: ins });
  expectErr('comment under 10 chars -> GRADE_INCOMPLETE', r, 422, 'GRADE_INCOMPLETE');
  cr = r.json?.error?.details?.criteria || [];
  check('missingComment only', cr.length === 1 && cr[0].missingScore === false && cr[0].missingComment === true, JSON.stringify(cr));
  check('still draft after failed approve', D(await call('GET', G, { token: ins }))?.status === 'draft');

  r = await call('POST', `/submissions/${sub2}/grade/approve`, { token: ins });
  expectErr('approve with no grade at all', r, 422, 'GRADE_INCOMPLETE');
  check('all 2 criteria reported', r.json?.error?.details?.criteria?.length === 2);
  expectErr('publish with no grade', await call('POST', `/submissions/${sub2}/grade/publish`, { token: ins }), 409, 'INVALID_GRADE_TRANSITION');
  expectErr('unpublish with no grade', await call('POST', `/submissions/${sub2}/grade/unpublish`, { token: ins }), 409, 'INVALID_GRADE_TRANSITION');
  check('those calls created no grade', (await gradeCount(sub2)) === 0);
  expectErr('publish a draft', await call('POST', `${G}/publish`, { token: ins }), 409, 'INVALID_GRADE_TRANSITION');
  expectErr('unpublish a draft', await call('POST', `${G}/unpublish`, { token: ins }), 409, 'INVALID_GRADE_TRANSITION');

  console.log('\nApprove');
  r = await call('PUT', G, { token: ins, body: FULL });
  expectOk('full scores saved', r);
  check('total 17.75 (decimals kept)', D(r)?.totalScore === 17.75, String(D(r)?.totalScore));
  r = await call('POST', `${G}/approve`, { token: ins });
  expectOk('approve', r);
  check('approved with approvedAt', D(r)?.status === 'approved' && !!D(r)?.approvedAt && D(r)?.totalScore === 17.75);
  check('submission status -> graded', (await subStatus(sub1)) === 'graded');
  r = await call('GET', G, { token: M.token });
  check('member does not see approved grade', r.status === 200 && D(r) === null);
  expectErr('approve again', await call('POST', `${G}/approve`, { token: ins }), 409, 'INVALID_GRADE_TRANSITION');
  r = await call('PUT', G, { token: ins, body: FULL });
  expectOk('save after approve', r);
  check('back to draft, approvedAt cleared', D(r)?.status === 'draft' && D(r)?.approvedAt === null);
  check('submission status back to checked', (await subStatus(sub1)) === 'checked');
  expectOk('approve again after edit', await call('POST', `${G}/approve`, { token: ins }));

  console.log('\nPublish');
  r = await call('POST', `${G}/publish`, { token: ins });
  expectOk('publish', r);
  check('published with publishedAt', D(r)?.status === 'published' && !!D(r)?.publishedAt);
  check('submission status -> published', (await subStatus(sub1)) === 'published');
  r = await call('GET', G, { token: M.token });
  check('member now sees the grade', r.status === 200 && D(r)?.status === 'published' && D(r)?.totalScore === 17.75 && D(r)?.scores?.length === 2, got(r));
  expectErr('outsider still blocked', await call('GET', G, { token: O.token }), 403, 'NOT_TEAM_MEMBER');
  r = await call('GET', `/submissions/${sub1}`, { token: M.token });
  check('student submission status is published', D(r)?.status === 'published', D(r)?.status);
  expectErr('save on published', await call('PUT', G, { token: ins, body: FULL }), 409, 'GRADE_PUBLISHED');
  expectErr('approve on published', await call('POST', `${G}/approve`, { token: ins }), 409, 'GRADE_PUBLISHED');
  expectErr('publish again', await call('POST', `${G}/publish`, { token: ins }), 409, 'INVALID_GRADE_TRANSITION');

  console.log('\nDashboard');
  r = await call('GET', `/milestones/${M1.id}/dashboard?page=1&pageSize=100`, { token: ins });
  expectOk('dashboard as instructor', r);
  check('meta has total >= 2, items array', Array.isArray(D(r)) && r.json?.meta?.total >= 2, JSON.stringify(r.json?.meta));
  let row1 = await dashRow(ins, M1.id, T1);
  let row2 = await dashRow(ins, M1.id, T2);
  check('team 1 row: submitted + published', row1?.submissionId === sub1 && row1.submissionStatus === 'published' && row1.gradeStatus === 'published' && row1.isLate === false, JSON.stringify(row1));
  check('team 1 row: name, section, leader', row1?.teamName === `SMOKE-ZZ-T97-${tag}` && row1.section === 'ZZ' && row1.leader?.userId === L.id && row1.lastSyncAt === null);
  check('team 2 row: not_submitted, no grade, no leader',
    row2?.submissionId === null && row2.submissionStatus === 'not_submitted' && row2.isLate === null && row2.gradeStatus === 'none' && row2.leader === null, JSON.stringify(row2));
  const row1b = await dashRow(ins, M2.id, T1);
  check('other milestone: checked, grade none', row1b?.submissionId === sub2 && row1b.submissionStatus === 'checked' && row1b.gradeStatus === 'none', JSON.stringify(row1b));
  r = await call('GET', `/milestones/${M1.id}/dashboard?page=1&pageSize=1`, { token: ins });
  check('pageSize=1 returns one item', D(r)?.length === 1 && r.json.meta.pageSize === 1, JSON.stringify(r.json?.meta));
  expectErr('unknown query field (Phase 2 filter)', await call('GET', `/milestones/${M1.id}/dashboard?section=ZZ`, { token: ins }), 422, 'VALIDATION_ERROR');
  expectErr('dashboard unknown milestone', await call('GET', `/milestones/${NOID}/dashboard`, { token: ins }), 404, 'NOT_FOUND');
  expectErr('dashboard malformed milestone id', await call('GET', '/milestones/not-a-uuid/dashboard', { token: ins }), 404, 'NOT_FOUND');

  console.log('\nUnpublish');
  r = await call('POST', `${G}/unpublish`, { token: ins });
  expectOk('unpublish', r);
  check('back to approved, publishedAt cleared', D(r)?.status === 'approved' && D(r)?.publishedAt === null && !!D(r)?.approvedAt);
  check('submission status -> graded', (await subStatus(sub1)) === 'graded');
  r = await call('GET', G, { token: M.token });
  check('member no longer sees the grade', r.status === 200 && D(r) === null);
  r = await call('GET', `/submissions/${sub1}`, { token: M.token });
  check('student submission status back to submitted', D(r)?.status === 'submitted', D(r)?.status);
  expectErr('unpublish again', await call('POST', `${G}/unpublish`, { token: ins }), 409, 'INVALID_GRADE_TRANSITION');
  expectOk('publish again', await call('POST', `${G}/publish`, { token: ins }));
  expectOk('unpublish again (round 2)', await call('POST', `${G}/unpublish`, { token: ins }));
  r = await call('PUT', G, { token: ins, body: FULL });
  expectOk('edit after unpublish', r);
  check('draft, submission checked', D(r)?.status === 'draft' && (await subStatus(sub1)) === 'checked');

  console.log('\nStatus recompute with an AI report');
  let aiOk = true;
  try {
    await pool.query(`INSERT INTO ai_reports (submission_id, status) VALUES ($1, 'completed')`, [sub1]);
  } catch (err) {
    aiOk = false;
    console.log(`  SKIP  ai_reports insert failed (${err.message}); status order with AI report not tested`);
  }
  if (aiOk) {
    expectOk('save with completed AI report', await call('PUT', G, { token: ins, body: FULL }));
    check('draft grade + AI report -> ai_reviewed', (await subStatus(sub1)) === 'ai_reviewed', await subStatus(sub1));
    expectOk('approve with AI report', await call('POST', `${G}/approve`, { token: ins }));
    check('approved grade beats AI report -> graded', (await subStatus(sub1)) === 'graded');
    await pool.query('UPDATE ai_reports SET dismissed_at = now() WHERE submission_id = $1', [sub1]);
    expectOk('save with dismissed AI report', await call('PUT', G, { token: ins, body: FULL }));
    check('dismissed AI report ignored -> checked', (await subStatus(sub1)) === 'checked', await subStatus(sub1));
  }

  console.log('\nDashboard after changes');
  row1 = await dashRow(ins, M1.id, T1);
  check('team 1: grade draft, submission checked', row1?.gradeStatus === 'draft' && row1.submissionStatus === 'checked', JSON.stringify(row1));
}

let crashed = false;
main()
  .catch((err) => { crashed = true; console.error('Test run crashed:', err.message); })
  .finally(async () => {
    try {
      const subs = '(SELECT id FROM submissions WHERE team_id = ANY($1::uuid[]))';
      await pool.query(`DELETE FROM grade_scores WHERE grade_id IN (SELECT id FROM grades WHERE submission_id IN ${subs})`, [teamIds]);
      await pool.query(`DELETE FROM grades WHERE submission_id IN ${subs}`, [teamIds]);
      try { await pool.query(`DELETE FROM ai_reports WHERE submission_id IN ${subs}`, [teamIds]); } catch { /* cascade or table differs */ }
      await pool.query('DELETE FROM submissions WHERE team_id = ANY($1::uuid[])', [teamIds]);
      await pool.query('DELETE FROM teams WHERE id = ANY($1::uuid[])', [teamIds]);
      await pool.query(`DELETE FROM milestones WHERE title LIKE 'Smoke grade %'`);
      if (userIds.length) await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [userIds]);
    } catch (err) {
      console.error('Cleanup failed:', err.message);
    }
    await pool.end();
    console.log(`\nResult: ${passed} passed, ${failed} failed`);
    process.exit(failed || crashed ? 1 : 0);
  });