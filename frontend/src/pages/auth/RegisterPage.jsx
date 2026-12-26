import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../components/common/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateRegisterField, validateRegisterForm } from '../../utils/validators.js';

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

const InfoIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" /><path d="M12 7.5v.5" />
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

/* ---------- Field config grouped into sections ---------- */
const SECTIONS = [
  {
    title: 'Personal information',
    fields: [
      {
        name: 'fullName',
        label: 'Full name',
        autoComplete: 'name',
        placeholder: 'e.g. Ayesha Rahman',
        col: 'sm:col-span-2',
      },
      {
        name: 'studentId',
        label: 'Student ID',
        inputMode: 'numeric',
        hint: 'Exactly 11 digits.',
        placeholder: 'e.g. 20231234567',
        col: 'sm:col-span-1',
      },
      {
        name: 'email',
        label: 'Email',
        type: 'email',
        autoComplete: 'email',
        placeholder: 'you@example.com',
        col: 'sm:col-span-1',
      },
      {
        name: 'githubUsername',
        label: 'GitHub username',
        autoComplete: 'off',
        placeholder: 'e.g. ayesha-dev',
        col: 'sm:col-span-2',
      },
    ],
  },
  {
    title: 'Account security',
    fields: [
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        autoComplete: 'new-password',
        hint: '8–72 chars, at least one letter and one digit.',
        placeholder: 'Create a strong password',
        col: 'sm:col-span-1',
        isPassword: true,
      },
      {
        name: 'confirmPassword',
        label: 'Confirm password',
        type: 'password',
        autoComplete: 'new-password',
        placeholder: 'Re-enter your password',
        col: 'sm:col-span-1',
        isPassword: true,
      },
    ],
  },
  {
    title: 'Verification',
    fields: [
      {
        name: 'registrationCode',
        label: 'Registration code',
        autoComplete: 'off',
        hint: 'Ask your instructor for the code.',
        placeholder: 'Enter registration code',
        col: 'sm:col-span-2',
      },
    ],
  },
];

const ALL_FIELDS = SECTIONS.flatMap((s) => s.fields);

const CODE_FIELD = {
  EMAIL_TAKEN: ['email', 'This email is already registered.'],
  STUDENT_ID_TAKEN: ['studentId', 'This student ID is already registered.'],
  GITHUB_USERNAME_TAKEN: ['githubUsername', 'This GitHub username is already registered.'],
  INVALID_REGISTRATION_CODE: ['registrationCode', 'The registration code is incorrect.'],
};

const EMPTY = Object.fromEntries(ALL_FIELDS.map((f) => [f.name, '']));
const FIX_MESSAGE = 'Please correct the highlighted fields.';

