import { useState } from 'react';
import { milestoneApi } from '../../api/milestoneApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { required, validateDocKey, validateFilenamePattern } from '../../utils/validators.js';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import { useToast } from '../common/Toast.jsx';

const SAMPLE_TEAM = 'CSE4104-7C-T03';
const FIX_MESSAGE = 'Please correct the highlighted fields.';
let counter = 0;
const nextRid = () => ++counter;

const toRows = (m) =>
  [...(m.documents ?? [])]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((d) => ({
      rid: nextRid(),
      key: d.key,
      label: d.label,
      filenamePattern: d.filenamePattern,
      isRequired: Boolean(d.isRequired),
    }));

function validateRows(rows) {
  const found = {};
  rows.forEach((r, i) => {
    const e = {};
    const keyMsg = validateDocKey(r.key);
    if (keyMsg) e.key = keyMsg;
    else if (rows.some((o, j) => j !== i && o.key.trim() === r.key.trim())) {
      e.key = 'Each key must be unique.';
    }
    const labelMsg = required(r.label, 'Label');
    if (labelMsg) e.label = labelMsg;
    const patternMsg = validateFilenamePattern(r.filenamePattern);
    if (patternMsg) e.filenamePattern = patternMsg;
    if (Object.keys(e).length) found[r.rid] = e;
  });
  return found;
}

export default function DocumentRequirementsEditor({ milestone, onSaved }) {
  const toast = useToast();
  const locked = Boolean(milestone.hasSubmissions);
  const [rows, setRows] = useState(() => toRows(milestone));
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (rid, patch) => {
    setRows((list) => list.map((r) => (r.rid === rid ? { ...r, ...patch } : r)));
    setErrors((er) => (er[rid] ? { ...er, [rid]: {} } : er));
  };

  const addRow = () =>
    setRows((list) => [
      ...list,
      { rid: nextRid(), key: '', label: '', filenamePattern: '', isRequired: true },
    ]);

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
      await milestoneApi.setDocuments(
        milestone.id,
        rows.map((r) => ({
          key: r.key.trim(),
          label: r.label.trim(),
          filenamePattern: r.filenamePattern.trim(),
          isRequired: r.isRequired,
        })),
      );
      toast.success('Required documents saved.');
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
    <section aria-labelledby="documents" className="mb-8">
      <h2 id="documents" className="mb-1 text-xl font-semibold text-slate-900">
        Required documents
      </h2>
      <p className="mb-3 text-slate-700">
        Use {'{TEAM}'} for the team name. The pattern must end with .pdf or .docx, e.g.
        {' {TEAM}_Proposal.pdf'}
      </p>

      {locked && (
        <div
          role="status"
          className="mb-3 rounded border border-amber-300 bg-amber-50 p-3 text-amber-900"
        >
          This milestone has submissions, so the required documents cannot be changed.
        </div>
      )}
      {banner && (
        <div role="alert" className="mb-3 rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <strong>Error: </strong>
          {banner}
        </div>
      )}

      <form onSubmit={save} noValidate className="space-y-4">
        {rows.length === 0 && <p className="text-slate-600">No documents are required yet.</p>}
        {rows.map((r, i) => {
          const er = errors[r.rid] ?? {};
          const preview = r.filenamePattern.trim().replaceAll('{TEAM}', SAMPLE_TEAM);
          return (
            <fieldset key={r.rid} disabled={locked} className="rounded border border-slate-200 p-4">
              <legend className="px-1 font-semibold text-slate-900">Document {i + 1}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Key"
                  required
                  hint="Lowercase, e.g. proposal."
                  value={r.key}
                  error={er.key}
                  onChange={(e) => update(r.rid, { key: e.target.value })}
                />
                <Input
                  label="Label"
                  required
                  value={r.label}
                  error={er.label}
                  onChange={(e) => update(r.rid, { label: e.target.value })}
                />
                <Input
                  className="sm:col-span-2"
                  label="File name pattern"
                  required
                  value={r.filenamePattern}
                  error={er.filenamePattern}
                  onChange={(e) => update(r.rid, { filenamePattern: e.target.value })}
                />
              </div>
              {preview && (
                <p className="mt-2 break-all text-sm text-slate-700">
                  Preview: <code>{preview}</code>
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <label className="flex min-h-11 items-center gap-3 font-medium text-slate-900">
                  <input
                    type="checkbox"
                    checked={r.isRequired}
                    onChange={(e) => update(r.rid, { isRequired: e.target.checked })}
                    className="h-5 w-5"
                  />
                  Required
                </label>
                <Button
                  variant="secondary"
                  aria-label={`Remove document ${i + 1}`}
                  onClick={() => removeRow(r.rid)}
                >
                  Remove
                </Button>
              </div>
            </fieldset>
          );
        })}

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={addRow} disabled={locked}>
            Add document
          </Button>
          <Button type="submit" loading={saving} disabled={locked}>
            Save documents
          </Button>
        </div>
      </form>
    </section>
  );
}
