import 'dotenv/config';
import { pool } from '../src/config/db.js';

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}/api`;
const INS_EMAIL = process.env.SEED_INSTRUCTOR_EMAIL;
const INS_PASS = process.env.SEED_INSTRUCTOR_PASSWORD;
const REPO = process.env.TEST_REPO_1 || 'https://github.com/octocat/Hello-World';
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const tag = Math.random().toString(36).slice(2, 8);
const userIds = [];
let regCode;
let origStart = null;

async function reg(label) {
  const u = {
    fullName: `Smoke ${label} ${tag}`, studentId: '9' + rnd(10), email: `smoke+${label}${tag}@example.com`,
    githubUsername: `smoke-${label}-${tag}`, password: 'Passw0rd123', ...(regCode ? { registrationCode: regCode } : {}),
  };
  const r = await call('POST', '/auth/register', { body: u });
  if (r.status !== 201) { console.error(`Could not register ${label}:`, JSON.stringify(r.json)); process.exit(1); }
  userIds.push(D(r).user.id);
  return { ...u, id: D(r).user.id, token: D(r).token };
}
async function pollRun(token, teamId) {
  for (let i = 0; i < 120; i += 1) {
    const run = D(await call('GET', `/teams/${teamId}/github/sync-runs/latest`, { token }));
    if (run && (run.status === 'completed' || run.status === 'failed')) return run;
    await sleep(1000);
  }
  return null;
}

async function main() {
  if (!INS_EMAIL || !INS_PASS) { console.error('Set SEED_INSTRUCTOR_EMAIL and SEED_INSTRUCTOR_PASSWORD in backend/.env'); process.exit(1); }
  console.log(`Testing ${BASE}\n`);
  try { await fetch(BASE + '/health'); } catch { console.error('Cannot reach the server. Start it with: npm run dev'); process.exit(1); }

  let r = await call('POST', '/auth/login', { body: { email: INS_EMAIL, password: INS_PASS } });
  const ins = D(r)?.token;
  if (!ins) { console.error('Instructor login failed.'); process.exit(1); }
  const course = D(await call('GET', '/course', { token: ins }));
  regCode = course.registrationCode || undefined;
  origStart = (await pool.query(`SELECT to_char(start_date, 'YYYY-MM-DD') AS d FROM course_offerings WHERE is_active = true`)).rows[0].d;
  await pool.query(`UPDATE course_offerings SET start_date = '2000-01-01' WHERE is_active = true`);
  console.log(`Offering start_date temporarily set to 2000-01-01 (restored at the end: ${origStart})\n`);

  const L = await reg('l');
  const M = await reg('m');
  const E = await reg('e');
  r = await call('POST', '/teams', { token: L.token, body: { section: course.allowedSections[0], projectTitle: 'Smoke Sync', repositoryUrl: REPO } });
  if (r.json?.error?.code === 'REPOSITORY_IN_USE') { console.error('Repository already used by an older test team. Run the cleanup SQL or set TEST_REPO_1.'); process.exit(1); }
  const team = D(r);
  if (!team?.id) { console.error('Team creation failed', JSON.stringify(r.json)); process.exit(1); }
  await call('POST', `/teams/${team.id}/members`, { token: L.token, body: { studentId: M.studentId, projectRole: 'Developer' } });
  const T = `/teams/${team.id}`;

  console.log('Guards and empty state');
  expectErr('sync without token', await call('POST', `${T}/github/sync`), 401, 'UNAUTHENTICATED');
  for (const [name, m, p] of [['sync', 'POST', '/github/sync'], ['latest run', 'GET', '/github/sync-runs/latest'], ['commits', 'GET', '/commits'], ['metrics', 'GET', '/metrics']]) {
    expectErr(`outsider ${name}`, await call(m, T + p, { token: E.token }), 403, 'NOT_TEAM_MEMBER');
  }
  expectErr('non-leader member cannot sync', await call('POST', `${T}/github/sync`, { token: M.token }), 403, 'NOT_TEAM_LEADER');
  expectErr('unknown team', await call('POST', `/teams/${NOID}/github/sync`, { token: ins }), 404, 'NOT_FOUND');
  r = await call('GET', `${T}/github/sync-runs/latest`, { token: L.token });
  check('latest run is null before any sync', r.status === 200 && D(r) === null);
  r = await call('GET', `${T}/commits`, { token: L.token });
  check('no commits yet', r.status === 200 && D(r).length === 0 && r.json.meta.total === 0);
  r = await call('GET', `${T}/metrics`, { token: M.token });
  let m0 = D(r);
  check('empty metrics shape', r.status === 200 && m0.team.countedCommits === 0 && m0.team.firstCommitAt === null && m0.timeline.length === 0
    && m0.members.length === 2 && m0.members.every((x) => x.commits === 0 && x.sharePercent === 0 && x.weekly.length === 0));
  check('period start = offering start 00:00 Asia/Dhaka', m0.period.start === '1999-12-31T18:00:00.000Z' && m0.period.milestoneId === null, m0.period.start);

  console.log('\nFirst sync (instructor)');
  r = await call('POST', `${T}/github/sync`, { token: ins });
  expectOk('instructor starts sync', r, 202);
  check('run is queued/manual', D(r)?.status === 'queued' && D(r)?.trigger === 'manual' && D(r)?.repoFullName === `${team.repoOwner}/${team.repoName}`);
  r = await call('POST', `${T}/github/sync`, { token: ins });
  check('second start is refused', (r.status === 409 && r.json?.error?.code === 'SYNC_IN_PROGRESS') || (r.status === 429 && r.json?.error?.code === 'SYNC_COOLDOWN'), got(r));
  const run1 = await pollRun(ins, team.id);
  check('run completed', run1?.status === 'completed' && run1.errorCode === null, JSON.stringify(run1));
  if (!run1 || run1.status !== 'completed') { console.error('Sync did not complete. Check the server log.'); return; }
  check('commits found, all new, not truncated', run1.commitsFound > 0 && run1.commitsNew === run1.commitsFound && run1.truncated === false);
  check('start/finish times set', !!run1.startedAt && !!run1.finishedAt);
  const stored = (await pool.query('SELECT count(*)::int AS n FROM commits WHERE team_id = $1', [team.id])).rows[0].n;
  check('stored commits equal commitsFound', stored === run1.commitsFound, `${stored} vs ${run1.commitsFound}`);

  console.log('\nCooldown and second sync');
  r = await call('POST', `${T}/github/sync`, { token: L.token });
  expectErr('leader inside cooldown', r, 429, 'SYNC_COOLDOWN');
  check('retryAfterSeconds 1..300', r.json?.error?.details?.retryAfterSeconds >= 1 && r.json.error.details.retryAfterSeconds <= 300);
  await pool.query(`UPDATE github_sync_runs SET finished_at = now() - interval '10 minutes' WHERE team_id = $1`, [team.id]);
  r = await call('POST', `${T}/github/sync`, { token: L.token });
  expectOk('leader syncs after cooldown', r, 202);
  const run2 = await pollRun(L.token, team.id);
  check('second run completed, no new commits', run2?.status === 'completed' && run2.id !== run1.id && run2.commitsNew === 0 && run2.commitsFound === run1.commitsFound, JSON.stringify(run2));
  r = await call('GET', `${T}/github/sync-runs/latest`, { token: M.token });
  check('member sees latest run', D(r)?.id === run2?.id);

  console.log('\nCommits and metrics');
  r = await call('GET', `${T}/metrics`, { token: L.token });
  const m = D(r);
  expectOk('metrics', r);
  const exTotal = m.excluded.mergeCommits + m.excluded.botCommits;
  check('counted + excluded = stored', m.team.countedCommits + exTotal === stored, `${m.team.countedCommits}+${exTotal} vs ${stored}`);
  check('members + unassigned = counted', m.members.reduce((s, x) => s + x.commits, 0) + m.team.unassignedCommits === m.team.countedCommits);
  check('timeline sums to counted', m.timeline.reduce((s, x) => s + x.commits, 0) === m.team.countedCommits);
  check('team dates and activeDays', m.team.countedCommits === 0 || (m.team.firstCommitAt <= m.team.lastCommitAt && m.team.activeDays >= 1 && m.timeline.length === m.team.activeDays));
  check('members have weekly arrays', m.members.every((x) => Array.isArray(x.weekly)));
  r = await call('GET', `${T}/commits`, { token: ins });
  expectOk('commits as instructor', r);
  check('total = stored, instructor sees authorEmail', r.json.meta.total === stored && 'authorEmail' in D(r)[0]);
  const c0 = D(r)[0];
  check('commit fields', /^[0-9a-f]{40}$/.test(c0.sha) && Array.isArray(c0.branches) && c0.branches.length >= 1 && c0.htmlUrl.startsWith('https://github.com/') && typeof c0.counted === 'boolean');
  check('newest first', D(r).every((c, i, a) => i === 0 || a[i - 1].authoredAt >= c.authoredAt));
  r = await call('GET', `${T}/commits?pageSize=1`, { token: L.token });
  check('pageSize=1, student sees no authorEmail', D(r).length === 1 && r.json.meta.pageSize === 1 && !('authorEmail' in D(r)[0]));
  r = await call('GET', `${T}/commits?counted=true`, { token: L.token });
  check('counted=true matches metrics', r.json.meta.total === m.team.countedCommits);
  r = await call('GET', `${T}/commits?counted=false`, { token: L.token });
  check('counted=false matches excluded', r.json.meta.total === exTotal);
  expectErr('bad counted value', await call('GET', `${T}/commits?counted=maybe`, { token: L.token }), 422, 'VALIDATION_ERROR');
  expectErr('bad milestoneId', await call('GET', `${T}/metrics?milestoneId=abc`, { token: L.token }), 422, 'VALIDATION_ERROR');
  expectErr('unknown milestone', await call('GET', `${T}/metrics?milestoneId=${NOID}`, { token: L.token }), 404, 'NOT_FOUND');

  console.log('\nAttribution on add / remove member');
  const any = (await pool.query('SELECT id FROM commits WHERE team_id = $1 LIMIT 1', [team.id])).rows[0];
  await pool.query('UPDATE commits SET author_login = $2, member_user_id = NULL WHERE id = $1', [any.id, E.githubUsername.toUpperCase()]);
  r = await call('GET', `${T}/commits?unassigned=true`, { token: L.token });
  check('commit is unassigned', D(r).some((c) => c.id === any.id));
  expectOk('add member E', await call('POST', `${T}/members`, { token: L.token, body: { studentId: E.studentId, projectRole: 'Tester' } }), 201);
  r = await call('GET', `${T}/commits?memberId=${E.id}`, { token: L.token });
  check('attributed to E (case-insensitive login)', D(r).some((c) => c.id === any.id && c.member?.userId === E.id));
  expectOk('remove member E', await call('DELETE', `${T}/members/${E.id}`, { token: L.token }));
  r = await call('GET', `${T}/commits?unassigned=true`, { token: L.token });
  check('unassigned again after removal', D(r).some((c) => c.id === any.id));

  console.log('\nMilestone periods');
  const existing = D(await call('GET', '/milestones', { token: ins })) || [];
  const maxWeek = Math.max(0, ...existing.map((x) => x.weekNumber));
  if (maxWeek > 12) { console.log('  SKIP  milestone period tests (weeks above 12 are used)'); }
  else {
    const base = Math.max(Date.now(), ...existing.filter((x) => x.status === 'published').map((x) => Date.parse(x.deadline)));
    const dA = new Date(base + 30 * DAY).toISOString();
    const dB = new Date(base + 60 * DAY).toISOString();
    const mk = async (week, deadline, title) => {
      const ms = D(await call('POST', '/milestones', { token: ins, body: { weekNumber: week, title, deadline, maxMarks: 10 } }));
      await call('PUT', `/milestones/${ms.id}/rubric`, { token: ins, body: { criteria: [{ title: 'All', maxPoints: 10 }] } });
      return ms;
    };
    const A = await mk(maxWeek + 1, dA, `Smoke ${tag} A`);
    const B = await mk(maxWeek + 2, dB, `Smoke ${tag} B`);
    expectErr('student: draft milestone', await call('GET', `${T}/metrics?milestoneId=${A.id}`, { token: L.token }), 404, 'NOT_FOUND');
    expectOk('instructor: draft milestone', await call('GET', `${T}/metrics?milestoneId=${A.id}`, { token: ins }));
    expectOk('publish A', await call('POST', `/milestones/${A.id}/publish`, { token: ins }));
    expectOk('publish B', await call('POST', `/milestones/${B.id}/publish`, { token: ins }));
    r = await call('GET', `${T}/metrics?milestoneId=${A.id}`, { token: L.token });
    check('A: period 2000-01-01 Dhaka .. deadline', D(r)?.period.milestoneId === A.id && D(r).period.start === '1999-12-31T18:00:00.000Z' && D(r).period.end === dA, JSON.stringify(D(r)?.period));
    check('A: same counted commits as all-time', D(r)?.team.countedCommits === m.team.countedCommits);
    r = await call('GET', `${T}/metrics?milestoneId=${B.id}`, { token: L.token });
    check('B: period starts at deadline of A', D(r)?.period.start === dA && D(r).period.end === dB, JSON.stringify(D(r)?.period));
    check('B: no commits in that period', D(r)?.team.countedCommits === 0);
    r = await call('GET', `${T}/commits?milestoneId=B`.replace('B', B.id), { token: L.token });
    check('commits limited to B period', r.json?.meta?.total === 0);
    r = await call('GET', `${T}/commits?milestoneId=${A.id}`, { token: L.token });
    check('commits in A period = stored', r.json?.meta?.total === stored);
  }

  console.log('\nFailed sync (repository missing)');
  const off = (await pool.query('SELECT id FROM course_offerings WHERE is_active = true LIMIT 1')).rows[0].id;
  const ghost = (await pool.query(
    `INSERT INTO teams (course_offering_id, name, section, team_number, project_title, repository_url, repo_owner, repo_name, created_by)
     VALUES ($1, $2, 'ZZ', 98, 'Smoke', $3, 'octocat', $4, $5) RETURNING id`,
    [off, `SMOKE-ZZ-T98-${tag}`, `https://github.com/octocat/no-such-repo-${tag}`, `no-such-repo-${tag}`, L.id]
  )).rows[0].id;
  expectOk('start sync on missing repo', await call('POST', `/teams/${ghost}/github/sync`, { token: ins }), 202);
  const bad = await pollRun(ins, ghost);
  check('run failed with GITHUB_REPO_NOT_FOUND', bad?.status === 'failed' && bad.errorCode === 'GITHUB_REPO_NOT_FOUND' && !!bad.errorMessage && bad.commitsFound === 0, JSON.stringify(bad));
  expectErr('failed run still starts a cooldown', await call('POST', `/teams/${ghost}/github/sync`, { token: ins }), 429, 'SYNC_COOLDOWN');
}

let crashed = false;
main()
  .catch((err) => { crashed = true; console.error('Test run crashed:', err); })
  .finally(async () => {
    try {
      if (origStart) await pool.query(`UPDATE course_offerings SET start_date = $1 WHERE is_active = true`, [origStart]);
      await pool.query(`DELETE FROM milestones WHERE title LIKE 'Smoke %'`);
      await pool.query(`DELETE FROM teams WHERE name LIKE 'SMOKE-ZZ-%' OR created_by = ANY($1::uuid[])`, [userIds]);
      await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [userIds]);
      console.log(`\nCleanup done. start_date restored to ${origStart}.`);
    } catch (err) {
      console.error('Cleanup failed:', err.message, `\nRestore manually: UPDATE course_offerings SET start_date = '${origStart}' WHERE is_active = true;`);
    }
    await pool.end();
    console.log(`Result: ${passed} passed, ${failed} failed`);
    process.exit(failed || crashed ? 1 : 0);
  });