import { Link, useParams } from 'react-router-dom';
import { courseApi } from '../../api/courseApi.js';
import { gradeApi } from '../../api/gradeApi.js';
import { milestoneApi } from '../../api/milestoneApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import DataTable from '../../components/common/DataTable.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Countdown from '../../components/milestone/Countdown.jsx';
import FileList from '../../components/submission/FileList.jsx';
import ValidationReport from '../../components/submission/ValidationReport.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { statusLabel } from '../../utils/statusLabels.js';

const NONE = { data: null, meta: null };
const linkButton =
  'inline-flex min-h-11 items-center justify-center rounded border border-blue-700 bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800';
const fmtScore = (n) =>
  n === null || n === undefined ? '—' : String(Math.round(Number(n) * 100) / 100);

const docColumns = [
  { key: 'label', header: 'Document' },
  {
    key: 'expected',
    header: 'Expected file name',
    render: (d) => <code className="break-all">{d.expected}</code>,
  },
  { key: 'isRequired', header: 'Required', render: (d) => (d.isRequired ? 'Yes' : 'No') },
];

const gradeColumns = [
  { key: 'title', header: 'Criterion' },
  {
    key: 'score',
    header: 'Score',
    render: (s) => `${fmtScore(s.score)} / ${fmtScore(s.maxPoints)}`,
  },
  { key: 'comment', header: 'Comment', render: (s) => s.comment || '—' },
];

function SubmissionDetails({ s }) {
  const safeUrl = s.liveUrl && /^https?:\/\//i.test(s.liveUrl);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          label={statusLabel(s.status, 'student')}
          tone={s.status === 'published' ? 'green' : 'blue'}
        />
        {s.isLate && <StatusBadge label="Late" tone="amber" />}
      </div>
      <p>
        Submitted by <strong>{s.submittedBy?.fullName ?? '—'}</strong> on{' '}
        {formatDate(s.submittedAt)}
      </p>
      {s.notes && (
        <div>
          <h3 className="font-semibold text-slate-900">Notes</h3>
          <p className="whitespace-pre-line">{s.notes}</p>
        </div>
      )}
      {s.liveUrl && (
        <p>
          Live URL:{' '}
          {safeUrl ? (
            <a
              href={s.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-blue-700 underline"
            >
              {s.liveUrl}
            </a>
          ) : (
            <span className="break-all">{s.liveUrl}</span>
          )}
        </p>
      )}
      <div>
        <h3 className="mb-2 font-semibold text-slate-900">Files</h3>
        <FileList submissionId={s.id} files={s.files} />
      </div>
      <div>
        <h3 className="mb-2 font-semibold text-slate-900">Validation report</h3>
        <ValidationReport checks={s.validation?.checks} />
      </div>
    </div>
  );
}

function GradeSection({ grade }) {
  if (!grade) return <p className="text-slate-600">Grade not published yet.</p>;
  return (
    <div className="space-y-4">
      <p className="text-lg">
        Total: <strong>{fmtScore(grade.totalScore)}</strong> / {fmtScore(grade.maxMarks)}
      </p>
      {grade.feedback && (
        <div>
          <h3 className="font-semibold text-slate-900">Feedback</h3>
          <p className="whitespace-pre-line">{grade.feedback}</p>
        </div>
      )}
      <DataTable
        caption="Scores by criterion"
        columns={gradeColumns}
        rows={grade.scores ?? []}
        rowKey="criterionId"
      />
    </div>
  );
}

