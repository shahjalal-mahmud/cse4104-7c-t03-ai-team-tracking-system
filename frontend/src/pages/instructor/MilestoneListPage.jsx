import { useState } from 'react';
import { Link } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import Button from '../../components/common/Button.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { milestoneStatusLabel } from '../../utils/statusLabels.js';

const linkBase =
  'inline-flex min-h-11 items-center justify-center rounded border px-4 py-2 font-medium';
const primaryLink = `${linkBase} border-blue-700 bg-blue-700 text-white hover:bg-blue-800`;
const secondaryLink = `${linkBase} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;

const fmtMarks = (n) => String(Math.round(Number(n) * 100) / 100);

export default function MilestoneListPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi(() => milestoneApi.list({ pageSize: 100 }), []);
  const [target, setTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    setDeleting(true);
    try {
      await milestoneApi.remove(target.id);
      toast.success(`Week ${target.weekNumber} milestone was deleted.`);
      setTarget(null);
      reload();
    } catch (err) {
      toast.error(
        err.code === 'MILESTONE_LOCKED'
          ? 'This milestone has submissions, so it cannot be deleted.'
          : getErrorMessage(err),
      );
      setTarget(null);
      if (err.code === 'MILESTONE_LOCKED') reload();
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'weekNumber', header: 'Week' },
    { key: 'title', header: 'Title' },
    { key: 'deadline', header: 'Deadline', render: (m) => formatDate(m.deadline) },
    { key: 'maxMarks', header: 'Max marks', render: (m) => fmtMarks(m.maxMarks) },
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
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/instructor/milestones/${m.id}/edit`}
            aria-label={`Edit week ${m.weekNumber}: ${m.title}`}
            className={secondaryLink}
          >
            Edit
          </Link>
          <Link
            to={`/instructor/milestones/${m.id}/dashboard`}
            aria-label={`Dashboard for week ${m.weekNumber}: ${m.title}`}
            className={secondaryLink}
          >
            Dashboard
          </Link>
          <Button
            variant="danger"
            aria-label={`Delete week ${m.weekNumber}: ${m.title}`}
            disabled={m.hasSubmissions}
            title={
              m.hasSubmissions ? 'This milestone has submissions and cannot be deleted.' : undefined
            }
            onClick={() => setTarget(m)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const milestones = [...(data ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);
  const hasLocked = milestones.some((m) => m.hasSubmissions);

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
          <Link to="/instructor/milestones/new" className={primaryLink}>
            New milestone
          </Link>
        }
      />
    );
  } else {
    body = (
      <>
        <DataTable caption="All milestones" columns={columns} rows={milestones} rowKey="id" />
        {hasLocked && (
          <p className="mt-3 text-sm text-slate-700">
            Milestones that already have submissions cannot be deleted.
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Milestones"
        actions={
          <Link to="/instructor/milestones/new" className={primaryLink}>
            New milestone
          </Link>
        }
      />
      {body}
      <ConfirmDialog
        open={Boolean(target)}
        title="Delete milestone?"
        message={`Delete week ${target?.weekNumber ?? ''}: ${target?.title ?? ''}? This cannot be undone.`}
        confirmText="Delete"
        danger
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setTarget(null)}
      />
    </>
  );
}
