import { AppError } from '../utils/AppError.js';
import { LIVE_URL_MAX, MAX_FILE_BYTES, SUBMISSION_NOTES_MAX } from '../config/constants.js';
import { detectFileType } from './fileTypeService.js';
import { getRepository } from './githubClient.js';

const mk = (checkType, status, message, details = {}, code = null) => ({ checkType, status, message, details, code });
const extOf = (n) => (n.lastIndexOf('.') < 0 ? '' : n.slice(n.lastIndexOf('.') + 1).toLowerCase());
const urlOk = (v) => {
  if (v.length > LIVE_URL_MAX) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
const failed = (c) => c.status === 'failed' || c.status === 'error';

// ctx: { team, milestone, requirements, files: {key: multerFile}, liveUrl, notes, course }
// Returns the 7 ordered checks (each with an internal `code` used for the error).
export async function runChecks({ team, milestone, requirements, files, liveUrl, notes, course }) {
  const checks = [];
  const present = requirements.filter((r) => files[r.key]?.size > 0).map((r) => ({ r, f: files[r.key] }));
  const needUrl = !!milestone.require_live_url;

  // 1 required_fields
  const problems = [];
  const missing = requirements
    .filter((r) => r.is_required !== false && !(files[r.key]?.size > 0))
    .map((r) => r.key);
  if (missing.length) problems.push(`Missing documents: ${missing.join(', ')}.`);
  if (needUrl && !liveUrl) problems.push('Live URL is required.');
  else if (needUrl && !urlOk(liveUrl)) problems.push('Live URL must be a valid http or https URL (max 2,000 characters).');
  if (notes && notes.length > SUBMISSION_NOTES_MAX) problems.push(`Notes must be at most ${SUBMISSION_NOTES_MAX} characters.`);
  checks.push(
    problems.length
      ? mk('required_fields', 'failed', problems.join(' '), { missing }, 'VALIDATION_ERROR')
      : mk('required_fields', 'passed', 'All required fields are present.')
  );

  // 2 team_name_format
  let nameOk = false;
  try {
    nameOk = new RegExp(course.team_name_pattern).test(team.name);
  } catch {
    nameOk = false;
  }
  checks.push(
    nameOk
      ? mk('team_name_format', 'passed', 'Team name matches the course pattern.')
      : mk('team_name_format', 'failed', `Team name "${team.name}" does not match the course pattern.`, { teamName: team.name }, 'VALIDATION_ERROR')
  );

  const none = (type) => mk(type, 'skipped', 'Skipped because there are no files to check.');

  // 3 file_names
  if (!present.length) checks.push(none('file_names'));
  else {
    const bad = present
      .map(({ r, f }) => ({ r, f, expected: r.filename_pattern.replaceAll('{TEAM}', team.name) }))
      .find((x) => x.f.originalname !== x.expected);
    checks.push(
      bad
        ? mk('file_names', 'failed', `Expected ${bad.expected} but received ${bad.f.originalname}.`,
            { requirementKey: bad.r.key, expected: bad.expected, received: bad.f.originalname }, 'FILENAME_MISMATCH')
        : mk('file_names', 'passed', 'All file names match.')
    );
  }

  // 4 file_types
  if (!present.length) checks.push(none('file_types'));
  else {
    let bad = null;
    for (const { r, f } of present) {
      const expectedExt = extOf(r.filename_pattern);
      const detected = await detectFileType(f.buffer);
      if (!['pdf', 'docx'].includes(expectedExt) || extOf(f.originalname) !== expectedExt || detected?.ext !== expectedExt) {
        bad = { requirementKey: r.key, expectedExtension: expectedExt, detectedExtension: detected?.ext ?? null, received: f.originalname };
        break;
      }
    }
    checks.push(
      bad
        ? mk('file_types', 'failed', `${bad.received} is not a valid ${bad.expectedExtension.toUpperCase()} file.`, bad, 'INVALID_FILE_TYPE')
        : mk('file_types', 'passed', 'All file types are valid.')
    );
  }

  // 5 file_sizes
  if (!present.length) checks.push(none('file_sizes'));
  else {
    const big = present.find(({ f }) => f.size > MAX_FILE_BYTES);
    checks.push(
      big
        ? mk('file_sizes', 'failed', `${big.f.originalname} is larger than 10 MB.`,
            { requirementKey: big.r.key, sizeBytes: big.f.size, maxBytes: MAX_FILE_BYTES }, 'FILE_TOO_LARGE')
        : mk('file_sizes', 'passed', 'All files are within the size limit.')
    );
  }

  // 6 repository_accessible
  try {
    await getRepository(team.repo_owner, team.repo_name);
    checks.push(mk('repository_accessible', 'passed', 'Repository is reachable and public.'));
  } catch (err) {
    const code = err instanceof AppError && err.code === 'GITHUB_RATE_LIMITED' ? 'GITHUB_RATE_LIMITED' : 'REPOSITORY_UNREACHABLE';
    const msg = err instanceof AppError ? err.message : 'Repository not found, not reachable or not public.';
    checks.push(mk('repository_accessible', 'failed', msg, {}, code));
  }

  // 7 live_url (Phase 1: format only, never requests the URL)
  if (!needUrl) checks.push(mk('live_url', 'skipped', 'A live URL is not required for this milestone.'));
  else if (!liveUrl || !urlOk(liveUrl)) checks.push(mk('live_url', 'skipped', 'Skipped because the live URL is missing or invalid.'));
  else checks.push(mk('live_url', 'passed', 'Live URL format is valid.'));

  return checks;
}

// Throws 422 with the code of the first failed check and the full report in details; else returns the report.
export async function validateSubmission(ctx) {
  const raw = await runChecks(ctx);
  const checks = raw.map(({ code, ...c }) => c);
  const first = raw.find(failed);
  if (first) {
    throw new AppError(first.code || 'VALIDATION_ERROR', 422, 'Submission failed validation. Nothing was stored.', { checks });
  }
  return checks;
}