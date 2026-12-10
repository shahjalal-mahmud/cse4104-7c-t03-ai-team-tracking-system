import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as svc from '../services/dashboardService.js';

export const dashboard = asyncHandler(async (req, res) => {
  const { items, meta } = await svc.listForMilestone(req.params.milestoneId, req.query);
  return ok(res, items, meta);
});