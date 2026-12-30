import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import * as svc from '../services/aiReviewService.js';

export const requestReview = asyncHandler(async (req, res) =>
  ok(res, await svc.requestReview(req.user, req.params.submissionId), undefined, 202)
);
export const listReviews = asyncHandler(async (req, res) =>
  ok(
    res,
    await svc.listReviews(req.params.submissionId, String(req.query.includeDismissed) === 'true')
  )
);
export const getReview = asyncHandler(async (req, res) =>
  ok(res, await svc.getReview(req.params.reviewId))
);
export const dismissReview = asyncHandler(async (req, res) =>
  ok(res, await svc.dismissReview(req.user, req.params.reviewId))
);