import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAiInput } from '../src/services/aiInputBuilder.js';

const members = [
  { user_id: 'u2', student_id: '20230104002', full_name: 'Nusrat Jahan', github_username: 'nusrat-j', email: 'nusrat@example.com' },
  { user_id: 'u1', student_id: '20230104001', full_name: 'Rafi Ahmed', github_username: 'rafi-dev', email: 'rafi@example.com' },
];
const teamName = 'CSE4104-7C-T03';
const leaks =
  'Rafi Ahmed rafi-dev rafi@example.com Nusrat https://github.com/org/secret-repo CSE4104-7C-T03 src/pages/Login.jsx server.js:12';
const commit = (i, extra = {}) => ({
  sha: `sha${String(i).padStart(5, '0')}`,
  message: `fix ${leaks}\nsecond line`,
  author_login: 'rafi-dev',
  author_name: 'Rafi Ahmed',
  author_email: 'rafi@example.com',
  member_user_id: 'u1',
  authored_at: new Date(Date.UTC(2026, 9, 1, 0, i)),
  additions: 2,
  deletions: 1,
  files_changed: 1,
  ...extra,
});
const build = (commits) =>
  buildAiInput({
    commits,
    members,
    teamName,
    milestone: { title: 'Proposal', guidelines: `Read this:\n${leaks}` },
    period: { start: '2026-09-01T00:00:00Z', end: '2026-10-02T00:00:00Z' },
  });

test('no identity, URL, team name or file path reaches the payload', () => {
  const body = JSON.stringify(build([commit(1)]).payload).toLowerCase();
  const banned = ['rafi', 'ahmed', 'nusrat', 'example.com', 'github.com', 'secret-repo',
    teamName.toLowerCase(), 'login.jsx', 'server.js', 'src/', 'second line', 'sha00001'];
  for (const word of banned) assert.ok(!body.includes(word), `leaked: ${word}`);
});

test('labels follow student ID and unassigned authors are numbered', () => {
  const stranger = commit(2, { member_user_id: null, author_login: null, author_email: 'x@y.com' });
  const { payload, labelMap } = build([stranger, commit(1)]);
  assert.deepEqual(labelMap, { 'Member A': 'u1', 'Member B': 'u2', 'Unassigned Author 1': null });
  assert.equal(payload.team.unassignedCommits, 1);
  assert.equal(payload.members[0].sharePercent, 50);
});

test('sends the newest 400 commits but counts all', () => {
  const { payload, refToSha } = build(Array.from({ length: 405 }, (_, i) => commit(i)));
  assert.equal(payload.commits.length, 400);
  assert.equal(payload.team.countedCommits, 405);
  assert.equal(refToSha.c1, 'sha00005');
});