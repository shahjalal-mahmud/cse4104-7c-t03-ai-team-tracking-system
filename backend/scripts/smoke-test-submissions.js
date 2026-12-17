import 'dotenv/config';
import { pool } from '../src/config/db.js';
import { removeObjects } from '../src/services/storageService.js';

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}/api`;
const INS_EMAIL = process.env.SEED_INSTRUCTOR_EMAIL;
const INS_PASS = process.env.SEED_INSTRUCTOR_PASSWORD;
// Any real PUBLIC GitHub repository (the validation check calls the GitHub API). Override with SMOKE_REPO=owner/name.
const [REPO_OWNER, REPO_NAME] = (process.env.SMOKE_REPO || 'octocat/Hello-World').split('/');
const DAY = 24 * 3600 * 1000;
const NOID = '00000000-0000-4000-8000-000000000000';

let passed = 0;
let failed = 0;
const check = (name, cond, info = '') => {
  if (cond) { passed += 1; console.log(`  PASS  ${name}`); }
  else { failed += 1; console.log(`  FAIL  ${name}${info ? `  -> ${info}` : ''}`); }
};

async function call(method, path, { token, body, form } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(BASE + path, {
      method,
      headers,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    let json = null;
    try { json = await res.json(); } catch { /* no json */ }
    return { status: res.status, json };
  } catch (err) {
    return { status: 0, json: null, error: err.message };
  }
}

const got = (r) => `got ${r.status} ${r.json?.error?.code ?? r.error ?? ''}`;
const expectErr = (name, r, status, code) =>
  check(name, r.status === status && r.json?.success === false && r.json?.error?.code === code, got(r));
const expectOk = (name, r, status = 200) =>
  check(name, r.status === status && r.json?.success === true, got(r));
const D = (r) => r.json?.data;
const iso = (ms) => new Date(ms).toISOString();
const rnd = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const tag = Math.random().toString(36).slice(2, 8);
const checkOf = (r, type) => r.json?.error?.details?.checks?.find((c) => c.checkType === type);

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n');
const TEXT = Buffer.from('this is plain text, not a pdf or docx');

// files: { requirementKey: { name, data } }, fields: { liveUrl, notes }
function form({ files = {}, fields = {} }) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, v);
  for (const [key, { name, data }] of Object.entries(files)) {
    f.append(key, new Blob([data], { type: 'application/octet-stream' }), name);
  }
  return f;
}

// cleanup state
let orig = null;
let offeringId = null;
let teamId = null;
const userIds = [];

async function main() {
  if (!INS_EMAIL || !INS_PASS) { throw new Error('Set SEED_INSTRUCTOR_EMAIL and SEED_INSTRUCTOR_PASSWORD in backend/.env'); }
  console.log(`Testing ${BASE} (repo ${REPO_OWNER}/${REPO_NAME})\n`);
  try { await fetch(BASE + '/health'); } catch { throw new Error('Cannot reach the server. Start it with: npm run dev'); }

  let r = await call('POST', '/auth/login', { body: { email: INS_EMAIL, password: INS_PASS } });
  const ins = D(r)?.token;
  if (!ins) throw new Error('Instructor login failed.');
  r = await call('GET', '/course', { token: ins });
  const regCode = D(r)?.registrationCode || undefined;

  async function reg(label) {
    const body = {
      fullName: `Smoke Sub ${label} ${tag}`, studentId: '9' + rnd(10), email: `smoke+sub${label}${tag}@example.com`,
      githubUsername: `smoke-sub${label}-${tag}`, password: 'Passw0rd123', ...(regCode ? { registrationCode: regCode } : {}),
    };
    const x = await call('POST', '/auth/register', { body });
    if (x.status !== 201) throw new Error(`Student registration failed ${JSON.stringify(x.json)}`);
    userIds.push(D(x).user.id);
    return { id: D(x).user.id, token: D(x).token };
  }
  const S1 = await reg('a'); // team leader
  const S2 = await reg('b'); // plain member
  const S3 = await reg('c'); // outsider

  // Temporarily adapt the active course (restored at the end)
  const c = (await pool.query('SELECT id, team_name_pattern, min_team_size FROM course_offerings WHERE is_active = true LIMIT 1')).rows[0];
  orig = c;
  offeringId = c.id;
  console.log(`Original course values (restored at the end): team_name_pattern=${c.team_name_pattern} min_team_size=${c.min_team_size}\n`);
  const teamName = `SMOKE-ZZ-T99-${tag}`;
  await pool.query('UPDATE course_offerings SET team_name_pattern = $2, min_team_size = 2 WHERE id = $1', [offeringId, '^SMOKE-ZZ-T99-[a-z0-9]+$']);

  // Team with only the leader (below the minimum size of 2)
  teamId = (await pool.query(
    `INSERT INTO teams (course_offering_id, name, section, team_number, project_title, repository_url, repo_owner, repo_name, created_by)
     VALUES ($1, $2, 'ZZ', 99, 'Smoke', $3, $4, $5, $6) RETURNING id`,
    [offeringId, teamName, `https://github.com/${REPO_OWNER}/${REPO_NAME}`, REPO_OWNER, REPO_NAME, S1.id]
  )).rows[0].id;
  await pool.query(
    `INSERT INTO team_members (team_id, user_id, course_offering_id, project_role, is_leader) VALUES ($1, $2, $3, 'Team Leader', true)`,
    [teamId, S1.id, offeringId]
  );

  // Milestones
  r = await call('GET', '/milestones', { token: ins });
  const existing = D(r) || [];
  const maxWeek = Math.max(0, ...existing.map((m) => m.weekNumber));
  if (maxWeek > 9) throw new Error(`Weeks up to ${maxWeek} are used. Delete old milestones so 5 higher weeks are free.`);
  const base = Math.max(Date.now(), ...existing.filter((m) => m.status === 'published').map((m) => Date.parse(m.deadline)));
  const proposalDoc = { key: 'proposal', label: 'Project proposal', filenamePattern: '{TEAM}_Proposal.pdf' };
  const reportDoc = { key: 'report', label: 'Report', filenamePattern: '{TEAM}_Report.docx', isRequired: false };

  async function mkMilestone(i, label, { live = false, docs = [proposalDoc], publish = true } = {}) {
    const x = await call('POST', '/milestones', {
      token: ins,
      body: { weekNumber: maxWeek + i, title: `Smoke sub ${tag} ${label}`, deadline: iso(base + 30 * i * DAY), maxMarks: 20, requireLiveUrl: live },
    });
    if (x.status !== 201) throw new Error(`Create milestone ${label} failed ${JSON.stringify(x.json)}`);
    const id = D(x).id;
    if (publish) {
      await call('PUT', `/milestones/${id}/documents`, { token: ins, body: { documents: docs } });
      await call('PUT', `/milestones/${id}/rubric`, { token: ins, body: { criteria: [{ title: 'Everything', maxPoints: 20 }] } });
      const p = await call('POST', `/milestones/${id}/publish`, { token: ins });
      if (p.status !== 200) throw new Error(`Publish milestone ${label} failed ${JSON.stringify(p.json)}`);
    }
    return id;
  }
  const mA = await mkMilestone(1, 'A');
  const mB = await mkMilestone(2, 'B', { live: true, docs: [proposalDoc, reportDoc] });
  const mC = await mkMilestone(3, 'C');
  const mD = await mkMilestone(4, 'D', { publish: false }); // stays draft
  const mE = await mkMilestone(5, 'E');

  const url = (m) => `/teams/${teamId}/milestones/${m}/submissions`;
  const okFiles = { proposal: { name: `${teamName}_Proposal.pdf`, data: PDF } };
  const subCount = async (m) =>
    (await pool.query('SELECT count(*)::int AS n FROM submissions WHERE team_id = $1 AND milestone_id = $2', [teamId, m])).rows[0].n;

  console.log('Access guards');
  r = await call('POST', url(mA), { form: form({ files: okFiles }) });
  expectErr('no token', r, 401, 'UNAUTHENTICATED');
  r = await call('POST', url(mA), { token: ins, form: form({ files: okFiles }) });
  expectErr('instructor cannot submit', r, 403, 'FORBIDDEN');
  r = await call('POST', url(mA), { token: S3.token, form: form({ files: okFiles }) });
  expectErr('outsider -> NOT_TEAM_MEMBER', r, 403, 'NOT_TEAM_MEMBER');
  r = await call('POST', `/teams/${NOID}/milestones/${mA}/submissions`, { token: S1.token, form: form({ files: okFiles }) });
  expectErr('unknown team', r, 404, 'NOT_FOUND');

  console.log('\nGuards (leader)');
  r = await call('POST', url(mA), { token: S1.token, form: form({ files: okFiles }) });
  expectErr('team below minimum size', r, 409, 'TEAM_TOO_SMALL');
  await pool.query(
    `INSERT INTO team_members (team_id, user_id, course_offering_id, project_role, is_leader) VALUES ($1, $2, $3, 'Developer', false)`,
    [teamId, S2.id, offeringId]
  );
  r = await call('POST', url(mA), { token: S2.token, form: form({ files: okFiles }) });
  expectErr('member (not leader) -> NOT_TEAM_LEADER', r, 403, 'NOT_TEAM_LEADER');
  r = await call('POST', url(mD), { token: S1.token, form: form({ files: okFiles }) });
  expectErr('draft milestone', r, 409, 'MILESTONE_NOT_PUBLISHED');
  r = await call('POST', url(NOID), { token: S1.token, form: form({ files: okFiles }) });
  expectErr('unknown milestone', r, 404, 'NOT_FOUND');

  console.log('\nValidation failures (nothing stored)');
  r = await call('POST', url(mA), { token: S1.token, form: form({ fields: { notes: 'no file' } }) });
  expectErr('missing document', r, 422, 'VALIDATION_ERROR');
  check('report has all 7 checks', r.json?.error?.details?.checks?.length === 7);
  check('required_fields failed', checkOf(r, 'required_fields')?.status === 'failed');
  check('file_names skipped (no files)', checkOf(r, 'file_names')?.status === 'skipped');

  r = await call('POST', url(mA), { token: S1.token, form: form({ files: { proposal: { name: 'proposal.pdf', data: PDF } } }) });
  expectErr('wrong file name', r, 422, 'FILENAME_MISMATCH');
  check('details has expected/received',
    checkOf(r, 'file_names')?.details?.expected === `${teamName}_Proposal.pdf` && checkOf(r, 'file_names')?.details?.received === 'proposal.pdf');
  check('later checks still reported', r.json?.error?.details?.checks?.length === 7);

  r = await call('POST', url(mA), { token: S1.token, form: form({ files: { proposal: { name: `${teamName}_Proposal.pdf`, data: TEXT } } }) });
  expectErr('text bytes named .pdf', r, 422, 'INVALID_FILE_TYPE');

  r = await call('POST', url(mA), {
    token: S1.token,
    form: form({ files: { proposal: { name: `${teamName}_Proposal.pdf`, data: Buffer.concat([PDF, Buffer.alloc(10 * 1024 * 1024)]) } } }),
  });
  expectErr('file over 10 MB', r, 422, 'FILE_TOO_LARGE');

  await pool.query('UPDATE teams SET repo_name = $2 WHERE id = $1', [teamId, `smoke-does-not-exist-${tag}`]);
  r = await call('POST', url(mA), { token: S1.token, form: form({ files: okFiles }) });
  expectErr('repository not reachable', r, 422, 'REPOSITORY_UNREACHABLE');
  await pool.query('UPDATE teams SET repo_name = $2 WHERE id = $1', [teamId, REPO_NAME]);

  r = await call('POST', url(mB), { token: S1.token, form: form({ files: okFiles }) });
  expectErr('live URL required but missing', r, 422, 'VALIDATION_ERROR');
  check('live_url check skipped', checkOf(r, 'live_url')?.status === 'skipped');
  r = await call('POST', url(mB), { token: S1.token, form: form({ files: okFiles, fields: { liveUrl: 'ftp://example.com' } }) });
  expectErr('live URL not http/https', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', url(mB), {
    token: S1.token,
    form: form({ files: { ...okFiles, report: { name: `${teamName}_Report.docx`, data: TEXT } }, fields: { liveUrl: 'https://example.com' } }),
  });
  expectErr('fake docx', r, 422, 'INVALID_FILE_TYPE');
  check('nothing stored after all failures', (await subCount(mA)) === 0 && (await subCount(mB)) === 0);

  console.log('\nSuccessful submission');
  r = await call('POST', url(mA), { token: S1.token, form: form({ files: okFiles, fields: { notes: 'smoke notes' } }) });
  expectOk('submit A', r, 201);
  const A = D(r) || {};
  check('student status is submitted', A.status === 'submitted', A.status);
  check('not late, notes and submittedBy', A.isLate === false && A.notes === 'smoke notes' && A.submittedBy?.id === S1.id);
  check('1 file, original name kept', A.files?.length === 1 && A.files[0].originalFilename === `${teamName}_Proposal.pdf` && A.files[0].mimeType === 'application/pdf');
  check('7 validation rows, none failed', A.validation?.length === 7 && A.validation.every((v) => v.status !== 'failed'));
  check('storage path never returned', !/storage_?path/i.test(JSON.stringify(r.json)));
  check('no aiReviews key', !('aiReviews' in A));
  const row = (await pool.query('SELECT status, submitted_at FROM submissions WHERE id = $1', [A.id])).rows[0];
  check('DB status is checked, submitted_at set', row?.status === 'checked' && !!row.submitted_at);
  const fileRow = (await pool.query('SELECT storage_path, size_bytes, sha256 FROM submission_files WHERE submission_id = $1', [A.id])).rows[0];
  check('storage path format', fileRow?.storage_path.startsWith(`${teamId}/${mA}/proposal/`) && fileRow.size_bytes === PDF.length && fileRow.sha256.length === 64);

  r = await call('POST', url(mA), { token: S1.token, form: form({ files: okFiles }) });
  expectErr('second submission', r, 409, 'SUBMISSION_EXISTS');
  check('still exactly one row', (await subCount(mA)) === 1);

  r = await call('POST', url(mB), { token: S1.token, form: form({ files: okFiles, fields: { liveUrl: 'https://example.com/app' } }) });
  expectOk('submit B with live URL (optional report omitted)', r, 201);
  const B = D(r) || {};
  check('liveUrl stored', B.liveUrl === 'https://example.com/app');
  check('live_url check passed', B.validation?.find((v) => v.checkType === 'live_url')?.status === 'passed');

  await pool.query(`UPDATE milestones SET deadline = now() - interval '1 day' WHERE id = $1`, [mC]);
  r = await call('POST', url(mC), { token: S1.token, form: form({ files: okFiles }) });
  expectOk('late submission is accepted', r, 201);
  check('isLate true', D(r)?.isLate === true);

  console.log('\nParallel double submit');
  const [r1, r2] = await Promise.all([
    call('POST', url(mE), { token: S1.token, form: form({ files: okFiles }) }),
    call('POST', url(mE), { token: S1.token, form: form({ files: okFiles }) }),
  ]);
  check('one 201 and one 409 SUBMISSION_EXISTS',
    [r1.status, r2.status].sort().join() === '201,409' && [r1, r2].some((x) => x.json?.error?.code === 'SUBMISSION_EXISTS'),
    `${r1.status}/${r2.status}`);
  check('exactly one row', (await subCount(mE)) === 1);

  console.log('\nRead endpoints');
  r = await call('GET', `/teams/${teamId}/submissions`, { token: S2.token });
  expectOk('member lists team submissions', r);
  check('4 items ordered by week, milestone info, no files', D(r)?.length === 4
    && D(r).every((s, i, a) => i === 0 || a[i - 1].milestone.weekNumber < s.milestone.weekNumber)
    && D(r).every((s) => s.milestone?.title && !('files' in s) && !('validation' in s)));
  check('student status only', D(r)?.every((s) => s.status === 'submitted'));
  r = await call('GET', `/teams/${teamId}/submissions`, { token: ins });
  expectOk('instructor lists team submissions', r);
  check('instructor sees stored status checked', D(r)?.every((s) => s.status === 'checked'));
  r = await call('GET', `/teams/${teamId}/submissions`, { token: S3.token });
  expectErr('outsider cannot list', r, 403, 'NOT_TEAM_MEMBER');
  r = await call('GET', `/teams/${teamId}/submissions`);
  expectErr('list without token', r, 401, 'UNAUTHENTICATED');

  r = await call('GET', `/submissions/${A.id}`, { token: S2.token });
  expectOk('member gets submission', r);
  check('files and validation present', D(r)?.files?.length === 1 && D(r)?.validation?.length === 7);
  r = await call('GET', `/submissions/${A.id}`, { token: ins });
  expectOk('instructor gets submission', r);
  r = await call('GET', `/submissions/${A.id}`, { token: S3.token });
  expectErr('outsider cannot get', r, 403, 'NOT_TEAM_MEMBER');
  r = await call('GET', `/submissions/${NOID}`, { token: S2.token });
  expectErr('unknown submission', r, 404, 'NOT_FOUND');
  r = await call('GET', '/submissions/not-a-uuid', { token: S2.token });
  expectErr('malformed id', r, 404, 'NOT_FOUND');

  console.log('\nDownload');
  const fileId = A.files?.[0]?.id;
  r = await call('GET', `/submissions/${A.id}/files/${fileId}/download`, { token: S2.token });
  expectOk('member gets signed URL', r);
  check('url + expiresInSeconds 60', typeof D(r)?.url === 'string' && D(r).url.startsWith('http') && D(r).expiresInSeconds === 60);
  check('no storage path in response', !/storage_?path/i.test(JSON.stringify(r.json)));
  if (D(r)?.url) {
    const f = await fetch(D(r).url);
    const buf = Buffer.from(await f.arrayBuffer());
    check('signed URL serves the PDF', f.status === 200 && buf.subarray(0, 5).toString() === '%PDF-', `status ${f.status}`);
  }
  r = await call('GET', `/submissions/${A.id}/files/${fileId}/download`, { token: ins });
  expectOk('instructor gets signed URL', r);
  r = await call('GET', `/submissions/${A.id}/files/${fileId}/download`, { token: S3.token });
  expectErr('outsider cannot download', r, 403, 'NOT_TEAM_MEMBER');
  r = await call('GET', `/submissions/${A.id}/files/${NOID}/download`, { token: S2.token });
  expectErr('unknown file', r, 404, 'NOT_FOUND');
  r = await call('GET', `/submissions/${B.id}/files/${fileId}/download`, { token: S2.token });
  expectErr('file of another submission', r, 404, 'NOT_FOUND');
}

