import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { listReviewsQuery, reviewIdParams, submissionIdParams } from '../validators/aiSchemas.js';
import * as ctrl from '../controllers/aiController.js';

const router = Router();
const ins = [requireAuth, requireRole('instructor')];
const bySubmission = validate({ params: submissionIdParams });
const byReview = validate({ params: reviewIdParams });

router.post('/submissions/:submissionId/ai-reviews', ...ins, bySubmission, ctrl.requestReview);
router.get(
  '/submissions/:submissionId/ai-reviews',
  ...ins,
  validate({ params: submissionIdParams, query: listReviewsQuery }),
  ctrl.listReviews
);
router.get('/ai-reviews/:reviewId', ...ins, byReview, ctrl.getReview);
router.post('/ai-reviews/:reviewId/dismiss', ...ins, byReview, ctrl.dismissReview);

export default router;