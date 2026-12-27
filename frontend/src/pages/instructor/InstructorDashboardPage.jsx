import { Link } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import DataTable from '../../components/common/DataTable.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { milestoneStatusLabel } from '../../utils/statusLabels.js';

const SparkIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
  </svg>
);

const MilestoneIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <line x1="4" y1="22" x2="4" y2="15" />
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

const StudentIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22 10 12 5 2 10l10 5 10-5Z" />
    <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
  </svg>
);

const ArrowIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const dashLink =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl ' +
  'border border-blue-600 bg-white px-4 py-1.5 text-xs font-semibold ' +
  'text-blue-700 shadow-sm transition ' +
  'hover:border-blue-700 hover:bg-blue-700 hover:text-white ' +
  'active:border-blue-800 active:bg-blue-800 active:text-white ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60';

const quickCards = [
  {
    to: '/instructor/milestones',
    label: 'Milestones',
    hint: 'Create, publish and manage weeks',
    icon: MilestoneIcon,
    accent: 'from-blue-500 to-indigo-500',
  },
  {
    to: '/instructor/teams',
    label: 'Teams',
    hint: 'Browse teams and contributions',
    icon: UsersIcon,
    accent: 'from-emerald-500 to-teal-500',
  },
  {
    to: '/instructor/students',
    label: 'Students',
    hint: 'Reset student passwords',
    icon: StudentIcon,
    accent: 'from-amber-500 to-orange-500',
  },
];

const columns = [
  { key: 'weekNumber', header: 'Week' },
  { key: 'title', header: 'Title' },
  { key: 'deadline', header: 'Deadline', render: (m) => formatDate(m.deadline) },
  {
    key: 'status',
    header: 'Status',
    render: (m) => (
      <StatusBadge
        label={milestoneStatusLabel(m.status)}
        tone={m.status === 'published' ? 'green' : 'gray'}
      />
    ),
  },
  {
    key: 'actions',
    header: 'Actions',
    render: (m) => (
      <Link
        to={`/instructor/milestones/${m.id}/dashboard`}
        aria-label={`Open dashboard for week ${m.weekNumber}: ${m.title}`}
        className={dashLink}
      >
        Open dashboard
        <ArrowIcon className="h-3.5 w-3.5" />
      </Link>
    ),
  },
];

function QuickCard({ to, label, hint, icon: Icon, accent }) {
  return (
    <Link
      to={to}
      className="group relative overflow-hidden rounded-2xl border border-slate-200
                 bg-white p-5 shadow-sm transition
                 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md
                 active:border-blue-600 active:bg-blue-50
                 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60"
    >
      <div className={`absolute -right-8 -top-8 h-24 w-24 rounded-full
                       bg-linear-to-br ${accent} opacity-10 blur-2xl
                       transition group-hover:opacity-25 group-active:opacity-30`} />
      <div className="relative flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center
                          rounded-xl bg-linear-to-br ${accent} text-white shadow-sm`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#0B1F3A]">{label}</p>
          <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
        </div>
      </div>
      <div className="relative mt-4 flex items-center justify-end text-xs font-semibold
                      text-blue-800 transition group-hover:text-blue-600
                      group-active:text-blue-800">
        Open
        <ArrowIcon className="ml-1 h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}

export default function InstructorDashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => milestoneApi.list({ pageSize: 100 }), []);
  const milestones = [...(data ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);

  const firstName = user?.fullName?.split(' ')[0] || 'Instructor';

  let body;
  if (error) {
    body = <ErrorState message={getErrorMessage(error)} onRetry={reload} />;
  } else if (loading && !data) {
    body = <Spinner />;
  } else if (milestones.length === 0) {
    body = (
      <EmptyState
        title="No milestones yet."
        message="Create the first milestone for your students."
        action={
          <Link
            to="/instructor/milestones/new"
            className="inline-flex min-h-11 items-center justify-center gap-2
                       rounded-full bg-blue-800 px-6 py-2.5 text-sm font-semibold
                       text-white shadow-sm transition hover:bg-blue-500
                       active:bg-blue-700 focus:outline-none
                       focus-visible:ring-2 focus-visible:ring-blue-400/60"
          >
            New milestone
            <ArrowIcon className="h-4 w-4" />
          </Link>
        }
      />
    );
  } else {
    body = <DataTable caption="Milestones" columns={columns} rows={milestones} rowKey="id" />;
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
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase
                          tracking-widest text-blue-200/80">
            <SparkIcon className="h-3.5 w-3.5" />
            Instructor workspace
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome, {firstName}
          </h1>
          <p className="mt-2 text-sm text-blue-100/70">
            Course overview · {milestones.length} milestone{milestones.length === 1 ? '' : 's'}
          </p>
        </div>
      </section>

      {/* ===== Quick link cards ===== */}
      <nav aria-label="Quick links" className="grid gap-4 sm:grid-cols-3">
        {quickCards.map((card) => (
          <QuickCard key={card.to} {...card} />
        ))}
      </nav>

      {/* ===== Milestones section ===== */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100
                        px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-[#0B1F3A]">Milestones</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              All weeks and their publish status
            </p>
          </div>
          {milestones.length > 0 && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold
                             text-blue-800 ring-1 ring-blue-800">
              {milestones.length} total
            </span>
          )}
        </div>
        <div className="p-4 sm:p-6">{body}</div>
      </section>
    </div>
  );
}