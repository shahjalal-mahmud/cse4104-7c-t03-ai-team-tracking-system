import { Link, useParams } from 'react-router-dom';
import { githubApi } from '../../api/githubApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import { teamApi } from '../../api/teamApi.js';
import ContributionCharts from '../../components/charts/ContributionCharts.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import SyncStatus from '../../components/github/SyncStatus.jsx';
import MemberList from '../../components/team/MemberList.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { statusLabel } from '../../utils/statusLabels.js';

const linkClass = 'font-medium text-blue-700 underline';
const reviewLink =
  'inline-flex min-h-11 items-center justify-center rounded border border-slate-300 bg-white px-4 py-2 font-medium text-slate-800 hover:bg-slate-50';

const submissionColumns = [
  {
    key: 'milestone',
    header: 'Milestone',
    render: (s) => `Week ${s.milestone?.weekNumber}: ${s.milestone?.title}`,
  },
  {
    key: 'status',
    header: 'Status',
    render: (s) => (
      <div className="flex flex-wrap gap-1">
        <StatusBadge
          label={statusLabel(s.status, 'instructor')}
          tone={s.status === 'published' ? 'green' : 'blue'}
        />
        {s.isLate && <StatusBadge label="Late" tone="amber" />}
      </div>
    ),
  },
  { key: 'submittedAt', header: 'Submitted at', render: (s) => formatDate(s.submittedAt) },
  {
    key: 'actions',
    header: 'Actions',
    render: (s) => (
      <Link
        to={`/instructor/submissions/${s.id}`}
        aria-label={`Review week ${s.milestone?.weekNumber} submission`}
        className={reviewLink}
      >
        Review
      </Link>
    ),
  },
];

export default function TeamDetailPage() {
  const { teamId } = useParams();
  const team = useApi(() => teamApi.get(teamId), [teamId]);
  const subs = useApi(() => submissionApi.listForTeam(teamId, { pageSize: 100 }), [teamId]);
  const metrics = useApi(() => githubApi.getMetrics(teamId), [teamId]);

  const back = (
    <Link to="/instructor/teams" className={`${linkClass} mb-3 inline-block min-h-11 py-2`}>
      ← Back to teams
    </Link>
  );

  if (team.error) {
    return (
      <>
        {back}
        <ErrorState message={getErrorMessage(team.error)} onRetry={team.reload} />
      </>
    );
  }
  const t = team.data;
  if (!t || t.id !== teamId) return <Spinner />;

  const subRaw = subs.data;
  const submissions = Array.isArray(subRaw) ? subRaw : (subRaw?.items ?? []);
  const noData = metrics.error?.code === 'NO_COMMIT_DATA';

  let submissionsBody;
  if (subs.error) {
    submissionsBody = <ErrorState message={getErrorMessage(subs.error)} onRetry={subs.reload} />;
  } else if (subs.loading && !subRaw) {
    submissionsBody = <Spinner />;
  } else {
    submissionsBody = (
      <DataTable
        caption="Submissions"
        columns={submissionColumns}
        rows={submissions}
        rowKey="id"
        emptyMessage="This team has not submitted anything yet."
      />
    );
  }

  let metricsBody;
  if (metrics.error && !noData) {
    metricsBody = <ErrorState message={getErrorMessage(metrics.error)} onRetry={metrics.reload} />;
  } else if (metrics.loading && !metrics.data && !noData) {
    metricsBody = <Spinner />;
  } else {
    metricsBody = (
      <ContributionCharts
        metrics={noData ? null : metrics.data}
        emptyHint='Use "Sync now" in the GitHub sync section above to load commits.'
      />
    );
  }

  return (
    <>
      {back}
      <PageHeader title={t.name} subtitle="Read-only team view" />

      <section aria-labelledby="details" className="mb-8 rounded border border-slate-200 p-4">
        <h2 id="details" className="sr-only">
          Team details
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-600">Section</dt>
            <dd className="font-medium">{t.section}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Project title</dt>
            <dd className="font-medium">{t.projectTitle}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm text-slate-600">Repository</dt>
            <dd>
              <a
                href={t.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all font-medium text-blue-700 underline"
              >
                {t.repositoryUrl}
              </a>{' '}
              <span className="text-sm text-slate-600">(opens GitHub in a new tab)</span>
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="members" className="mb-8">
        <h2 id="members" className="mb-3 text-xl font-semibold text-slate-900">
          Members
        </h2>
        <MemberList members={t.members} teamId={t.id} />
      </section>

      <section aria-labelledby="github" className="mb-8">
        <h2 id="github" className="mb-3 text-xl font-semibold text-slate-900">
          GitHub sync
        </h2>
        <SyncStatus teamId={t.id} canSync />
      </section>

      <section aria-labelledby="subs" className="mb-8">
        <h2 id="subs" className="mb-3 text-xl font-semibold text-slate-900">
          Submissions
        </h2>
        {submissionsBody}
      </section>

      <section aria-labelledby="contribution">
        <h2 id="contribution" className="mb-3 text-xl font-semibold text-slate-900">
          All-time contribution
        </h2>
        {metricsBody}
      </section>
    </>
  );
}
