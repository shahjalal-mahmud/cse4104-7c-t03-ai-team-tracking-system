// Pure function: no env or db imports.
import { dhakaDateKey } from '../utils/dates.js';
import { buildIdentities, replaceIdentities, sanitise } from '../utils/aiSanitiser.js';

export const PROMPT_VERSION = 'v1.0';
const MAX_COMMITS = 400;
const MAX_MESSAGE = 200;
const MAX_GUIDELINES = 3000;

const iso = (value) => new Date(value).toISOString();
const sum = (rows, field) => rows.reduce((total, row) => total + Number(row[field] ?? 0), 0);
const activeDays = (rows) => new Set(rows.map((r) => dhakaDateKey(r.authored_at))).size;
const authorKey = (c) =>
  String(c.author_login || c.author_email || c.author_name || '').toLowerCase();

export function buildAiInput({ commits, members, teamName, milestone, period }) {
  const all = [...commits].sort(
    (a, b) => new Date(a.authored_at) - new Date(b.authored_at) || a.sha.localeCompare(b.sha)
  );
  const sent = all.slice(-MAX_COMMITS);

  const sortedMembers = [...members].sort((a, b) =>
    String(a.student_id).localeCompare(String(b.student_id))
  );
  const memberLabels = new Map(
    sortedMembers.map((m, i) => [m.user_id, `Member ${String.fromCharCode(65 + i)}`])
  );

  const unassignedLabels = new Map();
  for (const c of sent) {
    const key = authorKey(c);
    if (!memberLabels.has(c.member_user_id) && !unassignedLabels.has(key)) {
      unassignedLabels.set(key, `Unassigned Author ${unassignedLabels.size + 1}`);
    }
  }
  const labelOf = (c) => memberLabels.get(c.member_user_id) ?? unassignedLabels.get(authorKey(c));

  const labelMap = {};
  for (const [userId, label] of memberLabels) labelMap[label] = userId;
  for (const label of unassignedLabels.values()) labelMap[label] = null;

  const team = {
    countedCommits: all.length,
    activeDays: activeDays(all),
    unassignedCommits: all.filter((c) => !memberLabels.has(c.member_user_id)).length,
  };

  const memberStats = Object.keys(labelMap).map((label) => {
    const rows = all.filter((c) => labelOf(c) === label);
    return {
      label,
      commits: rows.length,
      activeDays: activeDays(rows),
      additions: sum(rows, 'additions'),
      deletions: sum(rows, 'deletions'),
      filesChanged: sum(rows, 'files_changed'),
      sharePercent: all.length ? Math.round((rows.length / all.length) * 1000) / 10 : 0,
    };
  });

  const identities = buildIdentities(sortedMembers, memberLabels, teamName);
  const refToSha = {};
  const sentCommits = sent.map((c, i) => {
    const ref = `c${i + 1}`;
    refToSha[ref] = c.sha;
    return {
      ref,
      author: labelOf(c),
      authoredAt: iso(c.authored_at),
      message: sanitise(c.message, identities, { max: MAX_MESSAGE, firstLine: true }),
      additions: Number(c.additions ?? 0),
      deletions: Number(c.deletions ?? 0),
      filesChanged: Number(c.files_changed ?? 0),
    };
  });

  const payload = {
    promptVersion: PROMPT_VERSION,
    milestone: {
      title: replaceIdentities(milestone.title, identities),
      guidelines: sanitise(milestone.guidelines, identities, { max: MAX_GUIDELINES }),
    },
    period: { start: iso(period.start), end: iso(period.end) },
    team,
    members: memberStats,
    commits: sentCommits,
  };

  return { payload, labelMap, refToSha, metricsSnapshot: { team, members: memberStats } };
}