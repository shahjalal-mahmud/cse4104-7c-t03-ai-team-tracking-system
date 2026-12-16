import { z } from 'zod';
import { paginationFields } from '../utils/pagination.js';

const bool = z.enum(['true', 'false']);

export const commitsQuery = z.object({
  milestoneId: z.string().uuid('Milestone ID is not valid.').optional(),
  memberId: z.string().uuid('Member ID is not valid.').optional(),
  unassigned: bool.optional(),
  counted: bool.optional(),
  ...paginationFields,
});

export const metricsQuery = z.object({
  milestoneId: z.string().uuid('Milestone ID is not valid.').optional(),
});