export default function MilestonePage() {
  const { milestoneId } = useParams();
  const { team, hasTeam, isLeader, loading: teamLoading } = useMyTeam();
  const ms = useApi(() => milestoneApi.get(milestoneId), [milestoneId]);
  const course = useApi(() => courseApi.get(), []);
  const sub = useApi(async () => {
    if (!team) return NONE;
    const { data: list } = await submissionApi.listForTeam(team.id, { pageSize: 100 });
    const items = Array.isArray(list) ? list : (list?.items ?? []);
    const match = items.find((s) => s.milestone?.id === milestoneId);
    return match ? submissionApi.get(match.id) : NONE;
  }, [team?.id, milestoneId]);
  const submission = sub.data;
  const grade = useApi(
    () => (submission ? gradeApi.get(submission.id) : Promise.resolve(NONE)),
    [submission?.id],
  );

  const error = ms.error ?? course.error ?? sub.error ?? grade.error;
  const reloadAll = () => {
    ms.reload();
    course.reload();
    sub.reload();
    grade.reload();
  };

  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={reloadAll} />;
  if (
    (teamLoading && !team) ||
    (ms.loading && !ms.data) ||
    (course.loading && !course.data) ||
    (sub.loading && sub.data === null)
  ) {
    return <Spinner />;
  }

  const m = ms.data;
  if (!m) return null;
  const docs = [...(m.documents ?? [])]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((d) => ({
      ...d,
      expected: d.filenamePattern.replaceAll('{TEAM}', team?.name ?? '{TEAM}'),
    }));
  const minSize = course.data?.minTeamSize ?? 0;

  let submitArea;
  if (!hasTeam) {
    submitArea = (
      <p>
        You need a team before you can submit.{' '}
        <Link to="/team/create" className="font-medium text-blue-700 underline">
          Create your team
        </Link>
      </p>
    );
  } else if (!isLeader) {
    submitArea = <p>Only the Team Leader can submit.</p>;
  } else if (team.memberCount < minSize) {
    submitArea = <p>Your team needs at least {minSize} members before you can submit.</p>;
  } else {
    submitArea = (
      <Link to={`/milestones/${m.id}/submit`} className={linkButton}>
        Submit
      </Link>
    );
  }

  return (
    <>
      <PageHeader title={m.title} subtitle={`Week ${m.weekNumber}`} />

      <section aria-labelledby="info" className="mb-8 space-y-4">
        <h2 id="info" className="sr-only">
          Milestone details
        </h2>
        <dl className="grid gap-3 rounded border border-slate-200 p-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-slate-600">Deadline</dt>
            <dd className="font-medium">
              {formatDate(m.deadline)} (<Countdown deadline={m.deadline} />)
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Max marks</dt>
            <dd className="font-medium">{fmtScore(m.maxMarks)}</dd>
          </div>
          {m.requireLiveUrl && (
            <div>
              <dt className="text-sm text-slate-600">Live URL</dt>
              <dd className="font-medium">Live URL required</dd>
            </div>
          )}
        </dl>
        {m.description && <p className="whitespace-pre-line">{m.description}</p>}
        {m.guidelines && (
          <div>
            <h3 className="mb-1 text-lg font-semibold text-slate-900">Guidelines</h3>
            <p className="whitespace-pre-line">{m.guidelines}</p>
          </div>
        )}
      </section>

      <section aria-labelledby="docs" className="mb-8">
        <h2 id="docs" className="mb-3 text-xl font-semibold text-slate-900">
          Required documents
        </h2>
        <DataTable
          columns={docColumns}
          rows={docs}
          rowKey="id"
          emptyMessage="No documents are required for this milestone."
        />
      </section>

      <section aria-labelledby="submission" className="mb-8">
        <h2 id="submission" className="mb-3 text-xl font-semibold text-slate-900">
          Your team&rsquo;s submission
        </h2>
        {submission ? (
          <SubmissionDetails s={submission} />
        ) : (
          <div className="space-y-2">
            <p>
              <StatusBadge label="Not submitted" tone="gray" />
            </p>
            {submitArea}
          </div>
        )}
      </section>

      {submission && (
        <section aria-labelledby="grade">
          <h2 id="grade" className="mb-3 text-xl font-semibold text-slate-900">
            Grade
          </h2>
          {grade.loading && !grade.data ? (
            <Spinner label="Loading grade…" />
          ) : (
            <GradeSection grade={grade.data} />
          )}
        </section>
      )}
    </>
  );
}
