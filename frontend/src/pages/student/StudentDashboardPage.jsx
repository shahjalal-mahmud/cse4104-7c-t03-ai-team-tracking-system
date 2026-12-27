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

const buttonBase =
  'inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border px-5 text-sm font-semibold';
const primaryButton = `${buttonBase} border-accent bg-accent text-white hover:bg-accent-hover`;
const outlineButton = `${buttonBase} border-slate-300 bg-white text-ink hover:border-ink hover:bg-paper`;

function SubmissionBadges({ submission, overdue }) {
  if (!submission) {
    return <StatusBadge label="Not submitted" tone={overdue ? 'amber' : 'gray'} />;
  }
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

/* Progress ring drawn for the dark hero; value is 0 to 1 */
function ProgressRing({ value }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const percent = Math.round(value * 100);
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`${percent} percent submitted`}
      className="h-24 w-24 shrink-0">
      <circle cx="50" cy="50" r={r} fill="none" strokeWidth="7" className="stroke-white/15" />
      {value > 0 && (
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 50 50)"
          className="stroke-accent-light" />
      )}
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
        className="fill-white text-2xl font-semibold">
        {percent}%
      </text>
    </svg>
  );
}

function ProjectHero({ firstName, team, isLeader, milestones, next }) {
  const done = milestones.filter((m) => m.mySubmission).length;
  const hasMilestones = milestones.length > 0;

  return (
    <section aria-labelledby="project-heading"
      className="mb-10 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="bg-ink text-white">
        <div aria-hidden="true" className="h-1 bg-accent-light" />
        <div className="flex flex-col gap-6 px-5 py-7 sm:px-8 sm:py-9 @2xl:flex-row @2xl:items-center @2xl:justify-between">
          <div className="min-w-0">
            <p className="text-lg text-accent-light">Welcome, {firstName}</p>
            <h1 id="project-heading"
              className="mt-1 wrap-break-word text-2xl font-semibold leading-tight sm:text-3xl">
              {team.projectTitle}
            </h1>
            <p className="mt-1 wrap-break-word text-base text-slate-300">{team.name}</p>
          </div>
          {hasMilestones && (
            <div className="flex items-center gap-4 @2xl:flex-col @2xl:gap-2 @2xl:text-center">
              <ProgressRing value={done / milestones.length} />
              <p className="text-slate-300">{done} of {milestones.length} submitted</p>
            </div>
          )}
        </div>

        <dl className="grid grid-cols-3 divide-x divide-white/15 border-t border-white/15">
          {[
            ['Section', team.section],
            ['Members', team.memberCount],
            ['Your role', isLeader ? 'Team leader' : 'Member'],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 px-4 py-3 sm:px-8">
              <dt className="text-sm text-slate-400">{label}</dt>
              <dd className="wrap-break-word text-lg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {hasMilestones && (
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          {next ? (
            <>
              <div className="min-w-0 border-l-4 border-accent pl-4">
                <p className="text-accent">Next deadline, week {next.weekNumber}</p>
                <p className="wrap-break-word text-xl font-semibold text-ink">{next.title}</p>
                <div className="flex flex-wrap gap-x-4 text-slate-600">
                  <span>{formatDate(next.deadline)}</span>
                  <Countdown deadline={next.deadline} />
                </div>
              </div>
              <Link to={`/milestones/${next.id}`} className={primaryButton}>
                Open milestone
              </Link>
            </>
          ) : (
            <p className="text-xl text-slate-600">No upcoming deadlines.</p>
          )}
        </div>
      )}
    </section>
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
        <PageHeader title={`Welcome, ${firstName}`} subtitle="Your student dashboard" />
        <EmptyState
          title="You are not in a team yet."
          message="Create or join a team to unlock milestones, track contributions, and submit your coursework."
          action={<Link to="/team/create" className={primaryButton}>Create your team</Link>}
        />
      </>
    );
  }

  const milestones = [...(data ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);
  const now = new Date();
  const upcoming = milestones
    .filter((m) => new Date(m.deadline) > now)
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  const next = upcoming.find((m) => !m.mySubmission) ?? upcoming[0];

  return (
    <div className="@container">
      <ProjectHero
        firstName={firstName}
        team={team}
        isLeader={isLeader}
        milestones={milestones}
        next={next}
      />

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={getErrorMessage(error)} onRetry={reload} />
      ) : milestones.length === 0 ? (
        <EmptyState title="No milestones have been published yet." />
      ) : (
        <>
          <div className="mb-5 flex items-center gap-4">
            <h2 className="text-2xl font-semibold text-ink">Course timeline</h2>
            <div aria-hidden="true" className="h-px flex-1 bg-slate-300" />
          </div>

          <ol>
            {milestones.map((m) => {
              const isNext = m.id === next?.id;
              return (
                <li key={m.id} className="group flex gap-3 sm:gap-5">
                  <div className="flex flex-col items-center">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2
                                  text-base font-semibold ${
                                    m.mySubmission
                                      ? 'border-ink bg-ink text-white'
                                      : isNext
                                        ? 'border-accent bg-accent text-white'
                                        : 'border-slate-400 bg-white text-ink'
                                  }`}
                    >
                      <span className="sr-only">Week </span>
                      {m.weekNumber}
                    </span>
                    <span aria-hidden="true" className="w-0.5 flex-1 bg-slate-300 group-last:hidden" />
                  </div>

                  <div
                    className={`mb-4 flex min-w-0 flex-1 flex-col gap-4 rounded-xl border bg-white p-4 sm:p-5
                                @2xl:flex-row @2xl:items-center @2xl:justify-between ${
                                  isNext ? 'border-accent shadow-md' : 'border-slate-200'
                                }`}
                  >
                    <div className="min-w-0">
                      <h3 className="wrap-break-word text-xl font-semibold leading-snug text-ink">
                        {m.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-slate-600">
                        <span>Due {formatDate(m.deadline)}</span>
                        <Countdown deadline={m.deadline} />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <SubmissionBadges
                          submission={m.mySubmission}
                          overdue={new Date(m.deadline) < now}
                        />
                      </div>
                    </div>
                    <Link
                      to={`/milestones/${m.id}`}
                      aria-label={`Open week ${m.weekNumber}: ${m.title}`}
                      className={outlineButton}
                    >
                      Open
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}