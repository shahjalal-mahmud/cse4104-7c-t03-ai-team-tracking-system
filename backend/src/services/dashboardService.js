import { AppError } from '../utils/AppError.js';
import { buildMeta, parsePagination } from '../utils/pagination.js';
import * as milestoneModel from '../models/milestoneModel.js';
import * as dashboardModel from '../models/dashboardModel.js';

export async function listForMilestone(milestoneId, query) {
  const m = await milestoneModel.findById(milestoneId);
  if (!m) throw new AppError('NOT_FOUND', 404, 'Milestone not found.');
  const { page, pageSize, limit, offset } = parsePagination(query);
  const { rows, total } = await dashboardModel.listTeams({
    offeringId: m.course_offering_id,
    milestoneId: m.id,
    limit,
    offset,
  });
  const items = rows.map((r) => ({
    teamId: r.team_id,
    teamName: r.team_name,
    section: r.section,
    leader: r.leader_user_id ? { userId: r.leader_user_id, fullName: r.leader_full_name } : null,
    submissionId: r.submission_id ?? null,
    submissionStatus: r.submission_id ? r.submission_status : 'not_submitted',
    isLate: r.submission_id ? r.is_late : null,
    gradeStatus: r.grade_status ?? 'none',
    lastSyncAt: r.last_sync_at ?? null,
  }));
  return { items, meta: buildMeta(page, pageSize, total) };
}