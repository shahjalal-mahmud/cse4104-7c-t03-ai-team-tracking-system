import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateLoginForm } from '../../utils/validators.js';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateLoginForm(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    setFormError('');
    try {
      const user = await login(values.email.trim(), values.password);
      toast.success(`Welcome, ${user.fullName}.`);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <p className="mb-2 text-xl font-bold text-blue-700">CourseLens</p>
        <h1 className="mb-6 text-2xl font-semibold text-slate-900">Log in</h1>

        {params.get('reason') === 'expired' && !formError && (
          <div
            role="status"
            className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-amber-900"
          >
            Your session has expired. Please log in again.
          </div>
        )}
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
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={handleChange}
            error={errors.email}
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
          <Button type="submit" loading={loading} className="w-full">
            {loading ? 'Logging in' : 'Log in'}
          </Button>
        </form>

        <p className="mt-6">
          New student?{' '}
          <Link to="/register" className="inline-block py-2 font-medium text-blue-700 underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
