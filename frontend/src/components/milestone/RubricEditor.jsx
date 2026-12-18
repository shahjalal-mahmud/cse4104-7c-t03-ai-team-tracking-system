import { useState } from 'react';
import { milestoneApi } from '../../api/milestoneApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import Textarea from '../common/Textarea.jsx';
import { useToast } from '../common/Toast.jsx';

const FIX_MESSAGE = 'Please correct the highlighted fields.';
let counter = 0;
const nextRid = () => ++counter;
const round2 = (n) => Math.round(Number(n) * 100) / 100;
const fmt = (n) => String(round2(n));

const toRows = (m) =>
  [...(m.rubric ?? [])]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({
      rid: nextRid(),
      title: c.title,
      description: c.description ?? '',
      maxPoints: String(c.maxPoints),
    }));

function validateRows(rows) {
  const found = {};
  rows.forEach((r) => {
    const e = {};
    const title = r.title.trim();
    if (!title) e.title = 'Title is required.';
    else if (title.length < 2 || title.length > 100) e.title = 'Title must be 2–100 characters.';
    const pts = String(r.maxPoints).trim();
    if (!pts) e.maxPoints = 'Points are required.';
    else if (!Number.isFinite(Number(pts)) || Number(pts) <= 0) {
      e.maxPoints = 'Points must be greater than 0.';
    }
    if (Object.keys(e).length) found[r.rid] = e;
  });
  return found;
}

export default function RubricEditor({ milestone, onSaved }) {
  const toast = useToast();
  const locked = Boolean(milestone.hasSubmissions);
  const [rows, setRows] = useState(() => toRows(milestone));
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [saving, setSaving] = useState(false);

  const total = round2(
    rows.reduce(
      (sum, r) => sum + (Number.isFinite(Number(r.maxPoints)) ? Number(r.maxPoints) : 0),
      0,
    ),
  );
  const max = round2(milestone.maxMarks);
  const matches = total === max;

  const update = (rid, patch) => {
    setRows((list) => list.map((r) => (r.rid === rid ? { ...r, ...patch } : r)));
    setErrors((er) => (er[rid] ? { ...er, [rid]: {} } : er));
  };

  const addRow = () =>
    setRows((list) => [...list, { rid: nextRid(), title: '', description: '', maxPoints: '' }]);

  const removeRow = (rid) => setRows((list) => list.filter((r) => r.rid !== rid));

  const save = async (e) => {
    e.preventDefault();
    const found = validateRows(rows);
    setErrors(found);
    if (Object.keys(found).length) {
      setBanner(FIX_MESSAGE);
      return;
    }
    setBanner('');
    setSaving(true);
    try {
      await milestoneApi.setRubric(
        milestone.id,
        rows.map((r) => ({
          title: r.title.trim(),
          description: r.description.trim(),
          maxPoints: Number(r.maxPoints),
        })),
      );
      toast.success('Rubric saved.');
      onSaved?.();
    } catch (err) {
      const extra = Object.values(getFieldErrors(err)).join(' ');
      setBanner([getErrorMessage(err), extra].filter(Boolean).join(' '));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="rubric" className="mb-8">
      <h2 id="rubric" className="mb-1 text-xl font-semibold text-slate-900">
        Rubric
      </h2>
      <p className="mb-3 text-slate-700">
        The points of all criteria must add up to the max marks before the milestone can be
        published.
      </p>

      {locked && (
        <div
          role="status"
          className="mb-3 rounded border border-amber-300 bg-amber-50 p-3 text-amber-900"
        >
          This milestone has submissions, so the rubric cannot be changed.
        </div>
      )}
      {banner && (
        <div role="alert" className="mb-3 rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <strong>Error: </strong>
          {banner}
        </div>
      )}

      <form onSubmit={save} noValidate className="space-y-4">
        {rows.length === 0 && <p className="text-slate-600">No criteria yet.</p>}
        {rows.map((r, i) => {
          const er = errors[r.rid] ?? {};
          return (
            <fieldset key={r.rid} disabled={locked} className="rounded border border-slate-200 p-4">
              <legend className="px-1 font-semibold text-slate-900">Criterion {i + 1}</legend>
              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  className="sm:col-span-2"
                  label="Title"
                  required
                  value={r.title}
                  error={er.title}
                  onChange={(e) => update(r.rid, { title: e.target.value })}
                />
                <Input
                  label="Max points"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  required
                  value={r.maxPoints}
                  error={er.maxPoints}
                  onChange={(e) => update(r.rid, { maxPoints: e.target.value })}
                />
                <Textarea
                  className="sm:col-span-3"
                  label="Description"
                  rows={2}
                  value={r.description}
                  onChange={(e) => update(r.rid, { description: e.target.value })}
                />
              </div>
              <div className="mt-2 flex justify-end">
                <Button
                  variant="secondary"
                  aria-label={`Remove criterion ${i + 1}`}
                  onClick={() => removeRow(r.rid)}
                >
                  Remove
                </Button>
              </div>
            </fieldset>
          );
        })}

        <p
          aria-live="polite"
          className={`text-lg font-semibold ${matches ? 'text-green-800' : 'text-red-700'}`}
        >
          Total {fmt(total)} / {fmt(max)}{' '}
          <span className="text-base font-medium">
            ({matches ? 'matches max marks' : 'must equal max marks'})
          </span>
        </p>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={addRow} disabled={locked}>
            Add criterion
          </Button>
          <Button type="submit" loading={saving} disabled={locked}>
            Save rubric
          </Button>
        </div>
      </form>
    </section>
  );
}
