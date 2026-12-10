import 'dotenv/config';

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}/api`;
const INS_EMAIL = process.env.SEED_INSTRUCTOR_EMAIL;
const INS_PASS = process.env.SEED_INSTRUCTOR_PASSWORD;
const REPO1 = process.env.TEST_REPO_1 || 'https://github.com/octocat/Hello-World';
const REPO2 = process.env.TEST_REPO_2 || 'https://github.com/octocat/Spoon-Knife';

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

const rnd = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const tag = Math.random().toString(36).slice(2, 8);
let regCode;

async function reg(label) {
  const u = {
    fullName: `Smoke ${label} ${tag}`,
    studentId: '9' + rnd(10),
    email: `smoke+${label}${tag}@example.com`,
    githubUsername: `smoke-${label}-${tag}`,
    password: 'Passw0rd123',
    ...(regCode ? { registrationCode: regCode } : {}),
  };
  const r = await call('POST', '/auth/register', { body: u });
  if (r.status !== 201) {
    console.error(`Could not register ${label}:`, r.status, JSON.stringify(r.json));
    process.exit(1);
  }
  return { ...u, id: r.json.data.user.id, token: r.json.data.token };
}

const addMember = (token, teamId, studentId, projectRole = 'Developer') =>
  call('POST', `/teams/${teamId}/members`, { token, body: { studentId, projectRole } });
const findM = (team, userId) => team?.members?.find((m) => m.userId === userId);

async function main() {
  if (!INS_EMAIL || !INS_PASS) {
    console.error('Set SEED_INSTRUCTOR_EMAIL and SEED_INSTRUCTOR_PASSWORD in backend/.env');
    process.exit(1);
  }
  console.log(`Testing ${BASE}\n`);
  try { await fetch(BASE + '/health'); } catch {
    console.error('Cannot reach the server. Start it first with: npm run dev');
    process.exit(1);
  }

  let r = await call('POST', '/auth/login', { body: { email: INS_EMAIL, password: INS_PASS } });
  const insToken = D(r)?.token;
  if (!insToken) { console.error('Instructor login failed.'); process.exit(1); }
  r = await call('GET', '/course', { token: insToken });
  const course = D(r);
  regCode = course.registrationCode || undefined;
  const section = course.allowedSections[0];
  const maxSize = course.maxTeamSize;

  const L = await reg('l');
  const M = await reg('m');
  const E = await reg('e');
  const L2 = await reg('l2');
  console.log(`Registered 4 test students. Section ${section}, max team size ${maxSize}\n`);

  const base = { section, projectTitle: 'Smoke Project', repositoryUrl: REPO1 };

  console.log('Guards');
  r = await call('POST', '/teams', { body: base });
  expectErr('create team without token', r, 401, 'UNAUTHENTICATED');
  r = await call('POST', '/teams', { token: insToken, body: base });
  expectErr('instructor cannot create team', r, 403, 'FORBIDDEN');
  r = await call('GET', '/teams', { token: L.token });
  expectErr('student cannot list teams', r, 403, 'FORBIDDEN');
  r = await call('GET', '/teams/me', { token: insToken });
  expectErr('instructor cannot call /teams/me', r, 403, 'FORBIDDEN');
  r = await call('GET', '/teams/me', { token: L.token });
  expectOk('/teams/me without team', r);
  check('data is null', D(r) === null);

  console.log('\nCreate team validation');
  r = await call('POST', '/teams', { token: L.token, body: { ...base, section: 'ZZ' } });
  expectErr('bad section', r, 422, 'VALIDATION_ERROR');
  check('fields.section reported', !!r.json?.error?.details?.fields?.section);
  r = await call('POST', '/teams', { token: L.token, body: { ...base, projectTitle: 'ab' } });
  expectErr('short title', r, 422, 'VALIDATION_ERROR');
  check('fields.projectTitle reported', !!r.json?.error?.details?.fields?.projectTitle);
  r = await call('POST', '/teams', { token: L.token, body: { section, projectTitle: 'Smoke Project' } });
  expectErr('missing repositoryUrl', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', '/teams', { token: L.token, body: { ...base, extra: 1 } });
  expectErr('unknown field rejected', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', '/teams', { token: L.token, body: { ...base, repositoryUrl: 'https://gitlab.com/a/b' } });
  expectErr('non-github URL', r, 422, 'INVALID_REPOSITORY_URL');
  r = await call('POST', '/teams', { token: L.token, body: { ...base, repositoryUrl: `https://github.com/octocat/no-such-repo-${tag}` } });
  expectErr('nonexistent repository', r, 422, 'REPOSITORY_UNREACHABLE');

  console.log('\nCreate team');
  r = await call('POST', '/teams', { token: L.token, body: { ...base, repositoryUrl: REPO1.toLowerCase() + '.git' } });
  if (r.json?.error?.code === 'REPOSITORY_IN_USE') {
    console.error('\nRepository already used by an older test team. Run the cleanup SQL (see instructions) or set TEST_REPO_1 / TEST_REPO_2.');
    process.exit(1);
  }
  expectOk('create team (lowercase URL with .git)', r, 201);
  const team = D(r);
  if (!team?.id) { console.error('Cannot continue without a team.'); process.exit(1); }
  check('name format', team.name.startsWith(`${course.courseCode}-${section}-T`) && /T\d{2}$/.test(team.name), team.name);
  check('teamNumber is a number', Number.isInteger(team.teamNumber));
  check('canonical repositoryUrl (no .git, GitHub casing)',
    team.repositoryUrl === `https://github.com/${team.repoOwner}/${team.repoName}` && !team.repositoryUrl.endsWith('.git'));
  check('same repo as requested (case-insensitive)', team.repositoryUrl.toLowerCase() === REPO1.toLowerCase());
  check('one member, the leader', team.memberCount === 1 && team.members.length === 1);
  check('leader has projectRole Team Leader', team.members[0].isLeader === true && team.members[0].projectRole === 'Team Leader');
  check('member email hidden from student', !('email' in team.members[0]));

  r = await call('POST', '/teams', { token: L.token, body: { ...base, repositoryUrl: REPO2 } });
  expectErr('leader creating a second team', r, 409, 'ALREADY_IN_TEAM');
  r = await call('POST', '/teams', { token: L2.token, body: { ...base, repositoryUrl: REPO1.replace(/(github\.com\/)(.*)$/, (_, h, p) => h + p.toUpperCase()) } });
  expectErr('same repo, other team (case-insensitive)', r, 409, 'REPOSITORY_IN_USE');
  r = await call('POST', '/teams', { token: L2.token, body: { ...base, repositoryUrl: REPO2 } });
  expectOk('second team with another repo', r, 201);
  const team2 = D(r);
  check('team number increments in section', team2?.teamNumber === team.teamNumber + 1, `${team.teamNumber} -> ${team2?.teamNumber}`);

  console.log('\nRead team');
  r = await call('GET', '/teams/me', { token: L.token });
  expectOk('/teams/me as leader', r);
  check('myMembership isLeader', D(r)?.id === team.id && D(r)?.myMembership?.isLeader === true);
  r = await call('GET', '/teams/me', { token: E.token });
  check('/teams/me for student without team is null', r.status === 200 && D(r) === null);
  r = await call('GET', `/teams/${team.id}`, { token: L.token });
  expectOk('GET team as member', r);
  r = await call('GET', `/teams/${team.id}`, { token: E.token });
  expectErr('GET team as outsider', r, 403, 'NOT_TEAM_MEMBER');
  r = await call('GET', `/teams/${team.id}`, { token: insToken });
  expectOk('GET team as instructor', r);
  check('instructor sees member email', D(r)?.members?.every((m) => typeof m.email === 'string'));
  r = await call('GET', '/teams/00000000-0000-4000-8000-000000000000', { token: insToken });
  expectErr('unknown team id', r, 404, 'NOT_FOUND');
  r = await call('GET', '/teams/not-a-uuid', { token: insToken });
  expectErr('malformed team id', r, 404, 'NOT_FOUND');

  console.log('\nEdit title');
  r = await call('PATCH', `/teams/${team.id}`, { token: L.token, body: { projectTitle: 'Renamed Project' } });
  expectOk('leader edits title', r);
  check('title changed', D(r)?.projectTitle === 'Renamed Project');
  r = await call('PATCH', `/teams/${team.id}`, { token: L.token, body: { repositoryUrl: REPO2 } });
  expectErr('repositoryUrl is locked', r, 409, 'REPOSITORY_LOCKED');
  r = await call('PATCH', `/teams/${team.id}`, { token: L.token, body: { name: 'X' } });
  expectErr('other field rejected', r, 422, 'VALIDATION_ERROR');
  r = await call('PATCH', `/teams/${team.id}`, { token: L.token, body: { projectTitle: 'ab' } });
  expectErr('short title rejected', r, 422, 'VALIDATION_ERROR');
  r = await call('PATCH', `/teams/${team.id}`, { token: insToken, body: { projectTitle: 'Hack Title' } });
  expectErr('instructor cannot edit', r, 403, 'FORBIDDEN');
  r = await call('PATCH', `/teams/${team.id}`, { token: E.token, body: { projectTitle: 'Hack Title' } });
  expectErr('outsider cannot edit', r, 403, 'NOT_TEAM_MEMBER');

  console.log('\nStudent lookup');
  r = await call('GET', `/teams/${team.id}/students/lookup?studentId=${M.studentId}`, { token: L.token });
  expectOk('lookup student', r);
  check('lookup fields', D(r)?.id === M.id && D(r)?.studentId === M.studentId && D(r)?.hasTeam === false && !('email' in D(r)));
  r = await call('GET', `/teams/${team.id}/students/lookup?studentId=${L2.studentId}`, { token: L.token });
  check('hasTeam true for student in a team', D(r)?.hasTeam === true);
  r = await call('GET', `/teams/${team.id}/students/lookup?studentId=8${rnd(10)}`, { token: L.token });
  expectErr('unknown student', r, 404, 'STUDENT_NOT_FOUND');
  r = await call('GET', `/teams/${team.id}/students/lookup?studentId=123`, { token: L.token });
  expectErr('bad studentId format', r, 422, 'VALIDATION_ERROR');
  r = await call('GET', `/teams/${team.id}/students/lookup?studentId=${M.studentId}`, { token: insToken });
  expectErr('instructor cannot look up', r, 403, 'FORBIDDEN');

  console.log('\nAdd member');
  r = await addMember(L.token, team.id, M.studentId, 'Backend Developer');
  expectOk('add member', r, 201);
  check('two members, new one not leader',
    D(r)?.memberCount === 2 && findM(D(r), M.id)?.isLeader === false && findM(D(r), M.id)?.projectRole === 'Backend Developer');
  r = await addMember(L.token, team.id, M.studentId);
  expectErr('add same member again', r, 409, 'ALREADY_IN_TEAM');
  r = await addMember(L.token, team.id, L2.studentId);
  expectErr('add student from another team', r, 409, 'ALREADY_IN_TEAM');
  r = await addMember(L.token, team.id, `8${rnd(10)}`);
  expectErr('add unknown student', r, 404, 'STUDENT_NOT_FOUND');
  r = await addMember(L.token, team.id, E.studentId, 'x');
  expectErr('short project role', r, 422, 'VALIDATION_ERROR');
  r = await addMember(M.token, team.id, E.studentId);
  expectErr('non-leader cannot add', r, 403, 'NOT_TEAM_LEADER');
  r = await addMember(insToken, team.id, E.studentId);
  expectErr('instructor cannot add', r, 403, 'FORBIDDEN');
  r = await call('GET', '/teams/me', { token: M.token });
  check('member /teams/me shows isLeader false', D(r)?.id === team.id && D(r)?.myMembership?.isLeader === false);
  r = await call('PATCH', `/teams/${team.id}`, { token: M.token, body: { projectTitle: 'Member Edit' } });
  expectErr('non-leader cannot edit title', r, 403, 'NOT_TEAM_LEADER');

  console.log('\nRemove member');
  r = await call('DELETE', `/teams/${team.id}/members/${L.id}`, { token: L.token });
  expectErr('leader cannot be removed', r, 409, 'CANNOT_REMOVE_LEADER');
  r = await call('DELETE', `/teams/${team.id}/members/${M.id}`, { token: M.token });
  expectErr('non-leader cannot remove', r, 403, 'NOT_TEAM_LEADER');
  r = await call('DELETE', `/teams/${team.id}/members/${E.id}`, { token: L.token });
  expectErr('remove non-member', r, 404, 'NOT_FOUND');
  r = await call('DELETE', `/teams/${team.id}/members/not-a-uuid`, { token: L.token });
  expectErr('bad userId', r, 422, 'VALIDATION_ERROR');
  r = await call('DELETE', `/teams/${team.id}/members/${M.id}`, { token: insToken });
  expectErr('instructor cannot remove', r, 403, 'FORBIDDEN');
  r = await call('DELETE', `/teams/${team.id}/members/${M.id}`, { token: L.token });
  expectOk('leader removes member', r);
  check('data is null', D(r) === null);
  r = await call('GET', '/teams/me', { token: M.token });
  check('removed member has no team', D(r) === null);
  r = await addMember(L.token, team.id, M.studentId, 'Tester');
  expectOk('re-add removed member', r, 201);

  console.log('\nTransfer leadership');
  r = await call('POST', `/teams/${team.id}/leader`, { token: L.token, body: { userId: E.id } });
  expectErr('target not a member', r, 422, 'VALIDATION_ERROR');
  check('fields.userId reported', !!r.json?.error?.details?.fields?.userId);
  r = await call('POST', `/teams/${team.id}/leader`, { token: L.token, body: { userId: 'abc' } });
  expectErr('bad userId', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', `/teams/${team.id}/leader`, { token: M.token, body: { userId: M.id } });
  expectErr('non-leader cannot transfer', r, 403, 'NOT_TEAM_LEADER');
  r = await call('POST', `/teams/${team.id}/leader`, { token: insToken, body: { userId: M.id } });
  expectErr('instructor cannot transfer', r, 403, 'FORBIDDEN');
  r = await call('POST', `/teams/${team.id}/leader`, { token: L.token, body: { userId: M.id } });
  expectOk('transfer to member', r);
  check('exactly one leader, the new one',
    D(r)?.members.filter((m) => m.isLeader).length === 1 && findM(D(r), M.id)?.isLeader === true && findM(D(r), L.id)?.isLeader === false);
  r = await call('PATCH', `/teams/${team.id}`, { token: L.token, body: { projectTitle: 'Old Leader Edit' } });
  expectErr('old leader lost rights', r, 403, 'NOT_TEAM_LEADER');
  r = await call('PATCH', `/teams/${team.id}`, { token: M.token, body: { projectTitle: 'New Leader Edit' } });
  expectOk('new leader can edit', r);
  r = await call('POST', `/teams/${team.id}/leader`, { token: M.token, body: { userId: L.id } });
  expectOk('transfer back', r);
  check('original leader restored', findM(D(r), L.id)?.isLeader === true);

  console.log('\nTeam size limit');
  r = await call('GET', `/teams/${team.id}`, { token: L.token });
  let count = D(r).memberCount;
  let okFill = true;
  while (count < maxSize && okFill) {
    const s = await reg(`f${count}`);
    r = await addMember(L.token, team.id, s.studentId);
    okFill = r.status === 201;
    check(`fill member ${count + 1}/${maxSize}`, okFill, got(r));
    count += 1;
  }
  const extra = await reg('x');
  r = await addMember(L.token, team.id, extra.studentId);
  expectErr('team full', r, 409, 'TEAM_FULL');

  console.log('\nList teams (instructor)');
  r = await call('GET', '/teams', { token: insToken });
  expectOk('list teams', r);
  check('meta present', r.json?.meta?.page === 1 && r.json?.meta?.pageSize === 20 && r.json?.meta?.total >= 2);
  check('items have memberCount and leader, no members',
    D(r).every((t) => 'memberCount' in t && 'leader' in t && !('members' in t)));
  r = await call('GET', `/teams?search=${encodeURIComponent(team.name)}`, { token: insToken });
  check('search by name finds the team', D(r)?.some((t) => t.id === team.id));
  check('leader in list is the team leader', D(r)?.find((t) => t.id === team.id)?.leader?.userId === L.id);
  check('memberCount matches', D(r)?.find((t) => t.id === team.id)?.memberCount === maxSize);
  r = await call('GET', `/teams?section=${section}&pageSize=1`, { token: insToken });
  check('pageSize=1 and section filter', D(r)?.length === 1 && r.json?.meta?.pageSize === 1 && D(r)[0].section === section);
  r = await call('GET', '/teams?pageSize=101', { token: insToken });
  expectErr('pageSize above 100', r, 422, 'VALIDATION_ERROR');
  r = await call('GET', '/teams?foo=1', { token: insToken });
  expectErr('unknown query param', r, 422, 'VALIDATION_ERROR');

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  console.log('Test data left in DB. Cleanup SQL is in the instructions.');
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('Test run crashed:', err);
  process.exit(1);
});