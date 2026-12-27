import { Link } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Countdown from '../../components/milestone/Countdown.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { statusLabel } from '../../utils/statusLabels.js';

const NONE = { data: null, meta: null };

const linkButton =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-blue-600 ' +
  'px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition ' +
  'hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60';

const CalendarIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);

const ArrowIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

function SubmissionBadges({ submission }) {
  if (!submission) return <StatusBadge label="Not submitted" tone="gray" />;
  return (
    <>
      <StatusBadge
        label={statusLabel(submission.status, 'student')}
        tone={submission.status === 'published' ? 'green' : 'blue'}
      />
      {submission.isLate && <StatusBadge label="Late" tone="amber" />}
    </>
  );
}

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const {
    team,
    hasTeam,
    isLeader,
    loading: teamLoading,
    error: teamError,
    reload: reloadTeam,
  } = useMyTeam();
  const { data, loading, error, reload } = useApi(
    () => (hasTeam ? milestoneApi.list({ pageSize: 100 }) : Promise.resolve(NONE)),
    [hasTeam],
  );

  if (teamLoading) return <Spinner />;
  if (teamError) return <ErrorState message={getErrorMessage(teamError)} onRetry={reloadTeam} />;

  const firstName = user?.fullName?.split(' ')[0] || 'Student';

  if (!hasTeam) {
    return (
      <>
        <PageHeader
          title={`Welcome, ${firstName}`}
          subtitle="Your student dashboard"
        />
        <EmptyState
          title="You are not in a team yet."
          message="Create or join a team to unlock milestones, track contributions, and submit your coursework."
          action={
            <Link to="/team/create" className={linkButton}>
              Create your team
              <ArrowIcon className="h-4 w-4" />
            </Link>
          }
        />
      </>
    );
  }

  const milestones = [...(data ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);

  return (
    <>
      <PageHeader
        title={`Welcome, ${firstName}`}
        subtitle="Your student overview"
      />

      {/* ===== Team summary card ===== */}
      <section
        aria-labelledby="team-heading"
        className="relative mb-8 overflow-hidden rounded-2xl border border-slate-200
                   bg-linear-to-br from-[#0B1F3A] via-[#122c4f] to-[#0B1F3A]
                   text-white shadow-md"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -bottom-20 -left-12 h-48 w-48 rounded-full border border-white/8" />
          <div className="absolute right-10 top-10 h-24 w-24 rounded-3xl border border-white/8" />
        </div>

        <div className="relative z-10 p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-200/80">
              Your team
            </p>
            {isLeader && (
              <span className="inline-flex items-center rounded-full bg-white/10
                               px-2.5 py-0.5 text-xs font-medium text-white
                               ring-1 ring-white/20">
                Team Leader
              </span>
            )}
          </div>

          <h2 id="team-heading" className="text-2xl font-semibold tracking-tight">
            {team.name}
          </h2>

          <dl className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Section
              </dt>
              <dd className="mt-1 text-base font-semibold">{team.section}</dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Project title
              </dt>
              <dd className="mt-1 text-base font-semibold">{team.projectTitle}</dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Members
              </dt>
              <dd className="mt-1 text-base font-semibold">{team.memberCount}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ===== Milestones ===== */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Milestones</h2>
        {milestones.length > 0 && (
          <span className="text-xs font-medium text-slate-500">
            {milestones.length} published
          </span>
        )}
      </div>

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={getErrorMessage(error)} onRetry={reload} />
      ) : milestones.length === 0 ? (
        <EmptyState title="No milestones have been published yet." />
      ) : (
        <ul className="space-y-3">
          {milestones.map((m) => (
            <li
              key={m.id}
              className="group relative overflow-hidden rounded-2xl border border-slate-200
                         bg-white p-5 pl-6 transition hover:border-slate-300 hover:shadow-md"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1 bg-blue-600/80 transition group-hover:bg-blue-600"
              />

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-blue-50
                                     px-2.5 py-0.5 text-[11px] font-semibold
                                     uppercase tracking-wider text-blue-700
                                     ring-1 ring-blue-100">
                      Week {m.weekNumber}
                    </span>
                    <SubmissionBadges submission={m.mySubmission} />
                  </div>

                  <h3 className="mt-2 text-lg font-semibold text-slate-900">
                    {m.title}
                  </h3>

                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                    <CalendarIcon className="h-4 w-4 text-slate-400" />
                    <span className="font-medium text-slate-800">{formatDate(m.deadline)}</span>
                    <span className="text-slate-300">·</span>
                    <Countdown deadline={m.deadline} />
                  </p>
                </div>

                <Link
                  to={`/milestones/${m.id}`}
                  aria-label={`Open week ${m.weekNumber}: ${m.title}`}
                  className={linkButton}
                >
                  Open
                  <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}