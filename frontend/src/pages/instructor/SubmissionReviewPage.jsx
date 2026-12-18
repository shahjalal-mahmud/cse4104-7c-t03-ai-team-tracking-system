import { Link, useParams } from 'react-router-dom';
import { githubApi } from '../../api/githubApi.js';
import { milestoneApi } from '../../api/milestoneApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import { teamApi } from '../../api/teamApi.js';
import ContributionCharts from '../../components/charts/ContributionCharts.jsx';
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

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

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
    <Section title="Contribution">
      <p className="text-slate-700">Commits for the period of this milestone.</p>
      <SyncStatus teamId={teamId} canSync />
      <div>
        <Button variant="secondary" loading={loading} onClick={reload}>
          Reload charts
        </Button>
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
    </Section>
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
    return <ErrorState message={getErrorMessage(error)} onRetry={reloadSubmission} />;
  }
  if (!submission) return <ErrorState message="Submission not found." onRetry={reloadSubmission} />;

  const teamName = info?.team?.name ?? 'View team';
  const milestoneTitle = info?.milestone?.title ?? 'Milestone';

  return (
    <div className="space-y-8">
      <Link
        to={`/instructor/milestones/${submission.milestoneId}/dashboard`}
        className="inline-block text-blue-700 underline"
      >
        ← Back to milestone dashboard
      </Link>

      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">
          <Link to={`/instructor/teams/${submission.teamId}`} className="text-blue-700 underline">
            {teamName}
          </Link>
        </h1>
        <p className="text-lg text-slate-800">{milestoneTitle}</p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge label={statusLabel(submission.status, 'instructor')} tone="blue" />
          {submission.isLate && <StatusBadge label="Late" tone="amber" />}
        </div>
      </header>

      <Section title="Submission details">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-600">Submitted by</dt>
            <dd className="font-medium text-slate-900">
              {submission.submittedBy?.fullName ?? '–'}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Submitted at</dt>
            <dd className="font-medium text-slate-900">
              {submission.submittedAt ? formatDate(submission.submittedAt) : '–'}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm text-slate-600">Live URL</dt>
            <dd className="break-all font-medium text-slate-900">
              {!submission.liveUrl ? (
                'Not provided'
              ) : isHttpUrl(submission.liveUrl) ? (
                <a
                  href={submission.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 underline"
                >
                  {submission.liveUrl}
                </a>
              ) : (
                submission.liveUrl
              )}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm text-slate-600">Notes</dt>
            <dd className="whitespace-pre-line text-slate-900">
              {submission.notes || 'No notes.'}
            </dd>
          </div>
        </dl>
        <h3 className="pt-2 text-lg font-semibold text-slate-900">Files</h3>
        <FileList submissionId={submission.id} files={submission.files} />
      </Section>

      <Section title="Validation report">
        <ValidationReport checks={submission.validation?.checks} />
      </Section>

      <ContributionSection teamId={submission.teamId} milestoneId={submission.milestoneId} />

      {/* AI section will be added here later (not built yet). */}

      <Section title="Grade">
        <GradeForm submission={submission} onChanged={reloadSubmission} />
      </Section>
    </div>
  );
}
