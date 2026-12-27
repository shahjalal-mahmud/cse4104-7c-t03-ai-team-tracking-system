import StatusBadge from '../common/StatusBadge.jsx';
import { formatDate } from '../../utils/dates.js';
import { gradeStatusLabel } from '../../utils/statusLabels.js';

const TONES = { draft: 'gray', approved: 'blue', published: 'green' };

const ClockIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </svg>
);

const CheckCircleIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export default function GradeStatusBar({ grade }) {
  const status = grade?.status;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border
                    border-blue-100 bg-blue-50/60 px-3.5 py-2.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
        Grade status
      </span>

      <StatusBadge
        label={status ? gradeStatusLabel(status) : 'Not started'}
        tone={TONES[status] ?? 'gray'}
      />

      {grade?.updatedAt && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5
                         py-1 text-[11px] font-medium text-slate-600 ring-1
                         ring-slate-200">
          <ClockIcon className="h-3 w-3 text-slate-400" />
          Saved {formatDate(grade.updatedAt)}
        </span>
      )}

      {status === 'published' && grade.publishedAt && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5
                         py-1 text-[11px] font-medium text-emerald-700 ring-1
                         ring-emerald-200">
          <CheckCircleIcon className="h-3 w-3 text-emerald-500" />
          Published {formatDate(grade.publishedAt)}
        </span>
      )}
    </div>
  );
}