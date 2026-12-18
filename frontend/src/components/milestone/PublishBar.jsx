import { useState } from 'react';
import { milestoneApi } from '../../api/milestoneApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { milestoneStatusLabel } from '../../utils/statusLabels.js';
import Button from '../common/Button.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import { useToast } from '../common/Toast.jsx';

const num = (n) => String(Math.round(Number(n) * 100) / 100);

function describeError(err) {
  if (err.code === 'RUBRIC_TOTAL_MISMATCH') {
    const { rubricTotal, maxMarks } = err.details ?? {};
    if (rubricTotal !== undefined && maxMarks !== undefined) {
      return `Rubric total must equal max marks. The rubric total is ${num(rubricTotal)}, but max marks is ${num(maxMarks)}.`;
    }
    return getErrorMessage(err);
  }
  if (err.code === 'VALIDATION_ERROR') {
    const fields = Object.values(getFieldErrors(err));
    return [err.message, ...fields].filter(Boolean).join(' ');
  }
  if (err.code === 'MILESTONE_LOCKED') {
    return 'This milestone has submissions, so it cannot be unpublished.';
  }
  return getErrorMessage(err);
}

export default function PublishBar({ milestone, onChanged }) {
  const toast = useToast();
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const published = milestone.status === 'published';
  const cannotUnpublish = published && milestone.hasSubmissions;

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      if (action === 'publish') await milestoneApi.publish(milestone.id);
      else await milestoneApi.unpublish(milestone.id);
      toast.success(action === 'publish' ? 'Milestone published.' : 'Milestone unpublished.');
      setAction(null);
      onChanged?.();
    } catch (err) {
      const message = describeError(err);
      setError(message);
      toast.error(message);
      setAction(null);
      if (err.code === 'MILESTONE_LOCKED') onChanged?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Publishing" className="mb-8 rounded border border-slate-200 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-medium text-slate-900">Status:</span>
        <StatusBadge
          label={milestoneStatusLabel(milestone.status)}
          tone={published ? 'green' : 'gray'}
        />
        {published ? (
          <Button
            variant="secondary"
            disabled={cannotUnpublish}
            onClick={() => setAction('unpublish')}
          >
            Unpublish
          </Button>
        ) : (
          <Button onClick={() => setAction('publish')}>Publish</Button>
        )}
      </div>
      {cannotUnpublish && (
        <p className="mt-2 text-sm text-slate-700">
          This milestone has submissions, so it cannot be unpublished.
        </p>
      )}
      {!published && (
        <p className="mt-2 text-sm text-slate-700">
          Save your changes first. Publishing needs a rubric whose total equals max marks and a
          deadline in the future.
        </p>
      )}
      {error && (
        <div role="alert" className="mt-3 rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <strong>Error: </strong>
          {error}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(action)}
        title={action === 'publish' ? 'Publish milestone?' : 'Unpublish milestone?'}
        message={
          action === 'publish'
            ? 'Students will see this milestone and can submit work.'
            : 'Students will no longer see this milestone.'
        }
        confirmText={action === 'publish' ? 'Publish' : 'Unpublish'}
        loading={busy}
        onConfirm={run}
        onCancel={() => setAction(null)}
      />
    </section>
  );
}
