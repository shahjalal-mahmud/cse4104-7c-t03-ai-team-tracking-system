import { useState } from 'react';
import { githubApi } from '../../api/githubApi.js';
import { milestoneApi } from '../../api/milestoneApi.js';
import ContributionCharts from '../../components/charts/ContributionCharts.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Select from '../../components/common/Select.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';

const round1 = (n) => Math.round(Number(n || 0) * 10) / 10;
const num = (n) => Number(n || 0).toLocaleString('en-US');

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-slate-700">{label}</dt>
      <dd className="text-lg font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function MyContribution({ me }) {
  return (
    <section
      aria-labelledby="mine"
      className="mb-6 rounded border-2 border-blue-600 bg-blue-50 p-4"
    >
      <h2 id="mine" className="mb-3 text-xl font-semibold text-slate-900">
        Your contribution
      </h2>
      {me ? (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Commits" value={num(me.commits)} />
          <Stat label="Active days" value={num(me.activeDays)} />
          <Stat label="Share" value={`${round1(me.sharePercent)}%`} />
          <Stat label="Additions" value={num(me.additions)} />
          <Stat label="Deletions" value={num(me.deletions)} />
          <Stat label="Files changed" value={num(me.filesChanged)} />
        </dl>
      ) : (
        <p>No commits are counted for you in this period.</p>
      )}
    </section>
  );
}

export default function ContributionPage() {
  const { user } = useAuth();
  const { team, isLeader, loading: teamLoading } = useMyTeam();
  const [milestoneId, setMilestoneId] = useState('');
  const ms = useApi(() => milestoneApi.list({ pageSize: 100 }), []);
  const metrics = useApi(
    () => githubApi.getMetrics(team.id, milestoneId || undefined),
    [team?.id, milestoneId],
  );

  if (teamLoading && !team) return <Spinner />;
  if (!team) return null;
  if (ms.error) return <ErrorState message={getErrorMessage(ms.error)} onRetry={ms.reload} />;

  const noData = metrics.error?.code === 'NO_COMMIT_DATA';
  const data = noData ? null : metrics.data;
  const milestones = [...(ms.data ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);
  const me = data?.members?.find((m) => m.userId === user?.id);
  const hint = isLeader ? 'Use "Sync now" on the Team page to load the latest commits.' : undefined;

  let body;
  if (metrics.error && !noData) {
    body = <ErrorState message={getErrorMessage(metrics.error)} onRetry={metrics.reload} />;
  } else if (metrics.loading && !data && !noData) {
    body = <Spinner />;
  } else {
    body = (
      <>
        {metrics.loading && <Spinner label="Updating…" />}
        {data?.team?.countedCommits > 0 && (
          <>
            <p className="mb-4">
              Period:{' '}
              <strong>
                {data.period?.start ? formatDate(data.period.start) : 'Start'} –{' '}
                {data.period?.end ? formatDate(data.period.end) : 'Now'}
              </strong>
            </p>
            <MyContribution me={me} />
          </>
        )}
        <ContributionCharts metrics={data} emptyHint={hint} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Contribution" subtitle={team.name} />
      <Select
        className="mb-6 max-w-md"
        label="Period"
        value={milestoneId}
        onChange={(e) => setMilestoneId(e.target.value)}
      >
        <option value="">All time</option>
        {milestones.map((m) => (
          <option key={m.id} value={m.id}>
            Week {m.weekNumber}: {m.title}
          </option>
        ))}
      </Select>
      {body}
    </>
  );
}
