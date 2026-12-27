import { useState } from 'react';
import { authApi } from '../../api/authApi.js';
import Button from '../../components/common/Button.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import Input from '../../components/common/Input.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateConfirm, validatePassword, validateStudentId } from '../../utils/validators.js';

const EMPTY = { studentId: '', newPassword: '', confirmPassword: '' };
const FIX_MESSAGE = 'Please correct the highlighted fields.';

const validateField = (name, v) => {
  if (name === 'studentId') return validateStudentId(v.studentId);
  if (name === 'newPassword') return validatePassword(v.newPassword);
  return validateConfirm(v.newPassword, v.confirmPassword);
};

/* ---------- Icons ---------- */
const SparkIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
  </svg>
);

const InfoIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4M12 8h.01" />
  </svg>
);

const AlertIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v4M12 17h.01" />
  </svg>
);

const KeyIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="7.5" cy="15.5" r="5.5" />
    <path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3" />
  </svg>
);

export default function StudentsPage() {
  const toast = useToast();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    const next = { [name]: validateField(name, values) };
    if (name === 'newPassword' && values.confirmPassword) {
      next.confirmPassword = validateField('confirmPassword', values);
    }
    setErrors((er) => ({ ...er, ...next }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = {};
    ['studentId', 'newPassword', 'confirmPassword'].forEach((name) => {
      const msg = validateField(name, values);
      if (msg) found[name] = msg;
    });
    setErrors(found);
    if (Object.keys(found).length) {
      setBanner(FIX_MESSAGE);
      return;
    }
    setBanner('');
    setConfirmOpen(true);
  };

  const send = async () => {
    setSaving(true);
    try {
      await authApi.resetStudentPassword(values.studentId.trim(), values.newPassword);
      toast.success('Password updated.');
      setValues(EMPTY);
      setErrors({});
      setBanner('');
    } catch (err) {
      const message = getErrorMessage(err);
      if (err.code === 'STUDENT_NOT_FOUND') {
        setErrors({ studentId: message });
        setBanner(FIX_MESSAGE);
      } else {
        const fields = getFieldErrors(err);
        const mapped = { ...fields };
        if (fields.newPassword === undefined && fields.password)
          mapped.newPassword = fields.password;
        setErrors(mapped);
        setBanner(Object.keys(fields).length ? FIX_MESSAGE : message);
      }
      toast.error(message);
    } finally {
      setConfirmOpen(false);
      setSaving(false);
    }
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
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase
                          tracking-widest text-blue-200/80">
            <SparkIcon className="h-3.5 w-3.5" />
            Student accounts
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Students</h1>
          <p className="mt-2 text-sm text-blue-100/70">
            Reset a student's password. Share the new password privately after updating.
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* ===== Form card ===== */}
        <section className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100
                            bg-linear-to-r from-slate-50/80 to-white px-5 py-4 sm:px-6">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl
                               bg-linear-to-br from-blue-500 to-indigo-500 text-white shadow-sm">
                <KeyIcon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#0B1F3A]">Reset password</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Identify the student and set a new password
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {banner && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200
                             bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <strong className="font-semibold">Error: </strong>
                    {banner}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <Input
                  label="Student ID"
                  name="studentId"
                  inputMode="numeric"
                  required
                  hint="Exactly 11 digits."
                  value={values.studentId}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.studentId}
                />
                <Input
                  label="New password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  hint="8–72 characters, with at least one letter and one digit."
                  value={values.newPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.newPassword}
                />
                <Input
                  label="Confirm new password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={values.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.confirmPassword}
                />

                <div className="pt-1">
                  <Button type="submit" loading={saving}>
                    Reset password
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* ===== Info sidebar ===== */}
        <aside className="lg:col-span-5">
          <div className="space-y-4">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center
                                 rounded-xl bg-white text-blue-600 ring-1 ring-blue-100">
                  <InfoIcon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#0B1F3A]">
                    Personal delivery
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Tell the student the new password personally. They can change it
                    after logging in.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-[#0B1F3A]">Password rules</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  Exactly 11-digit student ID
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  8–72 characters long
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  At least one letter and one digit
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Reset password?"
        message={`Set a new password for student ID ${values.studentId.trim()}? The old password will stop working.`}
        confirmText="Reset password"
        danger
        loading={saving}
        onConfirm={send}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}