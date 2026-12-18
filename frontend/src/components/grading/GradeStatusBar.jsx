import StatusBadge from '../common/StatusBadge.jsx';
import { formatDate } from '../../utils/dates.js';
import { gradeStatusLabel } from '../../utils/statusLabels.js';

const TONES = { draft: 'gray', approved: 'blue', published: 'green' };

export default function GradeStatusBar({ grade }) {
  const status = grade?.status;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="font-medium text-slate-900">Grade status:</span>
      <StatusBadge
        label={status ? gradeStatusLabel(status) : 'Not started'}
        tone={TONES[status] ?? 'gray'}
      />
      {grade?.updatedAt && (
        <span className="text-sm text-slate-600">Last saved: {formatDate(grade.updatedAt)}</span>
      )}
      {status === 'published' && grade.publishedAt && (
        <span className="text-sm text-slate-600">Published: {formatDate(grade.publishedAt)}</span>
      )}
    </div>
  );
}
