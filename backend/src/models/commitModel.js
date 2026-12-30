import { pool } from '../config/db.js';

const inPeriod = (a) => `${a}authored_at >= $2::timestamptz AND ${a}authored_at <= $3::timestamptz`;
const kept = (a) => `NOT (${a}is_merge AND $4::boolean) AND NOT (${a}is_bot AND $5::boolean)`;
const counted = (a) => `(${inPeriod(a)} AND ${kept(a)})`;

const clean = (s) => String(s ?? '').replace(/\u0000/g, '');

export async function listByTeam(teamId, client = pool) {
  const { rows } = await client.query(
    'SELECT * FROM commits WHERE team_id = $1 ORDER BY authored_at DESC',
    [teamId]
  );
  return rows;
}

export async function setMemberForCommit(commitId, userId, client = pool) {
  await client.query('UPDATE commits SET member_user_id = $2 WHERE id = $1', [commitId, userId]);
}

export async function existingShas(teamId, repoFullName, client = pool) {
  const { rows } = await client.query(
    'SELECT sha FROM commits WHERE team_id = $1 AND repo_full_name = $2',
    [teamId, repoFullName]
  );
  return new Set(rows.map((r) => r.sha));
}

// rows: [{ sha, branches }] of commits that are already stored
export async function updateBranches(teamId, repoFullName, rows, client = pool) {
  if (!rows.length) return;
  await client.query(
    `UPDATE commits c SET branches = ARRAY(SELECT jsonb_array_elements_text(v.branches))
     FROM jsonb_to_recordset($3::jsonb) AS v(sha text, branches jsonb)
     WHERE c.team_id = $1 AND c.repo_full_name = $2 AND c.sha = v.sha`,
    [teamId, repoFullName, JSON.stringify(rows)]
  );
}

// Batch upsert; returns the number of newly inserted rows.
export async function upsertBatch(teamId, repoFullName, rows, client = pool) {
  if (!rows.length) return 0;
  const json = JSON.stringify(
    rows.map((r) => ({
      sha: r.sha,
      author_login: r.authorLogin,
      author_name: clean(r.authorName),
      author_email: clean(r.authorEmail),
      authored_at: r.authoredAt,
      committed_at: r.committedAt,
      message: clean(r.message).slice(0, 4000),
      additions: r.additions,
      deletions: r.deletions,
      files_changed: r.filesChanged,
      is_merge: r.isMerge,
      is_bot: r.isBot,
      member_user_id: r.memberUserId,
      branches: r.branches,
      html_url: r.htmlUrl,
    }))
  );
  const { rows: out } = await client.query(
    `INSERT INTO commits (team_id, repo_full_name, sha, author_login, author_name, author_email,
       authored_at, committed_at, message, additions, deletions, files_changed, is_merge, is_bot,
       member_user_id, branches, html_url)
     SELECT $1, $2, v.sha, v.author_login, coalesce(v.author_name, ''), coalesce(v.author_email, ''),
       v.authored_at, v.committed_at, coalesce(v.message, ''), coalesce(v.additions, 0),
       coalesce(v.deletions, 0), coalesce(v.files_changed, 0), coalesce(v.is_merge, false),
       coalesce(v.is_bot, false), v.member_user_id,
       ARRAY(SELECT jsonb_array_elements_text(v.branches)), v.html_url
     FROM jsonb_to_recordset($3::jsonb) AS v(sha text, author_login text, author_name text,
       author_email text, authored_at timestamptz, committed_at timestamptz, message text,
       additions int, deletions int, files_changed int, is_merge boolean, is_bot boolean,
       member_user_id uuid, branches jsonb, html_url text)
     ON CONFLICT (team_id, repo_full_name, sha) DO UPDATE SET branches = EXCLUDED.branches
     RETURNING (xmax = 0) AS inserted`,
    [teamId, repoFullName, json]
  );
  return out.filter((r) => r.inserted).length;
}

// f: { teamId, from, to, excludeMerge, excludeBot, limitToPeriod, memberId, unassigned, counted, limit, offset }
export async function list(f, client = pool) {
  const p = [f.teamId, f.from, f.to, f.excludeMerge, f.excludeBot];
  const where = ['c.team_id = $1'];
  if (f.limitToPeriod) where.push(inPeriod('c.'));
  if (f.memberId) {
    p.push(f.memberId);
    where.push(`c.member_user_id = $${p.length}`);
  }
  if (f.unassigned) where.push('c.member_user_id IS NULL');
  if (f.counted === true) where.push(counted('c.'));
  if (f.counted === false) where.push(`NOT ${counted('c.')}`);
  const w = where.join(' AND ');
  const total = (
    await client.query(
      `SELECT count(*)::int AS n, count(*) FILTER (WHERE ${counted('c.')})::int AS counted_n
       FROM commits c WHERE ${w}`,
      p
    )
  ).rows[0].n;
  p.push(f.limit, f.offset);
  const { rows } = await client.query(
    `SELECT c.*, ${counted('c.')} AS counted, u.full_name AS member_full_name
     FROM commits c LEFT JOIN users u ON u.id = c.member_user_id
     WHERE ${w}
     ORDER BY c.authored_at DESC, c.id
     LIMIT $${p.length - 1} OFFSET $${p.length}`,
    p
  );
  return { rows, total };
}

export async function listCounted(teamId, from, to, excludeMerge, excludeBot, client = pool) {
  const { rows } = await client.query(
    `SELECT member_user_id, authored_at, additions, deletions, files_changed
     FROM commits WHERE team_id = $1 AND ${inPeriod('')} AND ${kept('')}
     ORDER BY authored_at`,
    [teamId, from, to, excludeMerge, excludeBot]
  );
  return rows;
}

export async function countExcluded(teamId, from, to, excludeMerge, excludeBot, client = pool) {
  const { rows } = await client.query(
    `SELECT count(*) FILTER (WHERE is_merge AND $4::boolean)::int AS merge_commits,
            count(*) FILTER (WHERE is_bot AND $5::boolean AND NOT (is_merge AND $4::boolean))::int AS bot_commits
     FROM commits WHERE team_id = $1 AND ${inPeriod('')}`,
    [teamId, from, to, excludeMerge, excludeBot]
  );
  return rows[0];
}

// Counted commits with the fields the AI input builder needs, oldest first.
export async function listForAi(teamId, from, to, excludeMerge, excludeBot, client = pool) {
  const { rows } = await client.query(
    `SELECT sha, message, author_login, author_name, author_email, member_user_id, authored_at,
       additions, deletions, files_changed, html_url
     FROM commits WHERE team_id = $1 AND ${inPeriod('')} AND ${kept('')}
     ORDER BY authored_at, sha`,
    [teamId, from, to, excludeMerge, excludeBot]
  );
  return rows;
}

export async function listUrlsByShas(teamId, shas, client = pool) {
  if (!shas.length) return [];
  const { rows } = await client.query(
    'SELECT DISTINCT ON (sha) sha, html_url FROM commits WHERE team_id = $1 AND sha = ANY($2::text[])',
    [teamId, shas]
  );
  return rows;
}