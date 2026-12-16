import { AppError } from '../utils/AppError.js';
import { SYNC_COOLDOWN_SECONDS, SYNC_MAX_COMMITS } from '../config/constants.js';
import { startOfDhakaDay } from '../utils/dates.js';
import { runInBackground } from '../jobs/jobRunner.js';
import * as courseModel from '../models/courseOfferingModel.js';
import * as teamModel from '../models/teamModel.js';
import * as memberModel from '../models/teamMemberModel.js';
import * as commitModel from '../models/commitModel.js';
import * as runModel from '../models/githubSyncRunModel.js';
import * as gh from './githubClient.js';
import { buildMatcher, recomputeAttribution } from './attributionService.js';

const BATCH = 10;
const inProgress = () => new AppError('SYNC_IN_PROGRESS', 409, 'A sync is already queued or running for this team.');

export const runDto = (r) => ({
  id: r.id,
  teamId: r.team_id,
  trigger: r.trigger,
  status: r.status,
  repoFullName: r.repo_full_name,
  startedAt: r.started_at,
  finishedAt: r.finished_at,
  commitsFound: r.commits_found,
  commitsNew: r.commits_new,
  truncated: r.truncated,
  errorCode: r.error_code,
  errorMessage: r.error_message,
  createdAt: r.created_at,
});

// trigger: 'manual' (cooldown applies) or 'submission' (no cooldown). Throws SYNC_IN_PROGRESS if busy.
export async function startSync(teamId, trigger, userId = null) {
  const team = await teamModel.findById(teamId);
  if (!team) throw new AppError('NOT_FOUND', 404, 'Team not found.');
  if (await runModel.findActive(team.id)) throw inProgress();
  if (trigger === 'manual') {
    const last = await runModel.findLastFinished(team.id);
    if (last) {
            // Clamp: a DB clock slightly ahead of this server must not give elapsed < 0.
      const elapsed = Math.max(0, (Date.now() - last.finished_at.getTime()) / 1000);
      if (elapsed < SYNC_COOLDOWN_SECONDS) {
        throw new AppError('SYNC_COOLDOWN', 429, 'The last sync finished less than 5 minutes ago.', {
          retryAfterSeconds: Math.min(SYNC_COOLDOWN_SECONDS, Math.max(1, Math.ceil(SYNC_COOLDOWN_SECONDS - elapsed))),
        });
      }
    }
  }
  let run;
  try {
    run = await runModel.insert({
      teamId: team.id,
      triggeredBy: userId,
      trigger,
      repoFullName: `${team.repo_owner}/${team.repo_name}`,
    });
  } catch (err) {
    if (err.code === '23505') throw inProgress();
    throw err;
  }
  runInBackground(() => runSync(run.id, team), `github sync ${run.id}`);
  return runDto(run);
}

export async function getLatestRun(teamId) {
  const run = await runModel.findLatest(teamId);
  return run ? runDto(run) : null;
}

async function runSync(runId, team) {
  const stats = { found: 0, added: 0, truncated: false };
  try {
    await runModel.markRunning(runId);
    await syncTeam(team, stats);
    await runModel.complete(runId, stats);
  } catch (err) {
    const known = err instanceof AppError;
    if (!known) console.error('Sync crashed:', err);
    await runModel.fail(runId, {
      ...stats,
      errorCode: known ? err.code : 'INTERNAL_ERROR',
      errorMessage: known ? err.message : 'Unexpected error during sync.',
    });
  }
}

async function syncTeam(team, stats) {
  const course = await courseModel.getActive();
  const since = startOfDhakaDay(course.start_date).toISOString();
  const owner = team.repo_owner;
  const name = team.repo_name;
  const full = `${owner}/${name}`;

  const found = new Map();
  for (const branch of await gh.listBranches(owner, name)) {
    for (const item of await gh.listCommits(owner, name, branch, since, SYNC_MAX_COMMITS + 1)) {
      const e = found.get(item.sha);
      if (e) e.branches.push(branch);
      else found.set(item.sha, { item, branches: [branch] });
    }
  }
  const all = [...found.values()].sort((a, b) => Date.parse(b.item.authoredAt) - Date.parse(a.item.authoredAt));
  stats.truncated = all.length > SYNC_MAX_COMMITS;
  const kept = all.slice(0, SYNC_MAX_COMMITS);
  stats.found = kept.length;

  const existing = await commitModel.existingShas(team.id, full);
  await commitModel.updateBranches(
    team.id,
    full,
    kept.filter((e) => existing.has(e.item.sha)).map((e) => ({ sha: e.item.sha, branches: e.branches }))
  );

  const match = buildMatcher(await memberModel.listByTeam(team.id));
  const fresh = kept.filter((e) => !existing.has(e.item.sha));
  for (let i = 0; i < fresh.length; i += BATCH) {
    const rows = await Promise.all(
      fresh.slice(i, i + BATCH).map(async ({ item, branches }) => {
        const d = await gh.getCommit(owner, name, item.sha);
        const login = d.authorLogin ?? item.authorLogin;
        return {
          sha: item.sha,
          authorLogin: login,
          authorName: item.authorName,
          authorEmail: item.authorEmail,
          authoredAt: item.authoredAt,
          committedAt: item.committedAt,
          message: item.message,
          additions: d.additions,
          deletions: d.deletions,
          filesChanged: d.filesChanged,
          isMerge: d.parentsCount > 1,
          isBot: /\[bot\]$/i.test(login || '') || (d.authorType ?? item.authorType) === 'Bot',
          memberUserId: match(login, item.authorEmail),
          branches,
          htmlUrl: item.htmlUrl,
        };
      })
    );
    stats.added += await commitModel.upsertBatch(team.id, full, rows); // stored per batch, kept on failure
  }
  await recomputeAttribution(team.id); // members may have changed during the sync
}