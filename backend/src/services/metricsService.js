import { dhakaDateKey, weekStartMonday } from '../utils/dates.js';
import * as commitModel from '../models/commitModel.js';
import * as memberModel from '../models/teamMemberModel.js';
import { resolvePeriod } from './periodService.js';

const iso = (d) => (d ? new Date(d).toISOString() : null);

function summarize(rows) {
  const days = new Set();
  const weeks = new Map();
  let additions = 0;
  let deletions = 0;
  let filesChanged = 0;
  let first = null;
  let last = null;
  for (const r of rows) {
    const t = r.authored_at;
    days.add(dhakaDateKey(t));
    additions += r.additions;
    deletions += r.deletions;
    filesChanged += r.files_changed;
    if (!first || t < first) first = t;
    if (!last || t > last) last = t;
    const w = weekStartMonday(t);
    const e = weeks.get(w) || { weekStart: w, commits: 0, linesChanged: 0 };
    e.commits += 1;
    e.linesChanged += r.additions + r.deletions;
    weeks.set(w, e);
  }
  return {
    commits: rows.length,
    activeDays: days.size,
    additions,
    deletions,
    filesChanged,
    firstCommitAt: iso(first),
    lastCommitAt: iso(last),
    weekly: [...weeks.values()].sort((a, b) => a.weekStart.localeCompare(b.weekStart)),
  };
}

export async function getMetrics(user, team, milestoneId) {
  const p = await resolvePeriod(user, team, milestoneId);
  const rows = await commitModel.listCounted(team.id, p.start, p.end, p.excludeMerge, p.excludeBot);
  const excluded = await commitModel.countExcluded(team.id, p.start, p.end, p.excludeMerge, p.excludeBot);
  const members = await memberModel.listByTeam(team.id);

  const all = summarize(rows);
  const total = rows.length;
  const byMember = new Map();
  const perDay = new Map();
  for (const r of rows) {
    if (r.member_user_id) {
      if (!byMember.has(r.member_user_id)) byMember.set(r.member_user_id, []);
      byMember.get(r.member_user_id).push(r);
    }
    const d = dhakaDateKey(r.authored_at);
    perDay.set(d, (perDay.get(d) || 0) + 1);
  }

  return {
    period: { start: iso(p.start), end: iso(p.end), milestoneId: p.milestoneId },
    excluded: { mergeCommits: excluded.merge_commits, botCommits: excluded.bot_commits },
    team: {
      countedCommits: total,
      activeDays: all.activeDays,
      additions: all.additions,
      deletions: all.deletions,
      filesChanged: all.filesChanged,
      unassignedCommits: rows.filter((r) => !r.member_user_id).length,
      firstCommitAt: all.firstCommitAt,
      lastCommitAt: all.lastCommitAt,
    },
    members: members.map((m) => {
      const s = summarize(byMember.get(m.user_id) || []);
      return {
        userId: m.user_id,
        fullName: m.full_name,
        commits: s.commits,
        activeDays: s.activeDays,
        additions: s.additions,
        deletions: s.deletions,
        filesChanged: s.filesChanged,
        sharePercent: total ? Math.round((s.commits / total) * 1000) / 10 : 0,
        firstCommitAt: s.firstCommitAt,
        lastCommitAt: s.lastCommitAt,
        weekly: s.weekly,
      };
    }),
    timeline: [...perDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, commits]) => ({ date, commits })),
  };
}