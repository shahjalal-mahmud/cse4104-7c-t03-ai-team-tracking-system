import { Link, useParams } from 'react-router-dom';
import { githubApi } from '../../api/githubApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import { teamApi } from '../../api/teamApi.js';
import ContributionCharts from '../../components/charts/ContributionCharts.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import SyncStatus from '../../components/github/SyncStatus.jsx';
import MemberList from '../../components/team/MemberList.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { statusLabel } from '../../utils/statusLabels.js';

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

const SectionIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3 2 8l10 5 10-5-10-5Z" />
    <path d="M2 14l10 5 10-5" />
  </svg>
);

const ProjectIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
  </svg>
);

const ExternalLinkIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
  </svg>
);

const GithubIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.09.66-.22.66-.48
             0-.24-.01-.87-.01-1.7-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47
             -.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83
             .09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68
             -.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02.8-.22 1.65-.33 2.5-.33
             .85 0 1.7.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64
             .64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.93.36.31.68.92.68 1.85
             0 1.34-.01 2.42-.01 2.75 0 .27.16.58.67.48A10.01 10.01 0 0 0 22 12
             c0-5.52-4.48-10-10-10z" />
  </svg>
);

const SubmissionIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6" />
    <path d="m9 15 2 2 4-4" />
  </svg>
);

const ChartIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
);

/* ---------- Styles ---------- */
const reviewLink =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full ' +
  'border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-semibold ' +
  'text-blue-700 shadow-sm transition ' +
  'hover:border-blue-600 hover:bg-blue-600 hover:text-white ' +
  'active:border-blue-700 active:bg-blue-700 active:text-white ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60';

const submissionColumns = [
  {
    key: 'milestone',
    header: 'Milestone',
    render: (s) => (
      <span className="font-medium text-[#0B1F3A]">
        Week {s.milestone?.weekNumber}: {s.milestone?.title}
      </span>
    ),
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
  {
    key: 'submittedAt',
    header: 'Submitted at',
    render: (s) => formatDate(s.submittedAt),
  },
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
        <ArrowRightIcon className="h-3.5 w-3.5" />
      </Link>
    ),
  },
];

