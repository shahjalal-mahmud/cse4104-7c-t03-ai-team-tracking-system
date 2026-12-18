import { useState } from 'react';
import { Link } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import { fromLocalInputValue, toLocalInputValue } from '../../utils/dates.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateMaxMarks, validateMilestoneTitle, validateWeek } from '../../utils/validators.js';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import Textarea from '../common/Textarea.jsx';
import { useToast } from '../common/Toast.jsx';

const FIX_MESSAGE = 'Please correct the highlighted fields.';
const LOCKED_MESSAGE = 'This milestone has submissions, so this change is not allowed.';

const validateDeadline = (value) => {
  if (!value) return 'Deadline is required.';
  return fromLocalInputValue(value) ? '' : 'Enter a valid date and time.';
};

const VALIDATORS = {
  weekNumber: (v) => validateWeek(v.weekNumber),
  title: (v) => validateMilestoneTitle(v.title),
  deadline: (v) => validateDeadline(v.deadline),
  maxMarks: (v) => validateMaxMarks(v.maxMarks),
};

const initialValues = (m) => ({
  weekNumber: m ? String(m.weekNumber) : '',
  title: m?.title ?? '',
  description: m?.description ?? '',
  guidelines: m?.guidelines ?? '',
  deadline: m ? toLocalInputValue(m.deadline) : '',
  maxMarks: m ? String(m.maxMarks) : '',
  requireLiveUrl: Boolean(m?.requireLiveUrl),
});

export default function MilestoneForm({ milestone, onSaved, onLocked }) {
  const toast = useToast();
  const isNew = !milestone;
  const locked = Boolean(milestone?.hasSubmissions);
  const [values, setValues] = useState(() => initialValues(milestone));
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    const check = VALIDATORS[name];
    if (check) setErrors((er) => ({ ...er, [name]: check(values) }));
  };

  const buildPayload = () => {
    const common = {
      title: values.title.trim(),
      description: values.description.trim(),
      guidelines: values.guidelines.trim(),
      deadline: fromLocalInputValue(values.deadline),
    };
    if (locked) return common;
    return {
      ...common,
      weekNumber: Number(values.weekNumber),
      maxMarks: Number(values.maxMarks),
      requireLiveUrl: values.requireLiveUrl,
    };
  };

  const handleError = (err) => {
    const message = getErrorMessage(err);
    if (err.code === 'MILESTONE_WEEK_TAKEN') {
      setErrors({ weekNumber: message });
      setBanner(FIX_MESSAGE);
    } else if (err.code === 'MILESTONE_LOCKED') {
      setBanner(LOCKED_MESSAGE);
      onLocked?.();
    } else if (err.code === 'VALIDATION_ERROR') {
      const fields = getFieldErrors(err);
      if (Object.keys(fields).length) {
        setErrors(fields);
        setBanner(FIX_MESSAGE);
      } else if (/deadline/i.test(err.message ?? '')) {
        setErrors({ deadline: err.message });
        setBanner(FIX_MESSAGE);
      } else {
        setBanner(message);
      }
    } else {
      setBanner(message);
    }
    toast.error(err.code === 'MILESTONE_LOCKED' ? LOCKED_MESSAGE : message);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    Object.entries(VALIDATORS).forEach(([name, check]) => {
      if (locked && (name === 'weekNumber' || name === 'maxMarks')) return;
      const msg = check(values);
      if (msg) found[name] = msg;
    });
    setErrors(found);
    if (Object.keys(found).length) {
      setBanner(FIX_MESSAGE);
      return;
    }
    setBanner('');
    setSaving(true);
    try {
      const body = buildPayload();
      const { data } = isNew
        ? await milestoneApi.create(body)
        : await milestoneApi.update(milestone.id, body);
      toast.success(isNew ? 'Milestone created.' : 'Milestone saved.');
      onSaved(data);
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-4">
      {locked && (
        <div
          role="status"
          className="rounded border border-amber-300 bg-amber-50 p-3 text-amber-900"
        >
          This milestone has submissions. Only title, description, guidelines and deadline can be
          changed.
        </div>
      )}
      {banner && (
        <div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <strong>Error: </strong>
          {banner}
        </div>
      )}

      <Input
        label="Week number"
        name="weekNumber"
        type="number"
        min="1"
        max="14"
        step="1"
        inputMode="numeric"
        required
        hint="A whole number from 1 to 14."
        disabled={locked}
        value={values.weekNumber}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.weekNumber}
      />
      <Input
        label="Title"
        name="title"
        required
        hint="3–150 characters."
        value={values.title}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.title}
      />
      <Textarea
        label="Description"
        name="description"
        value={values.description}
        onChange={handleChange}
        error={errors.description}
      />
      <Textarea
        label="Guidelines"
        name="guidelines"
        rows={6}
        value={values.guidelines}
        onChange={handleChange}
        error={errors.guidelines}
      />
      <Input
        label="Deadline"
        name="deadline"
        type="datetime-local"
        required
        hint="Time zone: Asia/Dhaka (Bangladesh time)."
        value={values.deadline}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.deadline}
      />
      <Input
        label="Max marks"
        name="maxMarks"
        type="number"
        min="0"
        step="0.01"
        inputMode="decimal"
        required
        hint="Greater than 0. The rubric total must equal this value."
        disabled={locked}
        value={values.maxMarks}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.maxMarks}
      />

      <div>
        <label className="flex min-h-11 items-center gap-3 font-medium text-slate-900">
          <input
            type="checkbox"
            name="requireLiveUrl"
            checked={values.requireLiveUrl}
            onChange={handleChange}
            disabled={locked}
            className="h-5 w-5"
          />
          Require live URL
        </label>
        {errors.requireLiveUrl && (
          <p role="alert" className="mt-1 text-sm font-medium text-red-700">
            {errors.requireLiveUrl}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Link
          to="/instructor/milestones"
          className="inline-flex min-h-11 items-center justify-center rounded border border-slate-300 bg-white px-4 py-2 font-medium text-slate-800 hover:bg-slate-50"
        >
          Back to milestones
        </Link>
        <Button type="submit" loading={saving}>
          {isNew ? 'Create milestone' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
