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

const ChartIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
);

function ProgressRing({ value, size = 120, stroke = 10 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number(value || 0)));
  const offset = c - (pct / 100) * c;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke="#E2E8F0" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke="url(#ringGrad)" strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={offset}
              className="transition-all duration-700" />
      <defs>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function MyContribution({ me, period, teamName }) {
  if (!me) {
    return (
      <section className="mb-6 rounded-2xl border border-dashed border-slate-300
                          bg-slate-50/70 px-6 py-8 text-center">
        <p className="text-sm font-medium text-slate-600">
          No commits are counted for you in this period.
        </p>
      </section>
    );
  }

  const stats = [
    { label: 'Commits', value: num(me.commits) },
    { label: 'Active days', value: num(me.activeDays) },
    { label: 'Additions', value: num(me.additions) },
    { label: 'Deletions', value: num(me.deletions) },
    { label: 'Files changed', value: num(me.filesChanged) },
  ];

  return (
    <section
      aria-labelledby="mine"
      className="relative mb-6 overflow-hidden rounded-3xl border border-slate-200
                 bg-linear-to-br from-white via-blue-50/40 to-indigo-50/40 shadow-sm"
    >
      {/* Top accent */}
      <div className="h-1.5 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-blue-600" />

      {/* Decorative soft blobs behind the tiles for glass effect */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-16 top-10 h-40 w-40 rounded-full
                        bg-blue-300/30 blur-3xl" />
        <div className="absolute -bottom-16 left-1/3 h-40 w-40 rounded-full
                        bg-indigo-300/30 blur-3xl" />
      </div>

      <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[auto_1fr] lg:items-center">
        {/* Spotlight: share ring */}
        <div className="flex items-center gap-5">
          <div className="relative">
            <ProgressRing value={me.sharePercent} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tracking-tight text-[#0B1F3A]">
                {round1(me.sharePercent)}%
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Share
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-700">
              Your contribution
            </p>
            <h2 id="mine" className="mt-1 truncate text-xl font-bold text-[#0B1F3A]">
              {teamName}
            </h2>
            {period && (
              <p className="mt-1 text-xs text-slate-500">
                {period.start ? formatDate(period.start) : 'Start'} –{' '}
                {period.end ? formatDate(period.end) : 'Now'}
              </p>
            )}
          </div>
        </div>

        {/* Metrics grid — transparent glass tiles */}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map((s) => (
            <div
              key={s.label}
              className="group relative overflow-hidden rounded-xl border border-white/60
                         bg-white/40 p-3 backdrop-blur-md transition
                         hover:border-blue-200 hover:bg-white/70 hover:shadow-sm"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-6 h-16 w-16
                           rounded-full bg-linear-to-br from-blue-400 to-indigo-400
                           opacity-10 blur-xl transition group-hover:opacity-20"
              />
              <dt className="relative text-[11px] font-semibold uppercase tracking-wider
                             text-slate-500">
                {s.label}
              </dt>
              <dd className="relative mt-1.5 text-lg font-bold text-[#0B1F3A]">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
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
        {data?.team?.countedCommits > 0 ? (
          <>
            <MyContribution me={me} period={data.period} teamName={team.name} />
            <ContributionCharts metrics={data} emptyHint={hint} />
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70
                          px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center
                            rounded-2xl bg-blue-50 text-blue-600">
              <ChartIcon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#0B1F3A]">
              No commit data yet
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
              {hint || 'Sync your GitHub repository to start tracking contributions.'}
            </p>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Contribution" subtitle={team.name} />

      {/* Filter bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <Select
            className="w-full sm:max-w-md"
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

          {!metrics.loading && data?.team?.countedCommits > 0 && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full
                             bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700
                             ring-1 ring-blue-100">
              {num(data.team.countedCommits)} counted commits
            </span>
          )}
        </div>
      </div>

      {body}
    </div>
  );
}