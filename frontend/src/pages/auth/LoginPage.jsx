import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout, { inputClass, PasswordToggle } from '../../components/auth/AuthLayout.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateEmail, validateLoginForm } from '../../utils/validators.js';

/* -------------------------------------------------------------------------- */
/*  Named palette — single source of truth for the login screen.              */
/* -------------------------------------------------------------------------- */
const COLORS = {
  gold: '#e8c97a',
  teal: '#5fa8bd',
  tealDeep: '#23718f',
  tealBright: '#2b82a3',
  tealDark: '#1d5068',
  tealDarker: '#123848',
  cardBg: '#0f2f3d',
};

const ICONS = {
  cap: 'M2 9l10-5 10 5-10 5L2 9zm4 2.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5M22 9v6',
  mail: 'M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zm-1 2l9 6 9-6',
  lock: 'M6 11h12a1 1 0 011 1v8a1 1 0 01-1 1H6a1 1 0 01-1-1v-8a1 1 0 011-1zm2 0V7a4 4 0 018 0v4',
  alert: 'M12 8v5m0 3.5v.01M12 3a9 9 0 110 18 9 9 0 010-18z',
  arrow: 'M5 12h14m-6-6l6 6-6 6',
};

const labelClass = 'mb-2 block px-1 text-sm font-medium text-slate-200';

/* -------------------------------------------------------------------------- */
/*  Primitives                                                                */
/* -------------------------------------------------------------------------- */
function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={ICONS[name]} />
    </svg>
  );
}

/* Icon that sits inside the left edge of an input and lights up on focus. */
function InputIcon({ name }) {
  return (
    <span
      className="pointer-events-none absolute inset-y-0 left-4 z-10 flex items-center
                 text-slate-400 transition-colors duration-300
                 group-focus-within:text-(--gold)"
      style={{ '--gold': COLORS.gold }}
    >
      <Icon name={name} />
    </span>
  );
}

function Banner({ tone, role, children }) {
  const tones = {
    warning: 'border-amber-300/30 bg-amber-400/10 text-amber-100',
    error: 'border-red-400/30 bg-red-500/10 text-red-100',
  };
  return (
    <div role={role}
      className={`mt-6 flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${tones[tone]}`}>
      <Icon name="alert" className="h-5 w-5 shrink-0" />
      <p className="min-w-0 wrap-break-word">{children}</p>
    </div>
  );
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 flex items-center gap-1.5 px-4 text-xs font-medium text-red-300">
      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-red-300" />
      {message}
    </p>
  );
}

