import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as teamService from '../services/teamService.js';
import * as membershipService from '../services/membershipService.js';

export const createTeam = asyncHandler(async (req, res) =>
  ok(res, await teamService.createTeam(req.user, req.body), undefined, 201));

export const listTeams = asyncHandler(async (req, res) => {
  const { items, meta } = await teamService.listTeams(req.query);
  return ok(res, items, meta);
});

export const getMyTeam = asyncHandler(async (req, res) =>
  ok(res, await teamService.getMyTeam(req.user)));

export const getTeam = asyncHandler(async (req, res) =>
  ok(res, await teamService.getTeam(req.team, req.user)));

export const updateTitle = asyncHandler(async (req, res) =>
  ok(res, await teamService.updateTitle(req.team, req.user, req.body)));

export const addMember = asyncHandler(async (req, res) =>
  ok(res, await membershipService.addMember(req.team, req.user, req.body), undefined, 201));

export const removeMember = asyncHandler(async (req, res) => {
  await membershipService.removeMember(req.team, req.user, req.params.userId);
  return ok(res, null);
});

export const transferLeader = asyncHandler(async (req, res) =>
  ok(res, await membershipService.transferLeader(req.team, req.user, req.body)));

export const studentLookup = asyncHandler(async (req, res) =>
  ok(res, await membershipService.studentLookup(req.query.studentId)));