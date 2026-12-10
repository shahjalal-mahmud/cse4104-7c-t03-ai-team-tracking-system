import { z } from 'zod';
import { GRADE_FEEDBACK_MAX, GRADE_COMMENT_MAX } from '../config/constants.js';
import { paginationFields } from '../utils/pagination.js';

const scoreItem = z.object({
  criterionId: z.string().uuid('Criterion ID is not valid.'),
  score: z
    .number({ invalid_type_error: 'Score must be a number or null.' })
    .min(0, 'Score cannot be negative.')
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Score can have at most 2 decimals.')
    .nullable(),
  comment: z.string().max(GRADE_COMMENT_MAX, `Comment must be at most ${GRADE_COMMENT_MAX} characters.`).default(''),
}).strict();

export const saveGradeBody = z.object({
  feedback: z.string().max(GRADE_FEEDBACK_MAX, `Feedback must be at most ${GRADE_FEEDBACK_MAX} characters.`).optional(),
  scores: z.array(scoreItem).refine(
    (list) => new Set(list.map((s) => s.criterionId)).size === list.length,
    'Each criterion can appear only once.'
  ),
});

// Phase 1 dashboard query: pagination only (Phase 2 filters are rejected as unknown fields).
export const dashboardQuery = z.object({ ...paginationFields });