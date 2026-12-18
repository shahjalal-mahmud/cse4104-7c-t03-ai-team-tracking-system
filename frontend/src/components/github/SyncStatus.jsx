import { useEffect, useRef, useState } from 'react';
import { githubApi } from '../../api/githubApi.js';
import { useApi } from '../../hooks/useApi.js';
import { usePolling } from '../../hooks/usePolling.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import Button from '../common/Button.jsx';
import ErrorState from '../common/ErrorState.jsx';
import Spinner from '../common/Spinner.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import { useToast } from '../common/Toast.jsx';

const STATUS = {
  queued: ['Queued', 'amber'],
  running: ['Running', 'blue'],
  completed: ['Completed', 'green'],
  failed: ['Failed', 'red'],
};

const runError = (run) => getErrorMessage({ code: run.errorCode, message: run.errorMessage });

export default function SyncStatus({ teamId, canSync = false }) {
  const toast = useToast();
  const {
    data: run,
    loading,
    error,
    reload,
  } = useApi(() => githubApi.getLatestRun(teamId), [teamId]);
  const [starting, setStarting] = useState(false);
  const watching = useRef(false);
  const status = run?.status;
  const active = status === 'queued' || status === 'running';

  usePolling(reload, 3000, !active);

  useEffect(() => {
    if (active) {
      watching.current = true;
      return;
    }
    if (!watching.current || !run) return;
    if (status === 'completed') {
      watching.current = false;
      toast.success('GitHub sync completed.');
    } else if (status === 'failed') {
      watching.current = false;
      toast.error(`GitHub sync failed. ${runError(run)}`);
    }
  }, [active, status, run, toast]);

  const start = async () => {
    setStarting(true);
    try {
      await githubApi.sync(teamId);
      watching.current = true;
      toast.success('Sync started.');
      reload();
    } catch (err) {
      if (err.code === 'SYNC_IN_PROGRESS') {
        watching.current = true;
        toast.error(getErrorMessage(err));
        reload();
      } else if (err.code === 'SYNC_COOLDOWN') {
        const secs = err.details?.retryAfterSeconds;
        toast.error(
          secs ? `Please wait ${secs} seconds before syncing again.` : getErrorMessage(err),
        );
      } else {
        toast.error(getErrorMessage(err));
      }
    } finally {
      setStarting(false);
    }
  };

  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={reload} />;
  if (loading && !run) return <Spinner label="Loading sync status…" />;

  const [label, tone] = STATUS[status] ?? [status ?? '—', 'gray'];

  return (
    <div className="rounded border border-slate-200 p-4">
      <div aria-live="polite">
        {!run ? (
          <p>No sync has been run yet.</p>
        ) : (
          <dl className="grid gap-3 sm:grid-cols-4">
            <div>
              <dt className="text-sm text-slate-600">Status</dt>
              <dd>
                <StatusBadge label={label} tone={tone} />
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate-600">Last finished</dt>
              <dd className="font-medium">{run.finishedAt ? formatDate(run.finishedAt) : '—'}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-600">Commits found</dt>
              <dd className="font-medium">{run.commitsFound ?? 0}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-600">New commits</dt>
              <dd className="font-medium">{run.commitsNew ?? 0}</dd>
            </div>
          </dl>
        )}
        {run?.truncated && (
          <p className="mt-3 text-amber-900">
            Some older commits were not included (limit reached)
          </p>
        )}
        {status === 'failed' && (
          <p role="alert" className="mt-3 font-medium text-red-800">
            Error: {runError(run)}
          </p>
        )}
      </div>
      {canSync && (
        <div className="mt-4">
          <Button onClick={start} loading={starting} disabled={active}>
            {active ? 'Syncing…' : 'Sync now'}
          </Button>
        </div>
      )}
    </div>
  );
}
