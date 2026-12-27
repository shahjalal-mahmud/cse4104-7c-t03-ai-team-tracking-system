import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout, { inputClass, PasswordToggle } from '../../components/auth/AuthLayout.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateEmail, validateLoginForm } from '../../utils/validators.js';

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 px-2 text-xs font-medium text-red-300">
      {message}
    </p>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  /* Autofocus only with a mouse or trackpad, so phones don't open the keyboard on load. */
  useEffect(() => {
    if (window.matchMedia?.('(pointer: fine)').matches) emailRef.current?.focus();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
    setFormError('');
  };

  /* Check the format once the user leaves the field, never while they type. */
  const handleEmailBlur = () => {
    if (!values.email.trim()) return;
    setErrors((er) => ({ ...er, email: validateEmail(values.email) }));
  };

  const checkCapsLock = (e) => setCapsLock(Boolean(e.getModifierState?.('CapsLock')));

  const focusFirstError = (found) => {
    if (found.email) emailRef.current?.focus();
    else if (found.password) passwordRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const found = validateLoginForm(values);
    if (!found.email) {
      const formatError = validateEmail(values.email);
      if (formatError) found.email = formatError;
    }
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }

    setLoading(true);
    try {
      const user = await login(values.email.trim(), values.password);
      toast.success(`Welcome, ${user.fullName}.`);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      setFormError(getErrorMessage(err));
      setLoading(false);
      if (err?.code === 'INVALID_CREDENTIALS') {
        passwordRef.current?.focus();
        passwordRef.current?.select();
      } else {
        focusFirstError(fieldErrors);
      }
    }
  };

  const sessionExpired = params.get('reason') === 'expired' && !formError;

  return (
    <AuthLayout>
          <h2 className="text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Sign <span className="underline decoration-blue-300 decoration-2 underline-offset-4">in</span>
          </h2>
          <p className="mt-2 text-center text-sm text-slate-300">
            Welcome back to your student portal.
          </p>

          {sessionExpired && (
            <div role="status"
              className="mt-5 rounded-xl border border-amber-300/40 bg-amber-400/15
                         px-4 py-3 text-sm text-amber-100">
              Your session has expired. Please log in again.
            </div>
          )}
          {formError && (
            <div role="alert"
              className="mt-5 wrap-break-word rounded-xl border border-red-400/40 bg-red-500/15
                         px-4 py-3 text-sm text-red-100">
              <strong className="font-semibold">Error: </strong>
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label htmlFor="login-email"
                className="mb-1.5 block text-sm font-medium text-white/90">
                Email
              </label>
              <input
                ref={emailRef}
                id="login-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                required
                readOnly={loading}
                placeholder="Enter your email"
                value={values.email}
                onChange={handleChange}
                onBlur={handleEmailBlur}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
                className={inputClass(errors.email)}
              />
              <FieldError id="login-email-error" message={errors.email} />
            </div>

            <div>
              <label htmlFor="login-password"
                className="mb-1.5 block text-sm font-medium text-white/90">
                Password
              </label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  required
                  readOnly={loading}
                  placeholder="Enter your password"
                  value={values.password}
                  onChange={handleChange}
                  onKeyDown={checkCapsLock}
                  onKeyUp={checkCapsLock}
                  onBlur={() => setCapsLock(false)}
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={
                    [errors.password && 'login-password-error', capsLock && 'login-caps-hint']
                      .filter(Boolean)
                      .join(' ') || undefined
                  }
                  className={`${inputClass(errors.password)} pr-14`}
                />
                <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
              </div>
              {capsLock && (
                <p id="login-caps-hint" role="status"
                  className="mt-1.5 px-2 text-xs font-medium text-amber-200">
                  Caps Lock is on.
                </p>
              )}
              <FieldError id="login-password-error" message={errors.password} />
            </div>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading || undefined}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full
                         bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg
                         shadow-blue-950/40 transition hover:bg-blue-500 active:scale-[0.99]
                         focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300
                         disabled:cursor-not-allowed disabled:opacity-60
                         motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              {loading && (
                <span aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40
                             border-t-white motion-reduce:animate-none" />
              )}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-300">
            New student?{' '}
            <Link to="/register"
              className="inline-block py-2 font-medium text-blue-300 underline-offset-4
                         hover:underline focus:outline-none focus-visible:underline">
              Create an account
            </Link>
          </p>
    </AuthLayout>
  );
}