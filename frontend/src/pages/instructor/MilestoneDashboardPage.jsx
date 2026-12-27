import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import DataTable from '../../components/common/DataTable.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { gradeStatusLabel, statusLabel } from '../../utils/statusLabels.js';

const PAGE_SIZE = 20;

/* ---------- Icons ---------- */
const ArrowLeftIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M19 12H5M11 18l-6-6 6-6" />
  </svg>
);

const ArrowRightIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const SparkIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
  </svg>
);

const UsersIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const CheckCircleIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const ClockIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </svg>
);

const GradeIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 20V10M18 20V4M6 20v-4" />
  </svg>
);

/* ---------- Styles ---------- */
const linkClass =
  'font-semibold text-blue-700 transition hover:text-blue-600 hover:underline';

const reviewLink =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full ' +
  'border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-semibold ' +
  'text-blue-700 shadow-sm transition ' +
  'hover:border-blue-600 hover:bg-blue-600 hover:text-white ' +
  'active:border-blue-700 active:bg-blue-700 active:text-white ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60';

const SUBMISSION_TONE = { not_submitted: 'gray', published: 'green' };

const columns = [
  {
    key: 'teamName',
    header: 'Team',
    render: (r) => (
      <Link to={`/instructor/teams/${r.teamId}`} className={linkClass}>
        {r.teamName}
      </Link>
    ),
  },
  { key: 'section', header: 'Section' },
  { key: 'leader', header: 'Leader', render: (r) => r.leader?.fullName ?? '—' },
  {
    key: 'submissionStatus',
    header: 'Submission',
    render: (r) => {
      const status = r.submissionId ? r.submissionStatus : 'not_submitted';
      return (
        <div className="flex flex-wrap gap-1">
          <StatusBadge
            label={statusLabel(status, 'instructor')}
            tone={SUBMISSION_TONE[status] ?? 'blue'}
          />
          {r.isLate && <StatusBadge label="Late" tone="amber" />}
        </div>
      );
    },
  },
  {
    key: 'gradeStatus',
    header: 'Grade',
    render: (r) =>
      r.gradeStatus && r.gradeStatus !== 'none' ? (
        <StatusBadge
          label={gradeStatusLabel(r.gradeStatus)}
          tone={
            r.gradeStatus === 'published'
              ? 'green'
              : r.gradeStatus === 'approved'
                ? 'blue'
                : 'gray'
          }
        />
      ) : (
        <span className="text-slate-400">–</span>
      ),
  },
  {
    key: 'lastSyncAt',
    header: 'Last sync',
    render: (r) =>
      r.lastSyncAt ? formatDate(r.lastSyncAt) : (
        <span className="text-slate-400">Never</span>
      ),
  },
  {
    key: 'actions',
    header: 'Actions',
    render: (r) =>
      r.submissionId ? (
        <Link
          to={`/instructor/submissions/${r.submissionId}`}
          aria-label={`Review submission of ${r.teamName}`}
          className={reviewLink}
        >
          Review
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      ) : (
        <span className="text-xs text-slate-400">—</span>
      ),
  },
];

