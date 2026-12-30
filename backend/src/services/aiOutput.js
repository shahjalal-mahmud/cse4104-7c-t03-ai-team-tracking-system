// Pure functions: no env or db imports.
import { AppError } from '../utils/AppError.js';
import { aiOutputSchema } from '../validators/aiSchemas.js';

const invalid = (message) => new AppError('AI_INVALID_OUTPUT', 502, message);

export function parseOutput(text) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw invalid('The answer is not valid JSON.');
  }
  const parsed = aiOutputSchema.safeParse(json);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join('.') || 'answer'}: ${issue.message}`)
      .join('; ');
    throw invalid(`The answer does not match the schema. ${issues}`);
  }
  return parsed.data;
}

export function resolveOutput(output, { refToSha, labelMap }) {
  const knownRef = (ref) => Object.hasOwn(refToSha, ref);
  const knownLabel = (label) => Object.hasOwn(labelMap, label);

  const valid = output.flags.filter(
    (f) => f.evidenceRefs.every(knownRef) && (f.memberLabel === null || knownLabel(f.memberLabel))
  );

  return {
    result: {
      summary: output.summary,
      memberSummaries: output.memberSummaries.filter((m) => knownLabel(m.label)),
      droppedFlagCount: output.flags.length - valid.length,
    },
    flags: valid.map((f) => ({
      flagType: f.flagType,
      severity: f.severity,
      memberUserId: f.memberLabel === null ? null : labelMap[f.memberLabel],
      title: f.title,
      description: f.description,
      evidenceShas: [...new Set(f.evidenceRefs)].map((ref) => refToSha[ref]),
    })),
  };
}