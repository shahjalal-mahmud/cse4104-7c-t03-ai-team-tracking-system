import { useEffect, useRef, useState } from 'react';
import { aiApi } from '../../api/aiApi.js';
import { useApi } from '../../hooks/useApi.js';
import { usePolling } from '../../hooks/usePolling.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import Button from '../common/Button.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import EmptyState from '../common/EmptyState.jsx';
import ErrorState from '../common/ErrorState.jsx';
import Spinner from '../common/Spinner.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import { useToast } from '../common/Toast.jsx';

const POLL_MS = 3000;
const SEVERITY = {
  low: { label: 'Low', tone: 'gray' },
  medium: { label: 'Medium', tone: 'amber' },
  high: { label: 'High', tone: 'red' },
};
const FLAG_TYPES = {
  low_information_commit_messages: 'Low-information commit messages',
  off_topic_commits: 'Off-topic commits',
  repetitive_trivial_commits: 'Repetitive trivial commits',
};

function Evidence({ commit }) {
  const short = commit.sha.slice(0, 7);
  if (!/^https?:\/\//i.test(commit.htmlUrl ?? '')) return <code>{short}</code>;
  return (
    <a
      href={commit.htmlUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="font-mono text-blue-700 underline"
    >
      {short}
    </a>
  );
}

function ReviewResult({ review, onDismiss }) {
  const { result, flags } = review;
  return (
    <div className="space-y-5">
      <p className="text-xs text-slate-500">
        Requested {formatDate(review.createdAt)} · {review.model}
      </p>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Summary</h3>
        <p className="mt-1 text-sm text-slate-700">{result.summary}</p>
      </div>

      {result.memberSummaries.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Members</h3>
          <ul className="mt-2 space-y-2">
            {result.memberSummaries.map((m) => (
              <li key={m.label} className="rounded-xl border border-slate-200 p-3 text-sm">
                <p className="font-semibold text-slate-900">{m.member?.fullName ?? m.label}</p>
                <p className="mt-1 text-slate-700">{m.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Flags</h3>
        {flags.length === 0 ? (
          <p className="mt-1 text-sm text-slate-600">No flags raised.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {flags.map((flag) => (
              <li key={flag.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge {...SEVERITY[flag.severity]} />
                  <span className="font-semibold text-slate-900">{flag.title}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {FLAG_TYPES[flag.flagType] ?? flag.flagType} ·{' '}
                  {flag.member?.fullName ?? 'Not linked to a member'}
                </p>
                <p className="mt-2 text-slate-700">{flag.description}</p>
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  <span className="text-slate-500">Evidence:</span>
                  {flag.evidenceCommits.map((c) => (
                    <Evidence key={c.sha} commit={c} />
                  ))}
                </p>
              </li>
            ))}
          </ul>
        )}
        {result.droppedFlagCount > 0 && (
          <p className="mt-2 text-xs text-slate-500">
            Flags removed for lacking valid evidence: {result.droppedFlagCount}
          </p>
        )}
      </div>

      <Button variant="secondary" onClick={onDismiss}>
        Dismiss review
      </Button>
    </div>
  );
}

export default function AiReviewPanel({ submissionId, onChanged }) {
  const toast = useToast();
  const { data, loading, error, reload } = useApi(
    () => aiApi.list(submissionId),
    [submissionId],
  );
  const [requesting, setRequesting] = useState(false);
  const [dismissId, setDismissId] = useState(null);
  const [dismissing, setDismissing] = useState(false);

  const reviews = data ?? [];
  const latest = reviews[0];
  const completed = reviews.find((r) => r.status === 'completed');
  const pending = reviews.some((r) => r.status === 'pending');

  usePolling(reload, POLL_MS, !pending);

  // Refresh the page's status badge when a pending review finishes.
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending) onChanged?.();
    wasPending.current = pending;
  }, [pending, onChanged]);

  async function requestReview() {
    setRequesting(true);
    try {
      await aiApi.request(submissionId);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (err?.code === 'AI_REVIEW_IN_PROGRESS') reload();
    } finally {
      setRequesting(false);
    }
  }

  async function dismissReview() {
    setDismissing(true);
    try {
      await aiApi.dismiss(dismissId);
      toast.success('AI review dismissed.');
      reload();
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDismissing(false);
      setDismissId(null);
    }
  }

  if (loading && !data) return <Spinner />;
  if (error && !data) return <ErrorState message={getErrorMessage(error)} onRetry={reload} />;

  return (
    <div className="space-y-4">
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        AI-generated and advisory only. Check the evidence before relying on it. It does not set or
        change any grade.
      </p>

      {error && <ErrorState message={getErrorMessage(error)} onRetry={reload} />}

      {latest?.status !== 'failed' && (
        <Button onClick={requestReview} loading={requesting} disabled={pending}>
          {latest ? 'Request new review' : 'Request AI review'}
        </Button>
      )}

      {!latest && (
        <EmptyState title="No AI review yet" message="Request one to see a summary and flags." />
      )}

      {pending && <Spinner label="The AI review is running…" />}

      {latest?.status === 'failed' && (
        <div className="space-y-2">
          <ErrorState message={getErrorMessage({ code: latest.errorCode })} />
          <p className="wrap-break-word text-xs text-slate-500">{latest.errorMessage}</p>
          <Button onClick={requestReview} loading={requesting}>
            Retry
          </Button>
        </div>
      )}

      {completed && (
        <ReviewResult review={completed} onDismiss={() => setDismissId(completed.id)} />
      )}

      <ConfirmDialog
        open={dismissId !== null}
        title="Dismiss this AI review?"
        message="It stays stored but is hidden from this page."
        confirmText="Dismiss"
        onConfirm={dismissReview}
        onCancel={() => setDismissId(null)}
        loading={dismissing}
      />
    </div>
  );
}