import { useState } from 'react';
import { Link } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { milestoneStatusLabel } from '../../utils/statusLabels.js';

/* ---------- Icons ---------- */
const SparkIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
  </svg>
);

const PlusIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const EditIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const DashboardIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
  </svg>
);

const TrashIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M3 6h18" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
  </svg>
);

const InfoIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4M12 8h.01" />
  </svg>
);

const MilestoneIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <line x1="4" y1="22" x2="4" y2="15" />
  </svg>
);

const CheckCircleIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const FileEditIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6" />
    <path d="M12 18v-2M9 18h6" />
  </svg>
);

const LockIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

/* ---------- Button styles ---------- */
const primaryLink =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full ' +
  'bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition ' +
  'hover:bg-blue-500 active:bg-blue-700 ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60';

const secondaryLink =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full ' +
  'border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-semibold ' +
  'text-blue-700 shadow-sm transition ' +
  'hover:border-blue-600 hover:bg-blue-600 hover:text-white ' +
  'active:border-blue-700 active:bg-blue-700 active:text-white ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60';

const deleteBtn =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full ' +
  'border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold ' +
  'text-red-600 shadow-sm transition ' +
  'hover:border-red-600 hover:bg-red-600 hover:text-white ' +
  'active:border-red-700 active:bg-red-700 active:text-white ' +
  'disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 ' +
  'disabled:text-slate-400 disabled:hover:border-slate-200 ' +
  'disabled:hover:bg-slate-50 disabled:hover:text-slate-400 ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50';

const fmtMarks = (n) => String(Math.round(Number(n) * 100) / 100);

/* ---------- StatCard (improved) ---------- */
function StatCard({ label, value, icon: Icon, accent = 'blue' }) {
  const accents = {
    blue: {
      iconBg: 'from-blue-500 to-indigo-500',
      bg: 'from-blue-50/50 via-white to-white',
      ring: 'hover:border-blue-300',
    },
    green: {
      iconBg: 'from-emerald-500 to-teal-500',
      bg: 'from-emerald-50/50 via-white to-white',
      ring: 'hover:border-emerald-300',
    },
    slate: {
      iconBg: 'from-slate-600 to-slate-800',
      bg: 'from-slate-50/50 via-white to-white',
      ring: 'hover:border-slate-300',
    },
    amber: {
      iconBg: 'from-amber-500 to-orange-500',
      bg: 'from-amber-50/50 via-white to-white',
      ring: 'hover:border-amber-300',
    },
  };
  const style = accents[accent] || accents.blue;

  return (
    <div className={`group relative overflow-hidden rounded-2xl border border-slate-200
                     bg-linear-to-br ${style.bg} p-4 shadow-sm transition-all
                     duration-200 hover:-translate-y-0.5 hover:shadow-md ${style.ring}`}>
      <div className="relative flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl
                          bg-linear-to-br ${style.iconBg} text-white shadow-sm`}>
          <Icon className="h-5 w-5" />
        </span>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#0B1F3A]">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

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
            <EditIcon className="h-3.5 w-3.5" />
            Edit
          </Link>
          <Link
            to={`/instructor/milestones/${m.id}/dashboard`}
            aria-label={`Dashboard for week ${m.weekNumber}: ${m.title}`}
            className={secondaryLink}
          >
            <DashboardIcon className="h-3.5 w-3.5" />
            Dashboard
          </Link>
          <button
            type="button"
            aria-label={`Delete week ${m.weekNumber}: ${m.title}`}
            disabled={m.hasSubmissions}
            title={
              m.hasSubmissions
                ? 'This milestone has submissions and cannot be deleted.'
                : undefined
            }
            onClick={() => setTarget(m)}
            className={deleteBtn}
          >
            <TrashIcon className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      ),
    },
  ];

  const milestones = [...(data ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);
  const hasLocked = milestones.some((m) => m.hasSubmissions);
  const publishedCount = milestones.filter((m) => m.status === 'published').length;
  const draftCount = milestones.length - publishedCount;
  const lockedCount = milestones.filter((m) => m.hasSubmissions).length;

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
            <PlusIcon className="h-4 w-4" />
          </Link>
        }
      />
    );
  } else {
    body = (
      <>
        <DataTable caption="All milestones" columns={columns} rows={milestones} rowKey="id" />
        {hasLocked && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-blue-100
                          bg-blue-50/70 px-4 py-3 text-xs text-blue-800">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <p>Milestones that already have submissions cannot be deleted.</p>
          </div>
        )}
      </>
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

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase
                            tracking-widest text-blue-200/80">
              <SparkIcon className="h-3.5 w-3.5" />
              Milestone management
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Milestones
            </h1>
            <p className="mt-2 text-sm text-blue-100/70">
              Create, publish and manage weekly milestones
            </p>
          </div>
          <Link
            to="/instructor/milestones/new"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2
                       rounded-full bg-white px-5 py-2.5 text-sm font-semibold
                       text-[#0B1F3A] shadow-sm transition hover:bg-blue-50
                       active:bg-blue-100
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <PlusIcon className="h-4 w-4" />
            New milestone
          </Link>
        </div>
      </section>

      {/* ===== Summary stats ===== */}
      {milestones.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="Total milestones"
            value={milestones.length}
            icon={MilestoneIcon}
            accent="blue"
          />
          <StatCard
            label="Published"
            value={publishedCount}
            icon={CheckCircleIcon}
            accent="green"
          />
          <StatCard
            label="Draft"
            value={draftCount}
            icon={FileEditIcon}
            accent="slate"
          />
          <StatCard
            label="Locked"
            value={lockedCount}
            icon={LockIcon}
            accent="amber"
          />
        </div>
      )}

  
{/* ===== Table card ===== */}
<section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
  <div className="flex items-center justify-between gap-3 border-b border-slate-100
                  bg-linear-to-r from-slate-50/80 to-white px-5 py-4 sm:px-6">
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl
                       bg-linear-to-br from-blue-500 to-indigo-500 text-white shadow-sm">
        <MilestoneIcon className="h-4 w-4" />
      </span>
      <div>
        <h2 className="text-base font-semibold text-[#0B1F3A]">All milestones</h2>
        <p className="mt-0.5 text-xs text-slate-500">Sorted by week number</p>
      </div>
    </div>
    {milestones.length > 0 && (
      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold
                       text-blue-700 ring-1 ring-blue-100">
        {milestones.length} total
      </span>
    )}
  </div>
  <div className="p-4 sm:p-6">{body}</div>
</section>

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
    </div>
  );
}