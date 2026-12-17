import 'dotenv/config';

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}/api`;
const INS_EMAIL = process.env.SEED_INSTRUCTOR_EMAIL;
const INS_PASS = process.env.SEED_INSTRUCTOR_PASSWORD;

let passed = 0;
let failed = 0;

function check(name, cond, info = '') {
  if (cond) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name}${info ? `  -> ${info}` : ''}`);
  }
}

async function call(method, path, { token, body, rawBody } = {}) {
  const headers = {};
  if (body !== undefined || rawBody !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* no json */
  }
  return { status: res.status, json };
}

const got = (r) => `got ${r.status} ${r.json?.error?.code ?? ''}`;
const expectErr = (name, r, status, code) =>
  check(name, r.status === status && r.json?.success === false && r.json?.error?.code === code, got(r));
const expectOk = (name, r, status = 200) =>
  check(name, r.status === status && r.json?.success === true, got(r));
const leaksHash = (r) => /passwordhash|password_hash/i.test(JSON.stringify(r.json));

const rnd = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const tag = Math.random().toString(36).slice(2, 8);

async function main() {
  if (!INS_EMAIL || !INS_PASS) {
    console.error('Set SEED_INSTRUCTOR_EMAIL and SEED_INSTRUCTOR_PASSWORD in backend/.env');
    process.exit(1);
  }
  console.log(`Testing ${BASE}\n`);

  try {
    await fetch(BASE + '/health');
  } catch {
    console.error('Cannot reach the server. Start it first with: npm run dev');
    process.exit(1);
  }

  console.log('Health and basics');
  let r = await call('GET', '/health');
  expectOk('GET /health', r);
  check('health body is {status:"ok"}', r.json?.data?.status === 'ok');
  r = await call('GET', '/does-not-exist');
  expectErr('unknown route -> 404 NOT_FOUND', r, 404, 'NOT_FOUND');
  r = await call('POST', '/auth/login', { rawBody: '{bad json' });
  expectErr('malformed JSON -> 422 VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');

  console.log('\nLogin');
  r = await call('POST', '/auth/login', { body: {} });
  expectErr('empty login body -> VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');
  check('details.fields present', !!r.json?.error?.details?.fields);
  r = await call('POST', '/auth/login', { body: { email: INS_EMAIL, password: INS_PASS, extra: 1 } });
  expectErr('unknown field rejected', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', '/auth/login', { body: { email: INS_EMAIL, password: 'WrongPass999' } });
  expectErr('wrong password -> INVALID_CREDENTIALS', r, 401, 'INVALID_CREDENTIALS');
  const wrongMsg = r.json?.error?.message;
  r = await call('POST', '/auth/login', { body: { email: 'nobody@example.com', password: 'WrongPass999' } });
  expectErr('unknown email -> INVALID_CREDENTIALS', r, 401, 'INVALID_CREDENTIALS');
  check('same message for unknown email and wrong password', r.json?.error?.message === wrongMsg);

  r = await call('POST', '/auth/login', { body: { email: INS_EMAIL, password: INS_PASS } });
  expectOk('instructor login', r);
  const insToken = r.json?.data?.token;
  check('token returned', typeof insToken === 'string' && insToken.split('.').length === 3);
  check('user.role is instructor', r.json?.data?.user?.role === 'instructor');
  check('instructor studentId/githubUsername are null',
    r.json?.data?.user?.studentId === null && r.json?.data?.user?.githubUsername === null);
  check('email returned to self', r.json?.data?.user?.email?.toLowerCase() === INS_EMAIL.toLowerCase());
  check('no password hash leaked', !leaksHash(r));
  check('lastLoginAt set', !!r.json?.data?.user?.lastLoginAt);
  if (!insToken) {
    console.error('\nCannot continue without an instructor token.');
    process.exit(1);
  }

  console.log('\nAuth guard and /auth/me');
  r = await call('GET', '/auth/me');
  expectErr('no token -> UNAUTHENTICATED', r, 401, 'UNAUTHENTICATED');
  r = await call('GET', '/auth/me', { token: 'garbage.token.value' });
  expectErr('garbage token -> UNAUTHENTICATED', r, 401, 'UNAUTHENTICATED');
  r = await call('GET', '/auth/me', { token: insToken });
  expectOk('me with instructor token', r);
  check('me returns instructor', r.json?.data?.role === 'instructor');
  check('me has no password hash', !leaksHash(r));

  console.log('\nCourse (instructor)');
  r = await call('GET', '/course', { token: insToken });
  expectOk('GET /course as instructor', r);
  const course = r.json?.data || {};
  check('courseCode present', typeof course.courseCode === 'string');
  check('startDate is YYYY-MM-DD', /^\d{4}-\d{2}-\d{2}$/.test(course.startDate || ''));
  check('allowedSections is array', Array.isArray(course.allowedSections));
  check('registrationCode key present for instructor', 'registrationCode' in course);
  const regCode = course.registrationCode || undefined;
  r = await call('GET', '/course');
  expectErr('GET /course without token', r, 401, 'UNAUTHENTICATED');

  console.log('\nRegister validation');
  const me = {
    fullName: `Smoke Tester ${tag}`,
    studentId: '9' + rnd(10),
    email: `smoke+${tag}@example.com`,
    githubUsername: `smoke-${tag}`,
    password: 'Passw0rd123',
    ...(regCode ? { registrationCode: regCode } : {}),
  };
  r = await call('POST', '/auth/register', { body: { ...me, studentId: '123' } });
  expectErr('bad studentId -> VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');
  check('fields.studentId reported', !!r.json?.error?.details?.fields?.studentId);
  r = await call('POST', '/auth/register', { body: { ...me, password: 'short1' } });
  expectErr('short password -> VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', '/auth/register', { body: { ...me, password: 'onlyletters' } });
  expectErr('password without digit -> VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', '/auth/register', { body: { ...me, githubUsername: '-bad' } });
  expectErr('github username starting with hyphen -> VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', '/auth/register', { body: { ...me, email: 'not-an-email' } });
  expectErr('bad email -> VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', '/auth/register', { body: { ...me, role: 'instructor' } });
  expectErr('cannot send role field', r, 422, 'VALIDATION_ERROR');
  if (regCode) {
    r = await call('POST', '/auth/register', { body: { ...me, registrationCode: 'wrong-code' } });
    expectErr('wrong registration code', r, 422, 'INVALID_REGISTRATION_CODE');
    const { registrationCode, ...noCode } = me;
    r = await call('POST', '/auth/register', { body: noCode });
    expectErr('missing registration code', r, 422, 'INVALID_REGISTRATION_CODE');
  } else {
    console.log('  SKIP  registration-code tests (offering has no registration_code)');
  }

  console.log('\nRegister success and duplicates');
  r = await call('POST', '/auth/register', { body: me });
  expectOk('register student', r, 201);
  const stuToken = r.json?.data?.token;
  check('student token returned', !!stuToken);
  check('role is student', r.json?.data?.user?.role === 'student');
  check('studentId/githubUsername echoed',
    r.json?.data?.user?.studentId === me.studentId && r.json?.data?.user?.githubUsername === me.githubUsername);
  check('email returned to self', r.json?.data?.user?.email === me.email);
  check('no password hash leaked', !leaksHash(r));
  const stuId = r.json?.data?.user?.id;

  r = await call('POST', '/auth/register', { body: { ...me, email: me.email.toUpperCase(), studentId: '9' + rnd(10), githubUsername: `x-${tag}a` } });
  expectErr('duplicate email (case-insensitive)', r, 409, 'EMAIL_TAKEN');
  r = await call('POST', '/auth/register', { body: { ...me, email: `smoke2+${tag}@example.com`, githubUsername: `x-${tag}b` } });
  expectErr('duplicate studentId', r, 409, 'STUDENT_ID_TAKEN');
  r = await call('POST', '/auth/register', {
    body: { ...me, email: `smoke3+${tag}@example.com`, studentId: '9' + rnd(10), githubUsername: me.githubUsername.toUpperCase() },
  });
  expectErr('duplicate githubUsername (case-insensitive)', r, 409, 'GITHUB_USERNAME_TAKEN');

  console.log('\nStudent login and /auth/me');
  r = await call('POST', '/auth/login', { body: { email: me.email.toUpperCase(), password: me.password } });
  expectOk('student login (email case-insensitive)', r);
  check('lastLoginAt set after login', !!r.json?.data?.user?.lastLoginAt);
  r = await call('GET', '/auth/me', { token: stuToken });
  expectOk('me with student token', r);
  check('me id matches', r.json?.data?.id === stuId);

  console.log('\nCourse (student)');
  r = await call('GET', '/course', { token: stuToken });
  expectOk('GET /course as student', r);
  check('registrationCode hidden from student', !('registrationCode' in (r.json?.data || {})));
  check('courseCode still present', typeof r.json?.data?.courseCode === 'string');

  console.log('\nReset student password');
  const newPass = 'NewPass456';
  r = await call('POST', `/students/${me.studentId}/reset-password`, { body: { newPassword: newPass } });
  expectErr('no token', r, 401, 'UNAUTHENTICATED');
  r = await call('POST', `/students/${me.studentId}/reset-password`, { token: stuToken, body: { newPassword: newPass } });
  expectErr('student token -> FORBIDDEN', r, 403, 'FORBIDDEN');
  r = await call('POST', `/students/${'8' + rnd(10)}/reset-password`, { token: insToken, body: { newPassword: newPass } });
  expectErr('unknown student -> STUDENT_NOT_FOUND', r, 404, 'STUDENT_NOT_FOUND');
  r = await call('POST', '/students/123/reset-password', { token: insToken, body: { newPassword: newPass } });
  expectErr('bad studentId param -> VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', `/students/${me.studentId}/reset-password`, { token: insToken, body: { newPassword: 'weak' } });
  expectErr('weak new password -> VALIDATION_ERROR', r, 422, 'VALIDATION_ERROR');
  r = await call('POST', `/students/${me.studentId}/reset-password`, { token: insToken, body: { newPassword: newPass } });
  expectOk('instructor resets password', r);
  check('data is null', r.json?.data === null);
  r = await call('POST', '/auth/login', { body: { email: me.email, password: me.password } });
  expectErr('old password no longer works', r, 401, 'INVALID_CREDENTIALS');
  r = await call('POST', '/auth/login', { body: { email: me.email, password: newPass } });
  expectOk('new password works', r);

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  console.log(`Test user left in DB: ${me.email} (see cleanup SQL in the instructions)`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('Test run crashed:', err);
  process.exit(1);
});