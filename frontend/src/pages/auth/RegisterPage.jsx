import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateRegisterField, validateRegisterForm } from '../../utils/validators.js';

const FIELDS = [
  { name: 'fullName', label: 'Full name', autoComplete: 'name' },
  { name: 'studentId', label: 'Student ID', inputMode: 'numeric', hint: 'Exactly 11 digits.' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'githubUsername', label: 'GitHub username', autoComplete: 'off' },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    hint: '8–72 characters, with at least one letter and one digit.',
  },
  {
    name: 'confirmPassword',
    label: 'Confirm password',
    type: 'password',
    autoComplete: 'new-password',
  },
  {
    name: 'registrationCode',
    label: 'Registration code',
    autoComplete: 'off',
    hint: 'Ask your instructor for the code.',
  },
];

const CODE_FIELD = {
  EMAIL_TAKEN: ['email', 'This email is already registered.'],
  STUDENT_ID_TAKEN: ['studentId', 'This student ID is already registered.'],
  GITHUB_USERNAME_TAKEN: ['githubUsername', 'This GitHub username is already registered.'],
  INVALID_REGISTRATION_CODE: ['registrationCode', 'The registration code is incorrect.'],
};

const EMPTY = Object.fromEntries(FIELDS.map((f) => [f.name, '']));
const FIX_MESSAGE = 'Please correct the highlighted fields.';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    const next = { [name]: validateRegisterField(name, values) };
    if (name === 'password' && values.confirmPassword) {
      next.confirmPassword = validateRegisterField('confirmPassword', values);
    }
    setErrors((er) => ({ ...er, ...next }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateRegisterForm(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError(FIX_MESSAGE);
      return;
    }
    setLoading(true);
    setFormError('');
    try {
      await register({
        fullName: values.fullName.trim(),
        studentId: values.studentId.trim(),
        email: values.email.trim(),
        githubUsername: values.githubUsername.trim(),
        password: values.password,
        registrationCode: values.registrationCode.trim(),
      });
      toast.success('Account created. Welcome to CourseLens.');
    } catch (err) {
      const fields = { ...getFieldErrors(err) };
      const mapped = CODE_FIELD[err.code];
      if (mapped) fields[mapped[0]] = mapped[1];
      setErrors(fields);
      setFormError(Object.keys(fields).length ? FIX_MESSAGE : getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md py-6">
        <p className="mb-2 text-xl font-bold text-blue-700">CourseLens</p>
        <h1 className="mb-6 text-2xl font-semibold text-slate-900">Create a student account</h1>

        {formError && (
          <div
            role="alert"
            className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-800"
          >
            <strong>Error: </strong>
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {FIELDS.map(({ name, ...field }) => (
            <Input
              key={name}
              name={name}
              required
              value={values[name]}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors[name]}
              {...field}
            />
          ))}
          <Button type="submit" loading={loading} className="w-full">
            {loading ? 'Creating account' : 'Create account'}
          </Button>
        </form>

        <p className="mt-6">
          Already registered?{' '}
          <Link to="/login" className="inline-block py-2 font-medium text-blue-700 underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
