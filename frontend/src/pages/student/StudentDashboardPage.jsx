import { Link } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Countdown from '../../components/milestone/Countdown.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { statusLabel } from '../../utils/statusLabels.js';

const NONE = { data: null, meta: null };
const linkButton =
  'inline-flex min-h-11 items-center justify-center rounded border border-blue-700 bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800';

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

  if (!hasTeam) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <EmptyState
          title="You are not in a team yet."
          message="Create your team to see milestones and submit work."
          action={
            <Link to="/team/create" className={linkButton}>
              Create your team
            </Link>
          }
        />
      </>
    );
  }

  const milestones = [...(data ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);

  return (
    <>
      <PageHeader title="Dashboard" />

      <section aria-labelledby="team-heading" className="mb-8 rounded border border-slate-200 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 id="team-heading" className="text-xl font-semibold text-slate-900">
            {team.name}
          </h2>
          {isLeader && <StatusBadge label="Team Leader" tone="blue" />}
        </div>
        <dl className="grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-slate-600">Section</dt>
            <dd className="font-medium">{team.section}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Project title</dt>
            <dd className="font-medium">{team.projectTitle}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Members</dt>
            <dd className="font-medium">{team.memberCount}</dd>
          </div>
        </dl>
      </section>

      <h2 className="mb-3 text-xl font-semibold text-slate-900">Milestones</h2>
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
              className="flex flex-col gap-3 rounded border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm text-slate-600">Week {m.weekNumber}</p>
                <h3 className="text-lg font-semibold text-slate-900">{m.title}</h3>
                <p className="mt-1">
                  Deadline: {formatDate(m.deadline)} (<Countdown deadline={m.deadline} />)
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <SubmissionBadges submission={m.mySubmission} />
                </div>
              </div>
              <Link
                to={`/milestones/${m.id}`}
                aria-label={`Open week ${m.weekNumber}: ${m.title}`}
                className={linkButton}
              >
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
