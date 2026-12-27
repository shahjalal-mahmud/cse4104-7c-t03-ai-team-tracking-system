import { Link, useNavigate, useParams } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import ErrorState from '../../components/common/ErrorState.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import MilestoneForm from '../../components/milestone/MilestoneForm.jsx';
import DocumentRequirementsEditor from '../../components/milestone/DocumentRequirementsEditor.jsx';
import PublishBar from '../../components/milestone/PublishBar.jsx';
import RubricEditor from '../../components/milestone/RubricEditor.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getErrorMessage } from '../../utils/errors.js';
import { milestoneStatusLabel } from '../../utils/statusLabels.js';
import { formatDate } from '../../utils/dates.js';

const NONE = { data: null, meta: null };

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

const DetailsIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6" />
    <path d="M8 13h8M8 17h5" />
  </svg>
);

const DocIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 4h16v16H4z" />
    <path d="M8 8h8M8 12h8M8 16h5" />
  </svg>
);

const RubricIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M9 11l3 3L22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);

/* ---------- Section shell ---------- */
function SectionCard({ icon: Icon, title, subtitle, accent = 'blue', children }) {
  const accents = {
    blue: 'from-blue-500 to-indigo-500',
    emerald: 'from-emerald-500 to-teal-500',
    amber: 'from-amber-500 to-orange-500',
  };
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100
                      bg-linear-to-r from-slate-50/80 to-white px-5 py-4 sm:px-6">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl
                          bg-linear-to-br ${accents[accent]} text-white shadow-sm`}>
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-[#0B1F3A]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

export default function MilestoneEditPage() {
  const { milestoneId } = useParams();
  const navigate = useNavigate();
  const isNew = !milestoneId;
  const { data, error, reload } = useApi(
    () => (isNew ? Promise.resolve(NONE) : milestoneApi.get(milestoneId)),
    [milestoneId],
  );

  const backLink = (
    <Link
      to="/instructor/milestones"
      className="inline-flex items-center gap-1.5 text-xs font-semibold
                 text-blue-200/80 transition hover:text-white"
    >
      <ArrowLeftIcon className="h-3.5 w-3.5" />
      Back to milestones
    </Link>
  );

  if (!isNew && error) {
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
        <ErrorState message={getErrorMessage(error)} onRetry={reload} />
      </div>
    );
  }
  if (!isNew && (!data || data.id !== milestoneId)) return <Spinner />;

  const m = isNew ? null : data;

  const handleSaved = (saved) => {
    if (isNew) navigate(`/instructor/milestones/${saved.id}/edit`, { replace: true });
    else reload();
  };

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

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase
                              tracking-widest text-blue-200/80">
                <SparkIcon className="h-3.5 w-3.5" />
                {isNew ? 'New milestone' : 'Edit milestone'}
              </div>
              <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                {m ? m.title : 'New milestone'}
              </h1>
              {m ? (
                <p className="mt-2 text-sm text-blue-100/70">
                  Week {m.weekNumber}
                  {m.deadline ? ` · Deadline ${formatDate(m.deadline)}` : ''}
                </p>
              ) : (
                <p className="mt-2 text-sm text-blue-100/70">
                  Fill in the details below to create a new weekly milestone
                </p>
              )}
            </div>

            {m && (
              <StatusBadge
                label={milestoneStatusLabel(m.status)}
                tone={m.status === 'published' ? 'green' : 'gray'}
              />
            )}
          </div>
        </div>
      </section>

      {/* ===== Publish bar ===== */}
      {m && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <PublishBar milestone={m} onChanged={reload} />
        </div>
      )}

      {/* ===== Milestone details ===== */}
      <SectionCard
        icon={DetailsIcon}
        title="Milestone details"
        subtitle={m ? 'Update the milestone information' : 'Enter the milestone information'}
        accent="blue"
      >
        <MilestoneForm
          key={m?.id ?? 'new'}
          milestone={m}
          onSaved={handleSaved}
          onLocked={reload}
        />
      </SectionCard>

      {/* ===== Document requirements + Rubric (edit mode only) ===== */}
      {m && (
        <div className="grid gap-6 lg:grid-cols-1">
          <SectionCard
            icon={DocIcon}
            title="Document requirements"
            subtitle="Files students must submit"
            accent="emerald"
          >
            <DocumentRequirementsEditor key={`docs-${m.id}`} milestone={m} onSaved={reload} />
          </SectionCard>

          <SectionCard
            icon={RubricIcon}
            title="Rubric"
            subtitle="Grading criteria and max points"
            accent="amber"
          >
            <RubricEditor key={`rubric-${m.id}`} milestone={m} onSaved={reload} />
          </SectionCard>
        </div>
      )}
    </div>
  );
}