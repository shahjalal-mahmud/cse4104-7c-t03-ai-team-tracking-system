import { z } from 'zod';

const FLAG_TYPES = [
  'low_information_commit_messages',
  'off_topic_commits',
  'repetitive_trivial_commits',
];
const SEVERITIES = ['low', 'medium', 'high'];

const text = (max) => z.string().min(1).max(max);

const memberSummary = z.strictObject({ label: z.string(), summary: text(600) });

const flag = z.strictObject({
  flagType: z.enum(FLAG_TYPES),
  severity: z.enum(SEVERITIES),
  memberLabel: z.string().nullable(),
  title: text(100),
  description: text(600),
  evidenceRefs: z.array(z.string()).min(1).max(20),
});

export const aiOutputSchema = z.strictObject({
  summary: text(1500),
  memberSummaries: z
    .array(memberSummary)
    .refine((list) => new Set(list.map((m) => m.label)).size === list.length, {
      message: 'Only one summary per label is allowed.',
    }),
  flags: z.array(flag).max(10),
});

// Same shape for Gemini. Length limits are in descriptions; zod enforces them.
const stringField = (description) => ({ type: 'string', description });
const objectOf = (properties) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export const aiOutputJsonSchema = objectOf({
  summary: stringField('1 to 1500 characters'),
  memberSummaries: {
    type: 'array',
    description: 'At most one entry per label',
    items: objectOf({
      label: stringField('A label from the input, for example "Member A"'),
      summary: stringField('1 to 600 characters'),
    }),
  },
  flags: {
    type: 'array',
    maxItems: 10,
    items: objectOf({
      flagType: { type: 'string', enum: FLAG_TYPES },
      severity: { type: 'string', enum: SEVERITIES },
      memberLabel: { type: ['string', 'null'], description: 'A label from the input, or null' },
      title: stringField('1 to 100 characters'),
      description: stringField('1 to 600 characters'),
      evidenceRefs: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 20 },
    }),
  },
});

export const submissionIdParams = z.strictObject({ submissionId: z.uuid() });
export const reviewIdParams = z.strictObject({ reviewId: z.uuid() });
export const listReviewsQuery = z.strictObject({
  includeDismissed: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});