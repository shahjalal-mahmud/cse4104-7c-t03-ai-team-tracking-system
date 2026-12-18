import { useState } from 'react';
import { gradeApi } from '../../api/gradeApi.js';
import { milestoneApi } from '../../api/milestoneApi.js';
import Button from '../common/Button.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import EmptyState from '../common/EmptyState.jsx';
import ErrorState from '../common/ErrorState.jsx';
import Input from '../common/Input.jsx';
import Spinner from '../common/Spinner.jsx';
import Textarea from '../common/Textarea.jsx';
import { useToast } from '../common/Toast.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateComment, validateScore } from '../../utils/validators.js';
import GradeStatusBar from './GradeStatusBar.jsx';

const round2 = (n) => Math.round(n * 100) / 100;

function buildInitial(rubric, grade) {
  const scores = {};
  rubric.forEach((c) => {
    const s = grade?.scores?.find((x) => x.criterionId === c.id);
    scores[c.id] = {
      score: s?.score === null || s?.score === undefined ? '' : String(s.score),
      comment: s?.comment ?? '',
    };
  });
  return { scores, feedback: grade?.feedback ?? '' };
}

function localErrors(form, rubric, forApprove) {
  const errs = {};
  rubric.forEach((c) => {
    const f = form.scores[c.id];
    const e = {};
    const s = validateScore(f.score, c.maxPoints);
    if (s) e.score = s;
    else if (forApprove && f.score === '') e.score = 'Enter a score before approving.';
    const cm = validateComment(f.comment, false);
    if (cm) e.comment = cm;
    else if (forApprove && f.comment.trim().length < 10) {
      e.comment = 'Comment must be at least 10 characters before approving.';
    }
    if (e.score || e.comment) errs[c.id] = e;
  });
  if (form.feedback.length > 5000) errs.feedback = 'Feedback must be at most 5000 characters.';
  return errs;
}

function idsFromDetails(details) {
  const list =
    details?.criteria ?? details?.incomplete ?? details?.missing ?? details?.criterionIds;
  if (!Array.isArray(list) || list.length === 0) return null;
  return list.map((x) => (x && typeof x === 'object' ? (x.criterionId ?? x.id) : x));
}

