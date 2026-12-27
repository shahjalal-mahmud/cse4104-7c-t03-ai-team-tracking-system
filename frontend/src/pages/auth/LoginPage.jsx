import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useToast } from '../../components/common/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateLoginForm } from '../../utils/validators.js';

/* ---------- Inline icons ---------- */
const GraduationCapIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22 10 12 5 2 10l10 5 10-5Z" />
    <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
  </svg>
);

const ChartIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" />
  </svg>
);

const BellIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
  </svg>
);

const ShieldIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const EyeIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M9.9 4.2A10.9 10.9 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-3.2 4.3" />
    <path d="M6.6 6.6A17.6 17.6 0 0 0 2 12s3.5 8 10 8a10.4 10.4 0 0 0 5.4-1.6" />
    <path d="m2 2 20 20" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
);

const FacebookIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.3-1.5 1.6-1.5h1.6V4.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.3H7.5V14h2.8v8h3.2Z" />
  </svg>
);

const InstagramIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
  </svg>
);

const PinterestIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.3-.9 3.5-.2 1 .5 1.9 1.6 1.9 1.9 0 3.3-2.5 3.3-5.4 0-2.3-1.6-3.9-3.9-3.9-2.7 0-4.3 2-4.3 4.1 0 .8.3 1.7.7 2.2.1.1.1.2.1.3l-.3 1.1c0 .2-.2.3-.4.2-1.2-.6-2-2.4-2-3.9 0-3.2 2.3-6.2 6.8-6.2 3.5 0 6.3 2.5 6.3 5.9 0 3.5-2.2 6.4-5.3 6.4-1 0-2-.5-2.3-1.2l-.6 2.4c-.2.9-.8 2-1.2 2.7A10 10 0 1 0 12 2Z" />
  </svg>
);

