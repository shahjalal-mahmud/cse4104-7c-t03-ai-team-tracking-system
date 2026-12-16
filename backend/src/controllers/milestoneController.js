import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as svc from '../services/milestoneService.js';

const id = (req) => req.params.milestoneId;

export const create = asyncHandler(async (req, res) =>
  ok(res, await svc.create(req.user, req.body), undefined, 201));

export const list = asyncHandler(async (req, res) => ok(res, await svc.list(req.user)));

export const get = asyncHandler(async (req, res) => ok(res, await svc.get(req.user, id(req))));

export const update = asyncHandler(async (req, res) =>
  ok(res, await svc.update(req.user, id(req), req.body)));

export const remove = asyncHandler(async (req, res) => {
  await svc.remove(id(req));
  return ok(res, null);
});

export const replaceDocuments = asyncHandler(async (req, res) =>
  ok(res, await svc.replaceDocuments(req.user, id(req), req.body)));

export const replaceRubric = asyncHandler(async (req, res) =>
  ok(res, await svc.replaceRubric(req.user, id(req), req.body)));

export const publish = asyncHandler(async (req, res) =>
  ok(res, await svc.publish(req.user, id(req))));

export const unpublish = asyncHandler(async (req, res) =>
  ok(res, await svc.unpublish(req.user, id(req))));