/* ---------- Section card ---------- */
function SectionCard({ icon: Icon, title, subtitle, accent = 'blue', children }) {
  const accents = {
    blue: 'from-blue-500 to-indigo-500',
    emerald: 'from-emerald-500 to-teal-500',
    amber: 'from-amber-500 to-orange-500',
    slate: 'from-slate-600 to-slate-800',
  };
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100
                      bg-linear-to-r from-slate-50/80 to-white px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl
                            bg-linear-to-br ${accents[accent]} text-white shadow-sm`}>
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-[#0B1F3A]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
        </div>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

/* ---------- Info tile ---------- */


export default function TeamDetailPage() {
  const { teamId } = useParams();
  const team = useApi(() => teamApi.get(teamId), [teamId]);
  const subs = useApi(() => submissionApi.listForTeam(teamId, { pageSize: 100 }), [teamId]);
  const metrics = useApi(() => githubApi.getMetrics(teamId), [teamId]);

  const backLink = (
    <Link
      to="/instructor/teams"
      className="inline-flex items-center gap-1.5 text-xs font-semibold
                 text-blue-200/80 transition hover:text-white"
    >
      <ArrowLeftIcon className="h-3.5 w-3.5" />
      Back to teams
    </Link>
  );

  if (team.error) {
    return (
      <div className="space-y-4">
        <Link
          to="/instructor/teams"
          className="inline-flex items-center gap-1.5 text-sm font-semibold
                     text-blue-700 hover:underline"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to teams
        </Link>
        <ErrorState message={getErrorMessage(team.error)} onRetry={team.reload} />
      </div>
    );
  }
  const t = team.data;
  if (!t || t.id !== teamId) return <Spinner />;

  const subRaw = subs.data;
  const submissions = Array.isArray(subRaw) ? subRaw : (subRaw?.items ?? []);
  const noData = metrics.error?.code === 'NO_COMMIT_DATA';
  const memberCount = t.members?.length ?? t.memberCount ?? 0;

  let submissionsBody;
  if (subs.error) {
    submissionsBody = (
      <ErrorState message={getErrorMessage(subs.error)} onRetry={subs.reload} />
    );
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
    metricsBody = (
      <ErrorState message={getErrorMessage(metrics.error)} onRetry={metrics.reload} />
    );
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
          {backLink}

          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase
                              tracking-widest text-blue-200/80">
                <SparkIcon className="h-3.5 w-3.5" />
                Team details · Read-only
              </div>
              <h1 className="mt-2 truncate text-3xl font-bold tracking-tight sm:text-4xl">
                {t.name}
              </h1>
              <p className="mt-2 text-sm text-blue-100/70">
                Section {t.section}
                {t.projectTitle ? ` · ${t.projectTitle}` : ''}
              </p>
            </div>

            <span className="inline-flex shrink-0 items-center gap-2 rounded-full
                             bg-white/10 px-4 py-2 text-xs font-semibold text-white
                             ring-1 ring-white/20">
              <UsersIcon className="h-3.5 w-3.5" />
              {memberCount} {memberCount === 1 ? 'member' : 'members'}
            </span>
          </div>

          {/* Inline info tiles */}
          <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatChip icon={SectionIcon} label="Section" value={t.section} accent="blue" />
            <StatChip
              icon={ProjectIcon}
              label="Project title"
              value={t.projectTitle || '—'}
              accent="emerald"
            />
            <StatChip
              icon={ExternalLinkIcon}
              label="Repository"
              accent="amber"
              value={
                t.repositoryUrl ? (
                  <a
                    href={t.repositoryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t.repositoryUrl}
                    className="inline-flex max-w-full items-center gap-1.5
                               text-blue-200 hover:text-white hover:underline"
                  >
                    <span className="truncate">{t.repositoryUrl}</span>
                    <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  <span className="text-white/40">—</span>
                )
              }
            />
          </dl>
        </div>
      </section>

      {/* ===== Members ===== */}
      <SectionCard
        icon={UsersIcon}
        title="Members"
        subtitle="Team members and roles (read-only)"
        accent="blue"
      >
        <MemberList members={t.members} teamId={t.id} />
      </SectionCard>

      {/* ===== GitHub sync ===== */}
      <SectionCard
        icon={GithubIcon}
        title="GitHub sync"
        subtitle="Fetch the latest commits for this team"
        accent="slate"
      >
        <SyncStatus teamId={t.id} canSync />
      </SectionCard>

      {/* ===== Submissions ===== */}
      <SectionCard
        icon={SubmissionIcon}
        title="Submissions"
        subtitle="All milestone submissions by this team"
        accent="blue"
      >
        {submissionsBody}
      </SectionCard>

      {/* ===== Contribution ===== */}
      <SectionCard
        icon={ChartIcon}
        title="All-time contribution"
        subtitle="Commit activity across all milestones"
        accent="emerald"
      >
        {metricsBody}
      </SectionCard>
    </div>
  );
}

/* ---------- StatChip for hero (same as TeamPage) ---------- */
function StatChip({ icon: Icon, label, accent = 'blue', value }) {
  const accents = {
    blue: 'from-blue-500 to-indigo-500',
    emerald: 'from-emerald-500 to-teal-500',
    amber: 'from-amber-500 to-orange-500',
  };
  return (
    <div className="group relative overflow-hidden rounded-xl border border-white/10
                    bg-white/5 p-4 backdrop-blur-sm transition
                    hover:border-white/20 hover:bg-white/10">
      <div className={`absolute -right-6 -top-6 h-16 w-16 rounded-full
                       bg-linear-to-br ${accents[accent]} opacity-20 blur-xl
                       transition group-hover:opacity-30`} />
      <div className="relative flex items-center gap-2 text-[11px] font-semibold
                      uppercase tracking-wider text-slate-300">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="relative mt-2 truncate text-base font-bold text-white">
        {value}
      </div>
    </div>
  );
}