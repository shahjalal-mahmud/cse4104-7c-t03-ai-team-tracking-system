const NO_PERMISSION = 'You do not have permission to do this.';
const GENERIC = 'Something went wrong. Please try again.';

const messages = {
  INVALID_CREDENTIALS: 'Email or password is incorrect.',
  UNAUTHENTICATED: 'Your session has expired. Please log in again.',
  FORBIDDEN: NO_PERMISSION,
  NOT_TEAM_MEMBER: NO_PERMISSION,
  NOT_TEAM_LEADER: NO_PERMISSION,
  NETWORK_ERROR: 'Cannot reach the server. Please try again.',
  ALREADY_IN_TEAM: 'This student is already in a team.',
  TEAM_FULL: 'The team already has the maximum number of members.',
  STUDENT_NOT_FOUND: 'No student found with this ID.',
  REPOSITORY_UNREACHABLE: 'The repository was not found or is private. It must be public.',
  REPOSITORY_IN_USE: 'Another team already uses this repository.',
  GITHUB_RATE_LIMITED: 'GitHub is busy. Please try again in a few minutes.',
  SYNC_COOLDOWN: 'Please wait before syncing again.',
  SYNC_IN_PROGRESS: 'A sync is already running.',
  SUBMISSION_EXISTS: 'This milestone was already submitted.',
  MILESTONE_LOCKED: 'This milestone has submissions, so this change is not allowed.',
  MILESTONE_WEEK_TAKEN: 'This week number is already used.',
  RUBRIC_TOTAL_MISMATCH: 'Rubric total must equal max marks.',
  GRADE_INCOMPLETE: 'Every criterion needs a score and feedback of at least 10 characters.',
  GRADE_PUBLISHED: 'A published grade cannot be edited. Unpublish it first.',
  TEAM_TOO_SMALL: 'Your team does not have enough members to submit.',
  REPOSITORY_LOCKED: 'The repository cannot be changed.',
  NO_COMMIT_DATA: 'There are no counted commits in this period. Sync the repository first.',
  AI_REVIEW_IN_PROGRESS: 'An AI review is already running for this submission.',
  RATE_LIMITED: 'You can request at most 10 AI reviews per hour. Please try later.',
  AI_UNAVAILABLE: 'The AI service is not available right now. Please try again.',
  AI_INVALID_OUTPUT: 'The AI answer could not be read. Please try again.',
  INTERRUPTED: 'The server restarted before the review finished. Please try again.',
  INTERNAL_ERROR: GENERIC,
};

export function getErrorMessage(err) {
  return messages[err?.code] ?? err?.message ?? GENERIC;
}

export function getFieldErrors(err) {
  const fields = err?.details?.fields;
  return fields && typeof fields === 'object' ? fields : {};
}