/* Decorative arch motif — a subtle nod to a university gate. Purely visual. */
function ArchMotif() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg className="absolute -right-24 top-1/2 h-130 w-130 -translate-y-1/2 opacity-[0.07]"
        viewBox="0 0 200 200" fill="none">
        <path d="M40 200V90a60 60 0 01120 0v110" stroke={COLORS.gold} strokeWidth="1.2" />
        <path d="M60 200V96a40 40 0 0180 0v104" stroke={COLORS.gold} strokeWidth="1.2" />
        <path d="M80 200V102a20 20 0 0140 0v98" stroke={COLORS.gold} strokeWidth="1.2" />
      </svg>
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full blur-3xl"
        style={{ background: `${COLORS.tealDeep}33` }} />
      <div className="absolute -bottom-40 -right-20 h-96 w-96 rounded-full blur-3xl"
        style={{ background: `${COLORS.teal}1a` }} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */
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

  const inputVars = {
    '--teal': COLORS.teal,
    '--teal-dark': COLORS.tealDark,
    '--gold': COLORS.gold,
  };

  const inputTone =
    'border-(--teal)/30! bg-(--teal-dark)/40! text-white! focus:border-(--gold)! focus:ring-(--gold)/40!';

  return (
    <AuthLayout>
      <div className="relative">
        <ArchMotif />

        <div className="relative">
          {/* Header */}
          <header className="flex flex-col items-center text-center">
            <span
              className="flex h-16 w-16 items-center justify-center rounded-2xl
                         text-(--gold) ring-1 ring-inset ring-(--gold)/40"
              style={{
                '--gold': COLORS.gold,
                background: `linear-gradient(to bottom right, ${COLORS.tealDark}, ${COLORS.tealDarker})`,
              }}
            >
              <Icon name="cap" className="h-8 w-8" />
            </span>

            <div className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-(--teal)"
              style={{ '--teal': COLORS.teal }}>
              Student Portal
            </div>

            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-white">
              Welcome back
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-300">
              Sign in to continue to your dashboard.
            </p>
          </header>

          {sessionExpired && (
            <Banner tone="warning" role="status">
              Your session has expired. Please sign in again.
            </Banner>
          )}
          {formError && <Banner tone="error" role="alert">{formError}</Banner>}

          {/* Form card */}
          <form onSubmit={handleSubmit} noValidate
            className="mt-7 rounded-3xl border border-white/10 p-6
                       shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)] backdrop-blur-sm
                       sm:p-7 space-y-5"
            style={{ background: `${COLORS.cardBg}66` }}>
            {/* Email */}
            <div>
              <label htmlFor="login-email" className={labelClass}>Email</label>
              <div className="group relative">
                <InputIcon name="mail" />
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
                  placeholder="you@example.com"
                  value={values.email}
                  onChange={handleChange}
                  onBlur={handleEmailBlur}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? 'login-email-error' : undefined}
                  className={`${inputClass(errors.email)} pl-12 ${errors.email ? '' : inputTone}`}
                  style={inputVars}
                />
              </div>
              <FieldError id="login-email-error" message={errors.email} />
            </div>

            {/* Password */}
            <div>
              <div className="mb-2 flex items-center justify-between px-1">
                <label htmlFor="login-password" className="text-sm font-medium text-slate-200">
                  Password
                </label>
                <button type="button"
                  className="text-xs font-medium text-(--teal) transition-colors
                             hover:text-(--gold) focus:outline-none focus-visible:underline"
                  style={{ '--teal': COLORS.teal, '--gold': COLORS.gold }}>
                  Forgot?
                </button>
              </div>
              <div className="group relative">
                <InputIcon name="lock" />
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
                  className={`${inputClass(errors.password)} pl-12 pr-14 ${errors.password ? '' : inputTone}`}
                  style={inputVars}
                />
                <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
              </div>
              {capsLock && (
                <p id="login-caps-hint" role="status"
                  className="mt-2 flex items-center gap-1.5 px-4 text-xs font-medium text-amber-200">
                  <span aria-hidden="true" className="h-1 w-1 rounded-full bg-amber-200" />
                  Caps Lock is on.
                </p>
              )}
              <FieldError id="login-password-error" message={errors.password} />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading || undefined}
              className="group relative inline-flex h-12 w-full items-center justify-center gap-2
                         overflow-hidden rounded-full px-6 text-sm font-semibold text-white
                         shadow-[0_10px_30px_-10px_rgba(43,130,163,0.8)]
                         transition-all duration-200
                         hover:shadow-[0_14px_36px_-10px_rgba(95,168,189,0.75)]
                         focus:outline-none focus-visible:ring-2 focus-visible:ring-(--teal)
                         disabled:cursor-not-allowed disabled:opacity-60
                         motion-reduce:transition-none"
              style={{
                '--teal': COLORS.teal,
                background: `linear-gradient(to right, ${COLORS.tealDeep}, ${COLORS.tealBright})`,
              }}
            >
              <span aria-hidden="true"
                className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent
                           via-white/25 to-transparent transition-transform duration-700
                           group-hover:translate-x-full motion-reduce:hidden" />
              {loading && (
                <span aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40
                             border-t-white motion-reduce:animate-none" />
              )}
              <span className="relative">{loading ? 'Signing in…' : 'Sign in'}</span>
              {!loading && (
                <Icon name="arrow"
                  className="relative h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-7">
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-linear-to-r from-transparent via-white/15 to-white/15" />
              <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                or
              </span>
              <span className="h-px flex-1 bg-linear-to-l from-transparent via-white/15 to-white/15" />
            </div>

            <Link to="/register"
              className="group mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full
                         border border-(--teal)/50 bg-white/2 text-sm font-semibold text-white
                         transition-all duration-200
                         hover:border-(--gold)/70 hover:bg-(--teal-deep)/20
                         focus:outline-none focus-visible:ring-2 focus-visible:ring-(--teal)
                         motion-reduce:transition-none"
              style={{
                '--teal': COLORS.teal,
                '--gold': COLORS.gold,
                '--teal-deep': COLORS.tealDeep,
              }}>
              Create an account
              <Icon name="arrow"
                className="h-4 w-4 text-(--teal) transition-transform duration-200
                           group-hover:translate-x-0.5 group-hover:text-(--gold)"
                style={{ '--teal': COLORS.teal, '--gold': COLORS.gold }} />
            </Link>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}