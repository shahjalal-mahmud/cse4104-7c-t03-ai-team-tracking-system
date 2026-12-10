import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as service from '../services/submissionService.js';

export const createSubmission = asyncHandler(async (req, res) => {
  const data = await service.createSubmission({
    user: req.user,
    team: req.team,
    milestoneId: req.params.milestoneId,
    receivedAt: req.receivedAt,
    body: req.body,
    files: req.files || [],
  });
  return ok(res, data, undefined, 201);
});

export const listTeamSubmissions = asyncHandler(async (req, res) =>
  ok(res, await service.listTeamSubmissions(req.user, req.team.id))
);

export const getSubmission = asyncHandler(async (req, res) =>
  ok(res, await service.getSubmission(req.user, req.params.submissionId))
);

export const downloadFile = asyncHandler(async (req, res) =>
  ok(res, await service.getDownloadUrl(req.user, req.params.submissionId, req.params.fileId))
);