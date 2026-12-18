import { useState } from 'react';
import { authApi } from '../../api/authApi.js';
import Button from '../../components/common/Button.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import Input from '../../components/common/Input.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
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
    <div className="max-w-xl">
      <PageHeader title="Students" subtitle="Reset a student's password." />

      <p className="mb-4 rounded border border-slate-200 bg-slate-50 p-3">
        Tell the student the new password personally. They can change it after logging in.
      </p>

      {banner && (
        <div role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <strong>Error: </strong>
          {banner}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
        <Button type="submit" loading={saving}>
          Reset password
        </Button>
      </form>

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
