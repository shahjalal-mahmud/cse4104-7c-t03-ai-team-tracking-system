import { Link } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import DataTable from '../../components/common/DataTable.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { milestoneStatusLabel } from '../../utils/statusLabels.js';

const quickLink =
  'flex min-h-11 items-center justify-center rounded border border-slate-300 bg-white px-4 py-3 text-center font-medium text-slate-900 hover:bg-slate-50';
const dashLink =
  'inline-flex min-h-11 items-center justify-center rounded border border-slate-300 bg-white px-4 py-2 font-medium text-slate-800 hover:bg-slate-50';

const columns = [
  { key: 'weekNumber', header: 'Week' },
  { key: 'title', header: 'Title' },
  { key: 'deadline', header: 'Deadline', render: (m) => formatDate(m.deadline) },
  {
    key: 'status',
    header: 'Status',
    render: (m) => (
      <StatusBadge
        label={milestoneStatusLabel(m.status)}
        tone={m.status === 'published' ? 'green' : 'gray'}
      />
    ),
  },
  {
    key: 'actions',
    header: 'Actions',
    render: (m) => (
      <Link
        to={`/instructor/milestones/${m.id}/dashboard`}
        aria-label={`Open dashboard for week ${m.weekNumber}: ${m.title}`}
        className={dashLink}
      >
        Open dashboard
      </Link>
    ),
  },
];

export default function InstructorDashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => milestoneApi.list({ pageSize: 100 }), []);
  const milestones = [...(data ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);

  let body;
  if (error) {
    body = <ErrorState message={getErrorMessage(error)} onRetry={reload} />;
  } else if (loading && !data) {
    body = <Spinner />;
  } else if (milestones.length === 0) {
    body = (
      <EmptyState
        title="No milestones yet."
        message="Create the first milestone for your students."
        action={
          <Link to="/instructor/milestones/new" className={quickLink}>
            New milestone
          </Link>
        }
      />
    );
  } else {
    body = <DataTable caption="Milestones" columns={columns} rows={milestones} rowKey="id" />;
  }

  return (
    <>
      <PageHeader title={`Welcome, ${user?.fullName ?? ''}`} subtitle="Course overview" />

      <nav aria-label="Quick links" className="mb-8 grid gap-3 sm:grid-cols-3">
        <Link to="/instructor/milestones" className={quickLink}>
          Milestones
        </Link>
        <Link to="/instructor/teams" className={quickLink}>
          Teams
        </Link>
        <Link to="/instructor/students" className={quickLink}>
          Students
        </Link>
      </nav>

      <h2 className="mb-3 text-xl font-semibold text-slate-900">Milestones</h2>
      {body}
    </>
  );
}