function GradeEditor({ submission, milestone, grade, onSaved, onChanged }) {
  const toast = useToast();
  const rubric = [...(milestone.rubric ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const status = grade?.status ?? 'draft';
  const published = status === 'published';
  const approved = status === 'approved';

  const [initial] = useState(() => JSON.stringify(buildInitial(rubric, grade)));
  const [form, setForm] = useState(() => buildInitial(rubric, grade));
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [busy, setBusy] = useState('');
  const [confirm, setConfirm] = useState(null);

  const dirty = JSON.stringify(form) !== initial;
  const total = round2(
    rubric.reduce((sum, c) => {
      const raw = form.scores[c.id].score;
      const n = Number(raw);
      return raw !== '' && Number.isFinite(n) ? sum + n : sum;
    }, 0),
  );

  const setField = (id, key, value) => {
    setForm((f) => ({ ...f, scores: { ...f.scores, [id]: { ...f.scores[id], [key]: value } } }));
    setErrors((e) => (e[id]?.[key] ? { ...e, [id]: { ...e[id], [key]: '' } } : e));
  };

  const payload = () => ({
    feedback: form.feedback.trim(),
    scores: rubric.map((c) => ({
      criterionId: c.id,
      score: form.scores[c.id].score === '' ? null : Number(form.scores[c.id].score),
      comment: form.scores[c.id].comment.trim(),
    })),
  });

  const checkLocal = (forApprove) => {
    const errs = localErrors(form, rubric, forApprove);
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      setBanner('');
      return true;
    }
    setBanner(
      forApprove
        ? 'The grade is incomplete. Every criterion needs a score and a comment of at least 10 characters.'
        : 'Please fix the highlighted fields.',
    );
    return false;
  };

  const handleError = (err) => {
    const code = err?.code;
    if (code === 'GRADE_INCOMPLETE') {
      const local = localErrors(form, rubric, true);
      const ids = idsFromDetails(err.details);
      let next = local;
      if (ids) {
        next = {};
        ids.forEach((id) => {
          next[id] = local[id] ?? { score: 'This criterion is incomplete.' };
        });
      }
      setErrors(next);
      setBanner(
        'The grade is incomplete. Every criterion needs a score and a comment of at least 10 characters.',
      );
    } else if (code === 'GRADE_PUBLISHED' || code === 'INVALID_GRADE_TRANSITION') {
      toast.error(getErrorMessage(err));
      onSaved();
    } else if (code === 'VALIDATION_ERROR') {
      const next = {};
      const extra = [];
      Object.entries(getFieldErrors(err)).forEach(([key, msg]) => {
        const m = key.match(/scores\D*(\d+)\D*(score|comment)?/i);
        if (m && rubric[Number(m[1])]) {
          const id = rubric[Number(m[1])].id;
          next[id] = { ...next[id], [(m[2] || 'score').toLowerCase()]: msg };
        } else if (/feedback/i.test(key)) next.feedback = msg;
        else extra.push(msg);
      });
      setErrors(next);
      setBanner(extra.length ? extra.join(' ') : 'Please fix the highlighted fields.');
    } else {
      setBanner(getErrorMessage(err));
    }
  };

  const run = async (kind, fn, okMessage) => {
    setBusy(kind);
    setBanner('');
    try {
      await fn();
      toast.success(okMessage);
      onSaved();
      onChanged?.();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy('');
      setConfirm(null);
    }
  };

  const save = () => {
    if (!checkLocal(false)) return;
    run('save', () => gradeApi.save(submission.id, payload()), 'Grade saved.');
  };
  const askApprove = () => {
    if (checkLocal(true)) setConfirm('approve');
  };

  const confirmAction = () => {
    if (confirm === 'approve') {
      run(
        'approve',
        async () => {
          await gradeApi.save(submission.id, payload());
          await gradeApi.approve(submission.id);
        },
        'Grade approved.',
      );
    } else if (confirm === 'publish') {
      run('publish', () => gradeApi.publish(submission.id), 'Grade published.');
    } else if (confirm === 'unpublish') {
      run('unpublish', () => gradeApi.unpublish(submission.id), 'Grade unpublished.');
    }
  };

  const dialogs = {
    approve: {
      title: 'Approve this grade?',
      message: 'The current form will be saved first, then the grade will be approved.',
      confirmText: 'Approve',
    },
    publish: {
      title: 'Publish this grade?',
      message: 'The team will be able to see the scores and feedback.',
      confirmText: 'Publish',
    },
    unpublish: {
      title: 'Unpublish this grade?',
      message: 'Students will no longer see this grade.',
      confirmText: 'Unpublish',
      danger: true,
    },
  };
  const dlg = dialogs[confirm];
  const anyBusy = busy !== '';

  return (
    <div className="space-y-5">
      <GradeStatusBar grade={grade} />

      {banner && (
        <div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
          {banner}
        </div>
      )}
      {approved && (
        <p className="text-sm text-slate-700">
          Note: editing an approved grade and saving it returns it to Draft. You will need to
          approve it again.
        </p>
      )}
      {published && (
        <p className="text-sm text-slate-700">
          This grade is published and read-only. Unpublish it to make changes.
        </p>
      )}

      <ul className="space-y-4">
        {rubric.map((c) => (
          <li key={c.id} className="space-y-3 rounded border border-slate-200 p-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">{c.title}</h3>
              {c.description && <p className="text-slate-700">{c.description}</p>}
              <p className="text-sm text-slate-600">Max points: {c.maxPoints}</p>
            </div>
            <Input
              id={`score-${c.id}`}
              label={`Score (0 to ${c.maxPoints})`}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              max={c.maxPoints}
              value={form.scores[c.id].score}
              error={errors[c.id]?.score}
              disabled={published || anyBusy}
              onChange={(e) => setField(c.id, 'score', e.target.value)}
            />
            <Textarea
              id={`comment-${c.id}`}
              label="Comment"
              rows={3}
              hint={`${form.scores[c.id].comment.length}/1000 characters (at least 10 needed to approve)`}
              value={form.scores[c.id].comment}
              error={errors[c.id]?.comment}
              disabled={published || anyBusy}
              onChange={(e) => setField(c.id, 'comment', e.target.value)}
            />
          </li>
        ))}
      </ul>

      <p className="text-lg font-semibold text-slate-900">
        Total: {total} / {milestone.maxMarks}
      </p>

      <Textarea
        id="grade-feedback"
        label="Overall feedback"
        rows={5}
        hint={`${form.feedback.length}/5000 characters`}
        value={form.feedback}
        error={errors.feedback}
        disabled={published || anyBusy}
        onChange={(e) => {
          setForm((f) => ({ ...f, feedback: e.target.value }));
          setErrors((er) => (er.feedback ? { ...er, feedback: '' } : er));
        }}
      />

      <div className="flex flex-wrap gap-3">
        {published && (
          <Button
            variant="danger"
            loading={busy === 'unpublish'}
            disabled={anyBusy}
            onClick={() => setConfirm('unpublish')}
          >
            Unpublish
          </Button>
        )}
        {approved && (
          <>
            <Button
              variant="secondary"
              loading={busy === 'save'}
              disabled={anyBusy || !dirty}
              onClick={save}
            >
              Save changes
            </Button>
            <Button disabled={anyBusy || dirty} onClick={() => setConfirm('publish')}>
              Publish
            </Button>
          </>
        )}
        {!published && !approved && (
          <>
            <Button variant="secondary" loading={busy === 'save'} disabled={anyBusy} onClick={save}>
              Save draft
            </Button>
            <Button disabled={anyBusy} onClick={askApprove}>
              Approve
            </Button>
          </>
        )}
      </div>
      {approved && dirty && (
        <p className="text-sm text-slate-700">Save your changes before publishing.</p>
      )}

      <p className="text-sm text-slate-700">Students see the grade only after you publish it.</p>

      {dlg && (
        <ConfirmDialog
          open
          title={dlg.title}
          message={dlg.message}
          confirmText={dlg.confirmText}
          danger={dlg.danger}
          loading={anyBusy}
          onConfirm={confirmAction}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}

export default function GradeForm({ submission, onChanged }) {
  const {
    data: milestone,
    loading: mLoading,
    error: mError,
    reload: mReload,
  } = useApi(() => milestoneApi.get(submission.milestoneId), [submission.milestoneId]);
  const {
    data: grade,
    loading: gLoading,
    error: gError,
    reload: gReload,
  } = useApi(() => gradeApi.get(submission.id), [submission.id]);

  if ((mLoading && !milestone) || (gLoading && !grade)) return <Spinner />;
  if (mError && !milestone)
    return <ErrorState message={getErrorMessage(mError)} onRetry={mReload} />;
  if (gError && !grade) return <ErrorState message={getErrorMessage(gError)} onRetry={gReload} />;
  if (!milestone?.rubric?.length) {
    return (
      <EmptyState
        title="No rubric"
        message="This milestone has no rubric criteria, so it cannot be graded."
      />
    );
  }

  return (
    <GradeEditor
      key={`${grade?.id ?? 'new'}-${grade?.status ?? ''}-${grade?.updatedAt ?? ''}`}
      submission={submission}
      milestone={milestone}
      grade={grade}
      onSaved={gReload}
      onChanged={onChanged}
    />
  );
}
