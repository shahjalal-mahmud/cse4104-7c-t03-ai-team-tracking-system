export const required = (value, label = 'This field') =>
  String(value ?? '').trim() ? '' : `${label} is required.`;

export function validateFullName(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Full name is required.';
  if (v.length < 2 || v.length > 100) return 'Full name must be 2–100 characters.';
  return '';
}

export function validateStudentId(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Student ID is required.';
  if (!/^\d{11}$/.test(v)) return 'Student ID must be exactly 11 digits.';
  return '';
}

export function validateEmail(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Email is required.';
  if (v.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
    return 'Enter a valid email address.';
  return '';
}

export function validateGithubUsername(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'GitHub username is required.';
  if (v.length > 39) return 'GitHub username must be 1–39 characters.';
  if (!/^[A-Za-z0-9-]+$/.test(v)) return 'Use only letters, digits and hyphens.';
  if (v.startsWith('-')) return 'GitHub username cannot start with a hyphen.';
  return '';
}

export function validatePassword(value) {
  const v = String(value ?? '');
  if (!v) return 'Password is required.';
  if (v.length < 8 || v.length > 72) return 'Password must be 8–72 characters.';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v))
    return 'Password needs at least one letter and one digit.';
  return '';
}

export function validateConfirm(password, confirm) {
  if (!confirm) return 'Please confirm your password.';
  return password === confirm ? '' : 'Passwords do not match.';
}

// Form-level helpers: return an errors object containing only invalid fields.
export function validateRegisterField(name, v) {
  switch (name) {
    case 'fullName':
      return validateFullName(v.fullName);
    case 'studentId':
      return validateStudentId(v.studentId);
    case 'email':
      return validateEmail(v.email);
    case 'githubUsername':
      return validateGithubUsername(v.githubUsername);
    case 'password':
      return validatePassword(v.password);
    case 'confirmPassword':
      return validateConfirm(v.password, v.confirmPassword);
    case 'registrationCode':
      return required(v.registrationCode, 'Registration code');
    default:
      return '';
  }
}

const REGISTER_FIELDS = [
  'fullName',
  'studentId',
  'email',
  'githubUsername',
  'password',
  'confirmPassword',
  'registrationCode',
];

export function validateRegisterForm(values) {
  const errors = {};
  REGISTER_FIELDS.forEach((name) => {
    const msg = validateRegisterField(name, values);
    if (msg) errors[name] = msg;
  });
  return errors;
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  const emailMsg = required(email, 'Email');
  const passwordMsg = required(password, 'Password');
  if (emailMsg) errors.email = emailMsg;
  if (passwordMsg) errors.password = passwordMsg;
  return errors;
}

export function validateProjectTitle(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Project title is required.';
  if (v.length < 3 || v.length > 150) return 'Project title must be 3–150 characters.';
  return '';
}

export function validateProjectRole(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Project role is required.';
  if (v.length < 2 || v.length > 60) return 'Project role must be 2–60 characters.';
  return '';
}

const REPO_RE = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(\.git)?\/?$/;

export function validateRepositoryUrl(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Repository URL is required.';
  if (!REPO_RE.test(v)) return 'Use a link like https://github.com/owner/repository.';
  return '';
}

// Optional field: empty is valid.
export function validateLiveUrl(value) {
  const v = String(value ?? '').trim();
  if (!v) return '';
  if (v.length > 2000) return 'Live URL must be at most 2000 characters.';
  try {
    const url = new URL(v);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocol');
  } catch {
    return 'Enter a valid http or https URL.';
  }
  return '';
}

export function validateNotes(value) {
  return String(value ?? '').length > 2000 ? 'Notes must be at most 2000 characters.' : '';
}

export function validateWeek(value) {
  const n = Number(value);
  if (String(value ?? '').trim() === '') return 'Week number is required.';
  if (!Number.isInteger(n) || n < 1 || n > 14)
    return 'Week number must be a whole number from 1 to 14.';
  return '';
}

export function validateMilestoneTitle(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Title is required.';
  if (v.length < 3 || v.length > 150) return 'Title must be 3–150 characters.';
  return '';
}

export function validateMaxMarks(value) {
  if (String(value ?? '').trim() === '') return 'Max marks is required.';
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 'Max marks must be greater than 0.';
  return '';
}

export function validateFilenamePattern(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Filename pattern is required.';
  if (!/^[A-Za-z0-9_{}.-]+$/.test(v)) return 'Use only letters, digits, _ { } . and -.';
  if (/[{}]/.test(v.replace(/\{TEAM\}/g, ''))) return 'The only placeholder allowed is {TEAM}.';
  if (!/\.(pdf|docx)$/i.test(v)) return 'The pattern must end with .pdf or .docx.';
  return '';
}

export function validateDocKey(value) {
  const v = String(value ?? '').trim();
  if (!v) return 'Key is required.';
  if (!/^[a-z][a-z0-9_]{1,29}$/.test(v)) {
    return 'Key must be 2–30 characters: a lowercase letter first, then lowercase letters, digits or _.';
  }
  return '';
}

// Empty is allowed (draft grades); completeness is checked when approving.
export function validateScore(value, max) {
  const v = String(value ?? '').trim();
  if (!v) return '';
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return 'Enter a number with up to 2 decimals.';
  const n = Number(v);
  if (n < 0 || n > Number(max)) return `Score must be between 0 and ${max}.`;
  return '';
}

export function validateComment(value, requireMin = false) {
  const v = String(value ?? '').trim();
  if (v.length > 1000) return 'Comment must be at most 1000 characters.';
  if (requireMin && v.length < 10) return 'Comment must be at least 10 characters.';
  return '';
}