function Feature({ icon: Icon, children }) {
  return (
    <li className="flex items-center gap-3 text-sm text-slate-200/90">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
                       bg-white/10 text-white ring-1 ring-white/15">
        <Icon className="h-4 w-4" />
      </span>
      <span>{children}</span>
    </li>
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
    <main className="min-h-screen bg-[#EEF2F7] p-3 sm:p-5 lg:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl
                      overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-slate-200
                      lg:grid-cols-[1.05fr_1fr]">

        {/* ================= LEFT / BRAND PANEL ================= */}
        <section className="relative hidden overflow-hidden rounded-tl-3xl
                            bg-[#0B1F3A] p-10 lg:flex lg:flex-col lg:justify-between
                            xl:p-14">

          {/* Decorative geometric outlines */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full
                            border border-white/10" />
            <div className="absolute right-10 top-24 h-52 w-52 rounded-full
                            border border-white/[0.07]" />
            <div className="absolute -bottom-20 -left-16 h-72 w-72 rounded-[3rem]
                            border border-white/10" />
            <div className="absolute bottom-24 -right-12 h-40 w-40 rounded-3xl
                            border border-white/8" />
            <div className="absolute left-24 top-1/2 h-24 w-24 rounded-2xl
                            border border-white/6" />
          </div>

          {/* Brand */}
          <div className="relative z-10 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full
                             bg-white/10 text-white ring-1 ring-white/20
                             backdrop-blur-sm">
              <GraduationCapIcon className="h-6 w-6" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-white">
              CourseLens
            </span>
          </div>

          {/* Headline + subheading + features */}
          <div className="relative z-10 max-w-md py-10">
            <h1 className="font-sans text-2xl font-semibold leading-snug tracking-tight
                           text-white xl:text-3xl">
              Analyze, learn, and grow,
              <br /> all in one place.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Analyze course metrics, stay organized, and gain insights with
              CourseLens — all within your student portal.
            </p>

            <ul className="mt-8 space-y-4">
              <Feature icon={ChartIcon}>
                Real-time course analysis &amp; insights
              </Feature>
              <Feature icon={BellIcon}>
                Program announcements &amp; updates
              </Feature>
              <Feature icon={ShieldIcon}>
                Secure student-only access
              </Feature>
            </ul>
          </div>

          <p className="relative z-10 text-xs text-slate-400">
            © {new Date().getFullYear()} CourseLens. All rights reserved.
          </p>
        </section>

        {/* ================= RIGHT / FORM PANEL ================= */}
        <section className="relative flex items-center justify-center overflow-hidden
                            bg-[#0B1F3A] px-6 py-12 sm:px-10 lg:px-14">

          {/* Subtle formal blue glow + geometric outlines behind glass */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -left-24 top-10 h-72 w-72 rounded-full
                            bg-blue-500/15 blur-3xl" />
            <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full
                            bg-slate-400/10 blur-3xl" />
            <div className="absolute right-16 top-1/3 h-40 w-40 rounded-full
                            border border-white/10" />
            <div className="absolute left-10 bottom-16 h-28 w-28 rounded-3xl
                            border border-white/10" />
          </div>

          {/* Frosted translucent glass card — transparent so navy shows through */}
          <div className="relative z-10 w-full max-w-sm rounded-2xl
                          border border-white/15 bg-white/10 p-7 shadow-2xl
                          backdrop-blur-xl sm:p-8">

            {/* Mobile brand */}
            <div className="mb-6 flex items-center justify-center gap-2 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-full
                               bg-white/15 text-white ring-1 ring-white/25">
                <GraduationCapIcon className="h-5 w-5" />
              </span>
              <span className="text-lg font-semibold text-white">CourseLens</span>
            </div>

            {/* Title: Sign <u>in</u> */}
            <h2 className="text-center text-2xl font-bold tracking-tight text-white">
              Sign <span className="underline decoration-blue-300 decoration-2 underline-offset-4">in</span>
            </h2>
            <p className="mt-1.5 text-center text-sm text-slate-300/80">
              Welcome back to your student portal.
            </p>

            {/* Alerts */}
            {params.get('reason') === 'expired' && !formError && (
              <div role="status"
                className="mt-5 rounded-xl border border-amber-300/40 bg-amber-400/15
                           px-4 py-3 text-sm text-amber-100 backdrop-blur-sm">
                Your session has expired. Please log in again.
              </div>
            )}
            {formError && (
              <div role="alert"
                className="mt-5 rounded-xl border border-red-400/40 bg-red-500/15
                           px-4 py-3 text-sm text-red-100 backdrop-blur-sm">
                <strong className="font-semibold">Error: </strong>
                {formError}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              {/* Email */}
              <div>
                <label htmlFor="login-email"
                  className="mb-1.5 block text-sm font-medium text-white/90">
                  Email
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="Enter your email"
                  value={values.email}
                  onChange={handleChange}
                  aria-invalid={errors.email ? true : undefined}
                  className={`block h-11 w-full rounded-full border bg-[#0a1a30]/70
                              px-5 text-sm text-white placeholder:text-slate-400
                              transition focus:outline-none focus:ring-2
                              focus:ring-blue-400/50 focus:border-blue-400/70
                              ${errors.email ? 'border-red-400' : 'border-white/15'}`}
                />
                {errors.email && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-300">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label htmlFor="login-password"
                  className="mb-1.5 block text-sm font-medium text-white/90">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={values.password}
                    onChange={handleChange}
                    aria-invalid={errors.password ? true : undefined}
                    className={`block h-11 w-full rounded-full border bg-[#0a1a30]/70
                                px-5 pr-12 text-sm text-white placeholder:text-slate-400
                                transition focus:outline-none focus:ring-2
                                focus:ring-blue-400/50 focus:border-blue-400/70
                                ${errors.password ? 'border-red-400' : 'border-white/15'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8
                               items-center justify-center rounded-full text-slate-300
                               transition hover:text-white focus:outline-none
                               focus-visible:ring-2 focus-visible:ring-blue-400/60"
                  >
                    {showPassword
                      ? <EyeOffIcon className="h-4 w-4" />
                      : <EyeIcon className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-300">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Submit: solid formal blue pill */}
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading || undefined}
                className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2
                           rounded-full bg-blue-600 px-6 text-sm font-semibold text-white
                           shadow-lg shadow-blue-950/40 transition hover:bg-blue-500
                           focus:outline-none focus-visible:ring-2
                           focus-visible:ring-blue-400/60
                           disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <span aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full
                               border-2 border-white/40 border-t-white" />
                )}
                {loading ? 'Signing in…' : 'Submit'}
              </button>
            </form>

            {/* Social icons: white translucent glass */}
            <div className="mt-6 flex items-center justify-center gap-3">
              <a href="#" aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-full
                           border border-white/15 bg-white/10 text-white
                           transition hover:bg-white/20">
                <FacebookIcon className="h-4 w-4" />
              </a>
              <a href="#" aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full
                           border border-white/15 bg-white/10 text-white
                           transition hover:bg-white/20">
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a href="#" aria-label="Pinterest"
                className="flex h-9 w-9 items-center justify-center rounded-full
                           border border-white/15 bg-white/10 text-white
                           transition hover:bg-white/20">
                <PinterestIcon className="h-4 w-4" />
              </a>
            </div>

            {/* Footer link */}
            <p className="mt-6 text-center text-sm text-slate-300">
              New student?{' '}
              <Link to="/register"
                className="font-medium text-blue-300 underline-offset-4 hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}