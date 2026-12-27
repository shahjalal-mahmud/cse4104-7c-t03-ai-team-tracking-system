/**
 * Shared by seedDemo.js and purgeDemo.js.
 * Every demo row has a fixed, recognisable UUID, so cleanup never guesses.
 */
export const DEMO_PASSWORD = 'Demo@12345';
export const DEMO_EMAIL_DOMAIN = 'demo.courselens.local';
export const DEMO_REGISTRATION_CODE = 'CSE4104-DEMO';

const KINDS = { user: 1, team: 2, milestone: 3, submission: 4 };

export const demoId = (kind, n) =>
  `de300000-000${KINDS[kind]}-4000-8000-${String(n).padStart(12, '0')}`;

const range = (kind, count) => Array.from({ length: count }, (_, i) => demoId(kind, i + 1));

const USER_IDS = range('user', 50);
const TEAM_IDS = range('team', 20);
const MILESTONE_IDS = range('milestone', 20);

export function assertNotProduction(env) {
  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to run: NODE_ENV is "production".');
  }
}

/**
 * Deletes demo rows, plus anything you created on top of them while testing.
 * Must run inside a transaction. Returns storage paths to remove afterwards.
 */
export async function purgeDemoRows(client) {
  const teams = await client.query(
    'SELECT id FROM teams WHERE id = ANY($1::uuid[]) OR created_by = ANY($2::uuid[])',
    [TEAM_IDS, USER_IDS]
  );
  const teamIds = teams.rows.map((r) => r.id);

  const subs = await client.query(
    `SELECT id FROM submissions
      WHERE team_id = ANY($1::uuid[])
         OR milestone_id = ANY($2::uuid[])
         OR submitted_by = ANY($3::uuid[])`,
    [teamIds, MILESTONE_IDS, USER_IDS]
  );
  const submissionIds = subs.rows.map((r) => r.id);

  const files = await client.query(
    'SELECT storage_path FROM submission_files WHERE submission_id = ANY($1::uuid[])',
    [submissionIds]
  );

  // Order matters because of ON DELETE RESTRICT. Child rows cascade.
  await client.query('DELETE FROM submissions WHERE id = ANY($1::uuid[])', [submissionIds]);
  await client.query('DELETE FROM teams WHERE id = ANY($1::uuid[])', [teamIds]);
  await client.query('DELETE FROM milestones WHERE id = ANY($1::uuid[])', [MILESTONE_IDS]);
  await client.query('DELETE FROM github_sync_runs WHERE triggered_by = ANY($1::uuid[])', [USER_IDS]);
  await client.query('DELETE FROM team_members WHERE user_id = ANY($1::uuid[])', [USER_IDS]);
  const users = await client.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [USER_IDS]);
  await client.query(
    'UPDATE course_offerings SET registration_code = NULL WHERE registration_code = $1',
    [DEMO_REGISTRATION_CODE]
  );

  return {
    storagePaths: files.rows.map((r) => r.storage_path),
    counts: { users: users.rowCount, teams: teamIds.length, submissions: submissionIds.length },
  };
}
