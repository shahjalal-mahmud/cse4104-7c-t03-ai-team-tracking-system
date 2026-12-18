import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import DataTable from '../../components/common/DataTable.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { gradeStatusLabel, statusLabel } from '../../utils/statusLabels.js';

const PAGE_SIZE = 20;
const linkClass = 'font-medium text-blue-700 underline';
const reviewLink =
  'inline-flex min-h-11 items-center justify-center rounded border border-slate-300 bg-white px-4 py-2 font-medium text-slate-800 hover:bg-slate-50';

const SUBMISSION_TONE = { not_submitted: 'gray', published: 'green' };

const columns = [
  {
    key: 'teamName',
    header: 'Team',
    render: (r) => (
      <Link to={`/instructor/teams/${r.teamId}`} className={linkClass}>
        {r.teamName}
      </Link>
    ),
  },
  { key: 'section', header: 'Section' },
  { key: 'leader', header: 'Leader', render: (r) => r.leader?.fullName ?? '—' },
  {
    key: 'submissionStatus',
    header: 'Submission',
    render: (r) => {
      const status = r.submissionId ? r.submissionStatus : 'not_submitted';
      return (
        <div className="flex flex-wrap gap-1">
          <StatusBadge
            label={statusLabel(status, 'instructor')}
            tone={SUBMISSION_TONE[status] ?? 'blue'}
          />
          {r.isLate && <StatusBadge label="Late" tone="amber" />}
        </div>
      );
    },
  },
  {
    key: 'gradeStatus',
    header: 'Grade',
    render: (r) =>
      r.gradeStatus && r.gradeStatus !== 'none' ? gradeStatusLabel(r.gradeStatus) : '–',
  },
  {
    key: 'lastSyncAt',
    header: 'Last sync',
    render: (r) => (r.lastSyncAt ? formatDate(r.lastSyncAt) : 'Never'),
  },
  {
    key: 'actions',
    header: 'Actions',
    render: (r) =>
      r.submissionId ? (
        <Link
          to={`/instructor/submissions/${r.submissionId}`}
          aria-label={`Review submission of ${r.teamName}`}
          className={reviewLink}
        >
          Review
        </Link>
      ) : (
        '—'
      ),
  },
];

export default function MilestoneDashboardPage() {
  const { milestoneId } = useParams();
  const [page, setPage] = useState(1);
  const ms = useApi(() => milestoneApi.get(milestoneId), [milestoneId]);
  const dash = useApi(
    () => milestoneApi.dashboard(milestoneId, { page, pageSize: PAGE_SIZE }),
    [milestoneId, page],
  );

  const back = (
    <Link to="/instructor/milestones" className={`${linkClass} mb-3 inline-block min-h-11 py-2`}>
      ← Back to milestones
    </Link>
  );

  if (ms.error) {
    return (
      <>
        {back}
        <ErrorState message={getErrorMessage(ms.error)} onRetry={ms.reload} />
      </>
    );
  }
  if (!ms.data) return <Spinner />;

  const rows = dash.data ?? [];
  let body;
  if (dash.error) {
    body = <ErrorState message={getErrorMessage(dash.error)} onRetry={dash.reload} />;
  } else if (dash.loading && !dash.data) {
    body = <Spinner />;
  } else if (rows.length === 0) {
    body = <EmptyState title="No teams yet." />;
  } else {
    body = (
      <>
        <DataTable
          caption="Submission status by team"
          columns={columns}
          rows={rows}
          rowKey="teamId"
        />
        {dash.loading && <Spinner label="Updating…" />}
        <Pagination meta={dash.meta} onPageChange={setPage} />
      </>
    );
  }

  return (
    <>
      {back}
      <PageHeader
        title={ms.data.title}
        subtitle={`Week ${ms.data.weekNumber} · Deadline ${formatDate(ms.data.deadline)}`}
      />
      {body}
    </>
  );
}
