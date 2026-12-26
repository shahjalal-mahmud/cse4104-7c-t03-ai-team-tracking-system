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
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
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
        {/* ... (আগের Team Card কোডটি এখানে অপরিবর্তিত থাকবে) ... */}
        <div className="relative z-10 p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-200/80">
              Your team
            </p>
            {isLeader && (
              <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white ring-1 ring-white/20">
                Team Leader
              </span>
            )}
          </div>
          <h2 id="team-heading" className="text-2xl font-semibold tracking-tight">
            {team.name}
          </h2>
          <dl className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Section</dt>
              <dd className="mt-1 text-base font-semibold">{team.section}</dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Project title</dt>
              <dd className="mt-1 text-base font-semibold">{team.projectTitle}</dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Members</dt>
              <dd className="mt-1 text-base font-semibold">{team.memberCount}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ===== Milestones list (same as before) ===== */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Milestones</h2>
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
             <li key={m.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
               {/* ... আপনার আগের milestone rendering লজিক ... */}
               <h3 className="text-lg font-semibold text-slate-900">{m.title}</h3>
               <p className="text-sm text-slate-500">Week {m.weekNumber} • {formatDate(m.deadline)}</p>
             </li>
          ))}
        </ul>
      )}
    </>
  );
}