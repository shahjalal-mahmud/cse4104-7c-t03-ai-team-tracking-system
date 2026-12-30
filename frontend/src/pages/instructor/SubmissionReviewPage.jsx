import { Link, useParams } from 'react-router-dom';
import { githubApi } from '../../api/githubApi.js';
import { milestoneApi } from '../../api/milestoneApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import { teamApi } from '../../api/teamApi.js';
import ContributionCharts from '../../components/charts/ContributionCharts.jsx';
import AiReviewPanel from '../../components/ai/AiReviewPanel.jsx';
import Button from '../../components/common/Button.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import GradeForm from '../../components/grading/GradeForm.jsx';
import SyncStatus from '../../components/github/SyncStatus.jsx';
import FileList from '../../components/submission/FileList.jsx';
import ValidationReport from '../../components/submission/ValidationReport.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { statusLabel } from '../../utils/statusLabels.js';

const isHttpUrl = (s) => /^https?:\/\//i.test(String(s || ''));

/* ---------- Icons ---------- */
const ArrowLeftIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M19 12H5M11 18l-6-6 6-6" />
  </svg>
);

const SparkIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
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

const InfoIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6" />
    <path d="M8 13h8M8 17h5" />
  </svg>
);

const CheckIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const ChartIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
);

const GradeIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 20V10M18 20V4M6 20v-4" />
  </svg>
);

/* ---------- Section card shell ---------- */
function SectionCard({ icon: Icon, title, subtitle, accent = 'blue', action, children }) {
  const accents = {
    blue: 'from-blue-500 to-indigo-500',
    emerald: 'from-emerald-500 to-teal-500',
    amber: 'from-amber-500 to-orange-500',
    slate: 'from-slate-600 to-slate-800',
  };
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b
                      border-slate-100 bg-linear-to-r from-slate-50/80 to-white
                      px-5 py-4 sm:px-6">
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
        {action}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

/* ---------- Contribution section ---------- */
function ContributionSection({ teamId, milestoneId }) {
  const { data, loading, error, reload } = useApi(
    () =>
      githubApi.getMetrics(teamId, milestoneId).catch((err) => {
        if (err?.code === 'NO_COMMIT_DATA') return { data: null };
        throw err;
      }),
    [teamId, milestoneId],
  );

  return (
    <SectionCard
      icon={ChartIcon}
      title="Contribution"
      subtitle="Commits for the period of this milestone"
      accent="blue"
      action={
        <Button variant="secondary" loading={loading} onClick={reload}>
          Reload charts
        </Button>
      }
    >
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
        <SyncStatus teamId={teamId} canSync />
      </div>

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={getErrorMessage(error)} onRetry={reload} />
      ) : (
        <ContributionCharts
          metrics={data}
          emptyHint="Use “Sync now” to fetch commits, then reload the charts."
        />
      )}
    </SectionCard>
  );
}

export default function SubmissionReviewPage() {
  const { submissionId } = useParams();
  const {
    data: submission,
    loading,
    error,
    reload: reloadSubmission,
  } = useApi(() => submissionApi.get(submissionId), [submissionId]);

  const teamId = submission?.teamId;
  const milestoneId = submission?.milestoneId;
  const { data: info } = useApi(
    () =>
      teamId && milestoneId
        ? Promise.all([teamApi.get(teamId), milestoneApi.get(milestoneId)]).then(([t, m]) => ({
          data: { team: t.data, milestone: m.data },
        }))
        : Promise.resolve({ data: null }),
    [teamId, milestoneId],
  );

  if (loading && !submission) return <Spinner />;
  if (error && !submission) {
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
        <ErrorState message={getErrorMessage(error)} onRetry={reloadSubmission} />
      </div>
    );
  }
  if (!submission) {
    return <ErrorState message="Submission not found." onRetry={reloadSubmission} />;
  }

  const teamName = info?.team?.name ?? 'View team';
  const milestoneTitle = info?.milestone?.title ?? 'Milestone';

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
          <Link
            to={`/instructor/milestones/${submission.milestoneId}/dashboard`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold
                       text-blue-200/80 transition hover:text-white"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to milestone dashboard
          </Link>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase
                              tracking-widest text-blue-200/80">
                <SparkIcon className="h-3.5 w-3.5" />
                Submission review
              </div>
              <h1 className="mt-2 truncate text-3xl font-bold tracking-tight sm:text-4xl">
                <Link
                  to={`/instructor/teams/${submission.teamId}`}
                  className="transition hover:text-blue-200 hover:underline"
                >
                  {teamName}
                </Link>
              </h1>
              <p className="mt-1.5 text-sm text-blue-100/75">{milestoneTitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={statusLabel(submission.status, 'instructor')}
                tone="blue"
              />
              {submission.isLate && <StatusBadge label="Late" tone="amber" />}
            </div>
          </div>

          {submission.submittedAt && (
            <p className="mt-4 text-xs text-blue-100/70">
              Submitted {formatDate(submission.submittedAt)}
              {submission.submittedBy?.fullName
                ? ` by ${submission.submittedBy.fullName}`
                : ''}
            </p>
          )}
        </div>
      </section>

      {/* ===== 2-column layout ===== */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-8">
          <SectionCard
            icon={InfoIcon}
            title="Submission details"
            subtitle="Submitted information and files"
            accent="blue"
          >
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Submitted by
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#0B1F3A]">
                  {submission.submittedBy?.fullName ?? '–'}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Submitted at
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#0B1F3A]">
                  {submission.submittedAt ? formatDate(submission.submittedAt) : '–'}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Live URL
                </dt>
                <dd className="mt-1 break-all text-sm font-semibold">
                  {!submission.liveUrl ? (
                    <span className="text-slate-400">Not provided</span>
                  ) : isHttpUrl(submission.liveUrl) ? (
                    <a
                      href={submission.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-blue-700
                                 hover:text-blue-600 hover:underline"
                    >
                      {submission.liveUrl}
                      <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-[#0B1F3A]">{submission.liveUrl}</span>
                  )}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Notes
                </dt>
                <dd className="mt-1 whitespace-pre-line text-sm text-slate-700">
                  {submission.notes || 'No notes.'}
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <h3 className="mb-2 text-sm font-semibold text-[#0B1F3A]">Files</h3>
              <FileList submissionId={submission.id} files={submission.files} />
            </div>
          </SectionCard>

          <SectionCard
            icon={CheckIcon}
            title="Validation report"
            subtitle="Automated checks on the submission"
            accent="emerald"
          >
            <ValidationReport checks={submission.validation?.checks ?? submission.validation} />
          </SectionCard>

          <ContributionSection
            teamId={submission.teamId}
            milestoneId={submission.milestoneId}
          />

          <SectionCard
            icon={SparkIcon}
            title="AI review"
            subtitle="Advisory summary of commit activity"
            accent="slate"
          >
            <AiReviewPanel
              key={submission.id}
              submissionId={submission.id}
              onChanged={reloadSubmission}
            />
          </SectionCard>
        </div>

        {/* Right column: Grade */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-6">
            <SectionCard
              icon={GradeIcon}
              title="Grade"
              subtitle="Score and feedback"
              accent="amber"
            >
              <GradeForm submission={submission} onChanged={reloadSubmission} />
            </SectionCard>
          </div>
        </div>
      </div>
    </div>
  );
}