/* Password strength helper (visual only) */
function passwordStrength(pw) {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score++;
  if (pw.length >= 12 && /[^A-Za-z0-9]/.test(pw)) score++;
  return {
    score,
    label: ['Weak', 'Fair', 'Good', 'Strong'][score] ?? '',
  };
}

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const pwStrength = useMemo(
    () => passwordStrength(values.password),
    [values.password],
  );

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
    <main className="min-h-screen bg-[#EEF2F7] p-3 sm:p-5 lg:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl
                      overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-slate-200
                      lg:grid-cols-[1fr_1.15fr]">

        {/* ================= LEFT / BRAND PANEL ================= */}
        <section className="relative hidden overflow-hidden rounded-tl-3xl
                            bg-[#0B1F3A] p-10 lg:flex lg:flex-col lg:justify-between
                            xl:p-14">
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

          <div className="relative z-10 max-w-md py-10">
            <h1 className="font-sans text-2xl font-semibold leading-snug tracking-tight
                           text-white xl:text-3xl">
              Start your journey,
              <br /> organized from day one.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Create your student account to track course metrics, receive
              announcements, and access secure, personalized insights.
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
                            bg-[#0B1F3A] px-4 py-6 sm:px-7 lg:px-9">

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

          {/* Frosted glass card */}
          <div className="relative z-10 w-full max-w-xl rounded-2xl
                          border border-white/15 bg-white/10 p-6 shadow-2xl
                          backdrop-blur-xl sm:p-8
                          max-h-[calc(100vh-3rem)] overflow-y-auto">

            {/* Mobile brand */}
            <div className="mb-5 flex items-center justify-center gap-2 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-full
                               bg-white/15 text-white ring-1 ring-white/25">
                <GraduationCapIcon className="h-5 w-5" />
              </span>
              <span className="text-lg font-semibold text-white">CourseLens</span>
            </div>

            {/* Title */}
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                Create{' '}
                <span className="underline decoration-blue-300 decoration-2 underline-offset-4">
                  account
                </span>
              </h2>
              <p className="mt-1.5 text-sm text-slate-300/80">
                Fill in your student details to get started.
              </p>
            </div>

            {formError && (
              <div role="alert"
                className="mt-5 rounded-xl border border-red-400/40 bg-red-500/15
                           px-4 py-3 text-sm text-red-100 backdrop-blur-sm">
                <strong className="font-semibold">Error: </strong>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-7">
              {SECTIONS.map((section, sIdx) => (
                <fieldset key={section.title} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <legend className="text-[11px] font-semibold uppercase
                                       tracking-widest text-blue-200/80">
                      {section.title}
                    </legend>
                    <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {section.fields.map(({ name, hint, label, col, isPassword, ...field }) => {
                      const showEye = isPassword;
                      return (
                        <div key={name} className={col}>
                          <label htmlFor={`reg-${name}`}
                            className="mb-1.5 block text-sm font-medium text-white/90">
                            {label}
                            <span aria-hidden="true" className="text-red-300"> *</span>
                          </label>

                          {hint && (
                            <p className="mb-1.5 flex items-start gap-1.5 text-xs text-slate-400">
                              <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-300/70" />
                              <span>{hint}</span>
                            </p>
                          )}

                          <div className="relative">
                            <input
                              id={`reg-${name}`}
                              name={name}
                              required
                              value={values[name]}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              aria-invalid={errors[name] ? true : undefined}
                              {...field}
                              type={showEye ? (showPassword ? 'text' : 'password') : field.type}
                              className={`block h-11 w-full rounded-full border bg-[#0a1a30]/70
                                          px-5 ${showEye ? 'pr-12' : ''}
                                          text-sm text-white placeholder:text-slate-500
                                          transition focus:outline-none focus:ring-2
                                          focus:ring-blue-400/50 focus:border-blue-400/70
                                          ${errors[name] ? 'border-red-400' : 'border-white/15'}`}
                            />

                            {showEye && (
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
                                  ? <EyeIcon className="h-4 w-4" />
                                  : <EyeOffIcon className="h-4 w-4" />}
                              </button>
                            )}
                          </div>

                          {/* Password strength mini-bar */}
                          {name === 'password' && values.password && (
                            <div className="mt-2 flex items-center gap-2">
                              <div className="flex flex-1 gap-1">
                                {[0, 1, 2].map((i) => (
                                  <span key={i}
                                    className={`h-1 flex-1 rounded-full transition
                                      ${i < pwStrength.score
                                        ? (pwStrength.score === 3
                                            ? 'bg-emerald-400'
                                            : pwStrength.score === 2
                                              ? 'bg-blue-400'
                                              : 'bg-amber-400')
                                        : 'bg-white/15'}`}
                                  />
                                ))}
                              </div>
                              <span className="text-[11px] font-medium text-slate-300">
                                {pwStrength.label}
                              </span>
                            </div>
                          )}

                          {errors[name] && (
                            <p role="alert" className="mt-1.5 text-xs font-medium text-red-300">
                              {errors[name]}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {sIdx < SECTIONS.length - 1 && (
                    <div className="pt-2">
                      <span aria-hidden="true" className="block h-px w-full bg-white/5" />
                    </div>
                  )}
                </fieldset>
              ))}

              {/* Submit */}
              <div className="space-y-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  aria-busy={loading || undefined}
                  className="inline-flex h-11 w-full items-center justify-center gap-2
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
                  {loading ? 'Creating account…' : 'Create account'}
                </button>
                <p className="text-center text-xs text-slate-400">
                  By creating an account, you agree to CourseLens&apos; terms
                  and student privacy policy.
                </p>
              </div>
            </form>

            {/* Footer link */}
            <p className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-slate-300">
              Already registered?{' '}
              <Link to="/login"
                className="font-medium text-blue-300 underline-offset-4 hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}