let crashed = false;
main()
  .catch((err) => { crashed = true; console.error('Test run crashed:', err.message); })
  .finally(async () => {
    // 1. restore the course first
    if (orig) {
      try {
        await pool.query('UPDATE course_offerings SET team_name_pattern = $2, min_team_size = $3 WHERE id = $1',
          [orig.id, orig.team_name_pattern, orig.min_team_size]);
      } catch (err) { console.error('COURSE RESTORE FAILED, set manually:', orig, err.message); }
    }
    // 2. wait for background syncs, then clean up
    try {
      if (teamId) {
        for (let i = 0; i < 30; i += 1) {
          const n = (await pool.query('SELECT count(*)::int AS n FROM github_sync_runs WHERE team_id = $1 AND finished_at IS NULL', [teamId])).rows[0].n;
          if (!n) break;
          await new Promise((res) => setTimeout(res, 2000));
        }
        const paths = (await pool.query(
          'SELECT f.storage_path FROM submission_files f JOIN submissions s ON s.id = f.submission_id WHERE s.team_id = $1', [teamId]
        )).rows.map((x) => x.storage_path);
        await removeObjects(paths);
        await pool.query('DELETE FROM commits WHERE team_id = $1', [teamId]);
        await pool.query('DELETE FROM github_sync_runs WHERE team_id = $1', [teamId]);
        await pool.query('DELETE FROM submissions WHERE team_id = $1', [teamId]);
        await pool.query('DELETE FROM teams WHERE id = $1', [teamId]);
      }
      await pool.query(`DELETE FROM milestones WHERE title LIKE 'Smoke sub %'`);
      if (userIds.length) await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [userIds]);
    } catch (err) {
      console.error('Cleanup failed:', err.message);
    }
    await pool.end();
    console.log(`\nResult: ${passed} passed, ${failed} failed`);
    process.exit(failed || crashed ? 1 : 0);
  });