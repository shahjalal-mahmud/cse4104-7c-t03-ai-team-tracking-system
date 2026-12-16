import { buildMeta, parsePagination } from '../utils/pagination.js';
import * as commitModel from '../models/commitModel.js';
import { resolvePeriod } from './periodService.js';

const dto = (r, viewer) => {
  const c = {
    id: r.id,
    sha: r.sha,
    authorLogin: r.author_login,
    authorName: r.author_name,
    authoredAt: r.authored_at,
    message: r.message,
    additions: r.additions,
    deletions: r.deletions,
    filesChanged: r.files_changed,
    isMerge: r.is_merge,
    isBot: r.is_bot,
    counted: r.counted,
    branches: r.branches,
    htmlUrl: r.html_url,
    member: r.member_user_id ? { userId: r.member_user_id, fullName: r.member_full_name } : null,
  };
  if (viewer.role === 'instructor') c.authorEmail = r.author_email;
  return c;
};

export async function listCommits(user, team, q) {
  const p = await resolvePeriod(user, team, q.milestoneId);
  const { page, pageSize, limit, offset } = parsePagination(q);
  const { rows, total } = await commitModel.list({
    teamId: team.id,
    from: p.start,
    to: p.end,
    excludeMerge: p.excludeMerge,
    excludeBot: p.excludeBot,
    limitToPeriod: !!q.milestoneId,
    memberId: q.memberId,
    unassigned: q.unassigned === 'true',
    counted: q.counted === undefined ? undefined : q.counted === 'true',
    limit,
    offset,
  });
  return { items: rows.map((r) => dto(r, user)), meta: buildMeta(page, pageSize, total) };
}