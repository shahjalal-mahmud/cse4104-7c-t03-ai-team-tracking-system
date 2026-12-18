import { useNavigate, useParams } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import MilestoneForm from '../../components/milestone/MilestoneForm.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getErrorMessage } from '../../utils/errors.js';
import { milestoneStatusLabel } from '../../utils/statusLabels.js';
import DocumentRequirementsEditor from '../../components/milestone/DocumentRequirementsEditor.jsx';
import PublishBar from '../../components/milestone/PublishBar.jsx';
import RubricEditor from '../../components/milestone/RubricEditor.jsx';

const NONE = { data: null, meta: null };

export default function MilestoneEditPage() {
  const { milestoneId } = useParams();
  const navigate = useNavigate();
  const isNew = !milestoneId;
  const { data, error, reload } = useApi(
    () => (isNew ? Promise.resolve(NONE) : milestoneApi.get(milestoneId)),
    [milestoneId],
  );

  if (!isNew && error) return <ErrorState message={getErrorMessage(error)} onRetry={reload} />;
  if (!isNew && (!data || data.id !== milestoneId)) return <Spinner />;

  const m = isNew ? null : data;

  const handleSaved = (saved) => {
    if (isNew) navigate(`/instructor/milestones/${saved.id}/edit`, { replace: true });
    else reload();
  };

  return (
    <>
      <PageHeader
        title={isNew ? 'New milestone' : 'Edit milestone'}
        subtitle={m ? `Week ${m.weekNumber}: ${m.title}` : undefined}
        actions={
          m ? (
            <StatusBadge
              label={milestoneStatusLabel(m.status)}
              tone={m.status === 'published' ? 'green' : 'gray'}
            />
          ) : null
        }
      />

      {m && <PublishBar milestone={m} onChanged={reload} />}

      <section aria-labelledby="details" className="mb-8">
        <h2 id="details" className="mb-3 text-xl font-semibold text-slate-900">
          Milestone details
        </h2>
        <MilestoneForm key={m?.id ?? 'new'} milestone={m} onSaved={handleSaved} onLocked={reload} />
      </section>

      {m && (
        <>
          <DocumentRequirementsEditor key={`docs-${m.id}`} milestone={m} onSaved={reload} />
          <RubricEditor key={`rubric-${m.id}`} milestone={m} onSaved={reload} />
        </>
      )}
    </>
  );
}
