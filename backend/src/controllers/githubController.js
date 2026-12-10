import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as syncService from '../services/githubSyncService.js';
import * as commitService from '../services/commitService.js';
import * as metricsService from '../services/metricsService.js';

export const startSync = asyncHandler(async (req, res) =>
  ok(res, await syncService.startSync(req.team.id, 'manual', req.user.id), undefined, 202));

export const latestRun = asyncHandler(async (req, res) =>
  ok(res, await syncService.getLatestRun(req.team.id)));

export const listCommits = asyncHandler(async (req, res) => {
  const { items, meta } = await commitService.listCommits(req.user, req.team, req.query);
  return ok(res, items, meta);
});

export const metrics = asyncHandler(async (req, res) =>
  ok(res, await metricsService.getMetrics(req.user, req.team, req.query.milestoneId)));