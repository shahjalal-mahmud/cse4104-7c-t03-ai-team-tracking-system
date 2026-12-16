import { z } from 'zod';
import {
  MILESTONE_WEEK_MIN, MILESTONE_WEEK_MAX, MILESTONE_TITLE_MIN, MILESTONE_TITLE_MAX,
  MILESTONE_DESCRIPTION_MAX, MILESTONE_GUIDELINES_MAX, DOC_KEY_MIN, DOC_KEY_MAX,
  DOC_LABEL_MIN, DOC_LABEL_MAX, DOC_PATTERN_MIN, DOC_PATTERN_MAX,
  RUBRIC_TITLE_MIN, RUBRIC_TITLE_MAX, RUBRIC_DESCRIPTION_MAX,
} from '../config/constants.js';

const money = (label) =>
  z
    .number({ invalid_type_error: `${label} must be a number.` })
    .positive(`${label} must be greater than 0.`)
    .max(9999.99, `${label} is too large.`)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, `${label} can have at most 2 decimals.`);

export const createMilestoneBody = z.object({
  weekNumber: z.number().int('Week number must be a whole number.')
    .min(MILESTONE_WEEK_MIN, `Week number must be ${MILESTONE_WEEK_MIN}-${MILESTONE_WEEK_MAX}.`)
    .max(MILESTONE_WEEK_MAX, `Week number must be ${MILESTONE_WEEK_MIN}-${MILESTONE_WEEK_MAX}.`),
  title: z.string().trim()
    .min(MILESTONE_TITLE_MIN, `Title must be at least ${MILESTONE_TITLE_MIN} characters.`)
    .max(MILESTONE_TITLE_MAX, `Title must be at most ${MILESTONE_TITLE_MAX} characters.`),
  description: z.string().max(MILESTONE_DESCRIPTION_MAX, 'Description is too long.').optional(),
  guidelines: z.string().max(MILESTONE_GUIDELINES_MAX, 'Guidelines are too long.').optional(),
  deadline: z.string().datetime({ message: 'Deadline must be an ISO 8601 UTC date-time ending in Z.' }),
  maxMarks: money('Max marks'),
  requireLiveUrl: z.boolean().default(false),
});

export const updateMilestoneBody = createMilestoneBody.partial();

const filenamePattern = z.string()
  .min(DOC_PATTERN_MIN, `Pattern must be at least ${DOC_PATTERN_MIN} characters.`)
  .max(DOC_PATTERN_MAX, `Pattern must be at most ${DOC_PATTERN_MAX} characters.`)
  .regex(/^[A-Za-z0-9_{}.-]+$/, 'Pattern may contain only letters, digits, _ { } . and -.')
  .refine((v) => !/[{}]/.test(v.replaceAll('{TEAM}', '')), 'Only the {TEAM} placeholder is allowed.')
  .refine((v) => /\.(pdf|docx)$/.test(v), 'Pattern must end with .pdf or .docx.');

const documentItem = z.object({
  key: z.string().regex(
    new RegExp(`^[a-z][a-z0-9_]{${DOC_KEY_MIN - 1},${DOC_KEY_MAX - 1}}$`),
    `Key must be ${DOC_KEY_MIN}-${DOC_KEY_MAX} characters: a lowercase letter first, then lowercase letters, digits or _.`
  ),
  label: z.string().trim()
    .min(DOC_LABEL_MIN, `Label must be at least ${DOC_LABEL_MIN} characters.`)
    .max(DOC_LABEL_MAX, `Label must be at most ${DOC_LABEL_MAX} characters.`),
  filenamePattern,
  isRequired: z.boolean().default(true),
}).strict();

export const replaceDocumentsBody = z.object({
  documents: z.array(documentItem).refine(
    (list) => new Set(list.map((d) => d.key)).size === list.length,
    'Document keys must be unique.'
  ),
});

const criterionItem = z.object({
  title: z.string().trim()
    .min(RUBRIC_TITLE_MIN, `Title must be at least ${RUBRIC_TITLE_MIN} characters.`)
    .max(RUBRIC_TITLE_MAX, `Title must be at most ${RUBRIC_TITLE_MAX} characters.`),
  description: z.string().max(RUBRIC_DESCRIPTION_MAX, 'Description is too long.').optional(),
  maxPoints: money('Max points'),
}).strict();

export const replaceRubricBody = z.object({ criteria: z.array(criterionItem) });