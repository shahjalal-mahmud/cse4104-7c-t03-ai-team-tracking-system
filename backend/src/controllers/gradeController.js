import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as svc from '../services/gradeService.js';

const id = (req) => req.params.submissionId;

export const getGrade = asyncHandler(async (req, res) => ok(res, await svc.getGrade(req.user, id(req))));
export const saveDraft = asyncHandler(async (req, res) => ok(res, await svc.saveDraft(req.user, id(req), req.body)));
export const approve = asyncHandler(async (req, res) => ok(res, await svc.approve(req.user, id(req))));
export const publish = asyncHandler(async (req, res) => ok(res, await svc.publish(req.user, id(req))));
export const unpublish = asyncHandler(async (req, res) => ok(res, await svc.unpublish(req.user, id(req))));