/* ---------- Stat card ---------- */
function StatCard({ label, value, icon: Icon, accent = 'blue' }) {
  const accents = {
    blue: {
      iconBg: 'from-blue-500 to-indigo-500',
      bg: 'from-blue-50/50 via-white to-white',
      ring: 'hover:border-blue-300',
    },
    green: {
      iconBg: 'from-emerald-500 to-teal-500',
      bg: 'from-emerald-50/50 via-white to-white',
      ring: 'hover:border-emerald-300',
    },
    slate: {
      iconBg: 'from-slate-600 to-slate-800',
      bg: 'from-slate-50/50 via-white to-white',
      ring: 'hover:border-slate-300',
    },
    amber: {
      iconBg: 'from-amber-500 to-orange-500',
      bg: 'from-amber-50/50 via-white to-white',
      ring: 'hover:border-amber-300',
    },
  };
  const style = accents[accent] || accents.blue;

  return (
    <div className={`group relative overflow-hidden rounded-2xl border border-slate-200
                     bg-linear-to-br ${style.bg} p-4 shadow-sm transition-all
                     duration-200 hover:-translate-y-0.5 hover:shadow-md ${style.ring}`}>
      <div className="relative flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl
                          bg-linear-to-br ${style.iconBg} text-white shadow-sm`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#0B1F3A]">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function MilestoneDashboardPage() {
  const { milestoneId } = useParams();
  const [page, setPage] = useState(1);
  const ms = useApi(() => milestoneApi.get(milestoneId), [milestoneId]);
  const dash = useApi(
    () => milestoneApi.dashboard(milestoneId, { page, pageSize: PAGE_SIZE }),
    [milestoneId, page],
  );

  const back = (
    <Link
      to="/instructor/milestones"
      className="inline-flex items-center gap-1.5 text-xs font-semibold
                 text-blue-200/80 transition hover:text-white"
    >
      <ArrowLeftIcon className="h-3.5 w-3.5" />
      Back to milestones
    </Link>
  );

  if (ms.error) {
    return (
      <div className="space-y-4">
        <Link
          to="/instructor/milestones"
          className="inline-flex items-center gap-1.5 text-sm font-semibold
                     text-blue-700 hover:underline"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to milestones
        </Link>
        <ErrorState message={getErrorMessage(ms.error)} onRetry={ms.reload} />
      </div>
    );
  }
  if (!ms.data) return <Spinner />;

  const rows = dash.data ?? [];
  const totalTeams = dash.meta?.total ?? rows.length;
  const submittedCount = rows.filter((r) => r.submissionId).length;
  const gradedCount = rows.filter(
    (r) => r.gradeStatus && r.gradeStatus !== 'none',
  ).length;
  const pendingReview = rows.filter(
    (r) => r.submissionId && (!r.gradeStatus || r.gradeStatus === 'none'),
  ).length;

  let body;
  if (dash.error) {
    body = <ErrorState message={getErrorMessage(dash.error)} onRetry={dash.reload} />;
  } else if (dash.loading && !dash.data) {
    body = <Spinner />;
  } else if (rows.length === 0) {
    body = <EmptyState title="No teams yet." />;
  } else {
    body = (
      <>
        <DataTable
          caption="Submission status by team"
          columns={columns}
          rows={rows}
          rowKey="teamId"
        />
        {dash.loading && <Spinner label="Updating…" />}
      </>
    );
  }

  return (
    <div className="space-y-6">
      {/* ===== Hero band ===== */}
      <section className="relative overflow-hidden rounded-3xl
                          bg-linear-to-br from-[#0B1F3A] via-[#122c4f] to-[#0B1F3A]
                          p-6 text-white shadow-xl sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -bottom-24 -left-16 h-48 w-48 rounded-full border border-white/8" />
          <div className="absolute right-16 top-8 h-20 w-20 rounded-2xl border border-white/8 rotate-12" />
        </div>

        <div className="relative z-10">
          {back}

          <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold uppercase
                          tracking-widest text-blue-200/80">
            <SparkIcon className="h-3.5 w-3.5" />
            Milestone dashboard
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            {ms.data.title}
          </h1>
          <p className="mt-2 text-sm text-blue-100/70">
            Week {ms.data.weekNumber} · Deadline {formatDate(ms.data.deadline)}
          </p>
        </div>
      </section>

      {/* ===== Summary stats ===== */}
      {rows.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Teams" value={totalTeams} icon={UsersIcon} accent="blue" />
          <StatCard
            label="Submitted"
            value={submittedCount}
            icon={CheckCircleIcon}
            accent="green"
          />
          <StatCard
            label="Pending review"
            value={pendingReview}
            icon={ClockIcon}
            accent="amber"
          />
          <StatCard
            label="Graded"
            value={gradedCount}
            icon={GradeIcon}
            accent="slate"
          />
        </div>
      )}

      {/* ===== Table card ===== */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100
                        bg-linear-to-r from-slate-50/80 to-white px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl
                             bg-linear-to-br from-blue-500 to-indigo-500 text-white shadow-sm">
              <UsersIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A]">Teams</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Submission and grading status per team
              </p>
            </div>
          </div>
          {totalTeams > 0 && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold
                             text-blue-700 ring-1 ring-blue-100">
              {totalTeams} total
            </span>
          )}
        </div>

        <div className="p-4 sm:p-6">{body}</div>

        {dash.meta && rows.length > 0 && (
          <div className="border-t border-slate-100 px-4 py-3 sm:px-6">
            <Pagination meta={dash.meta} onPageChange={setPage} />
          </div>
        )}
      </section>
    </div>
  );
}