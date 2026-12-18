const instructorLabels = {
  not_submitted: 'Not submitted',
  submitted: 'Submitted',
  checked: 'Checked',
  ai_reviewed: 'AI reviewed',
  graded: 'Graded (approved)',
  published: 'Grade published',
};

const studentLabels = {
  not_submitted: 'Not submitted',
  submitted: 'Submitted',
  checked: 'Submitted',
  ai_reviewed: 'Submitted',
  graded: 'Submitted',
  published: 'Graded',
};

const gradeLabels = {
  none: 'No grade',
  draft: 'Draft',
  approved: 'Approved',
  published: 'Published',
};
const milestoneLabels = { draft: 'Draft', published: 'Published' };

const humanize = (value) => {
  const text = String(value ?? '')
    .replace(/_/g, ' ')
    .trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
};

// Submission status; role is 'student' or 'instructor'.
export function statusLabel(value, role) {
  const map = role === 'instructor' ? instructorLabels : studentLabels;
  return map[value] ?? humanize(value);
}

export const gradeStatusLabel = (value) => gradeLabels[value] ?? humanize(value);
export const milestoneStatusLabel = (value) => milestoneLabels[value] ?? humanize(value);
