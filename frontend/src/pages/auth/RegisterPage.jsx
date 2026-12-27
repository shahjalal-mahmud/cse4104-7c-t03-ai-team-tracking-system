import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout, { inputClass, PasswordToggle } from '../../components/auth/AuthLayout.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateRegisterField, validateRegisterForm } from '../../utils/validators.js';

const FIELDS = [
  { name: 'fullName', label: 'Full name', placeholder: 'e.g. Ayesha Rahman', autoComplete: 'name', autoCapitalize: 'words' },
  { name: 'studentId', label: 'Student ID', placeholder: 'e.g. 20231234567', inputMode: 'numeric', hint: '11 digits' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', autoComplete: 'email' },
  { name: 'githubUsername', label: 'GitHub username', placeholder: 'e.g. ayesha-dev', autoComplete: 'off' },
  { name: 'password', label: 'Password', type: 'password', placeholder: 'Create a password', autoComplete: 'new-password', hint: '8+ characters with a letter and a number' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', placeholder: 'Re-enter password', autoComplete: 'new-password' },
  { name: 'registrationCode', label: 'Registration code', placeholder: 'Enter your code', autoComplete: 'off', hint: 'Ask your instructor for this code', wide: true },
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
  const [showPassword, setShowPassword] = useState(false);
  const formRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.('(pointer: fine)').matches) formRef.current?.elements.fullName.focus();
  }, []);

  const focusFirst = (found) => {
    const first = FIELDS.find((f) => found[f.name]);
    if (first) formRef.current?.elements[first.name].focus();
  };

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === 'studentId') value = value.replace(/\D/g, '').slice(0, 11);
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '', ...(name === 'password' && { confirmPassword: '' }) }));
    setFormError('');
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    if (!values[name]) return;
    setErrors((er) => ({ ...er, [name]: validateRegisterField(name, values) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    const found = validateRegisterForm(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError(FIX_MESSAGE);
      focusFirst(found);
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
      focusFirst(fields);
    }
  };

  return (
    <AuthLayout wide>
      <h2 className="text-center text-2xl font-bold tracking-tight text-white">
        Create <span className="underline decoration-blue-300 decoration-2 underline-offset-4">account</span>
      </h2>
      {/* The error takes the subtitle's place so the card doesn't grow. */}
      {formError ? (
        <p role="alert" className="mt-1 text-center text-sm font-medium text-red-300">{formError}</p>
      ) : (
        <p className="mt-1 text-center text-sm text-slate-300">Fill in your student details to get started.</p>
      )}

      <form ref={formRef} onSubmit={handleSubmit} noValidate
        className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
        {FIELDS.map(({ name, label, hint, wide, type = 'text', ...field }) => {
          const isPassword = type === 'password';
          const note = errors[name] || hint;
          return (
            <div key={name} className={wide ? 'sm:col-span-2' : 'min-w-0'}>
              <label htmlFor={`reg-${name}`} className="mb-1 block text-sm font-medium text-white/90">
                {label}
              </label>
              <div className="relative">
                <input
                  {...field}
                  id={`reg-${name}`}
                  name={name}
                  type={isPassword && showPassword ? 'text' : type}
                  required
                  readOnly={loading}
                  autoCapitalize={field.autoCapitalize ?? 'none'}
                  spellCheck={false}
                  value={values[name]}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={errors[name] ? true : undefined}
                  aria-describedby={note ? `reg-${name}-note` : undefined}
                  className={`${inputClass(errors[name])} ${isPassword ? 'pr-12' : ''}`}
                />
                {isPassword && (
                  <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
                )}
              </div>
              {/* Reserved line: hint and error share it, so rows stay aligned. */}
              <p id={`reg-${name}-note`} role={errors[name] ? 'alert' : undefined}
                className={`mt-1 min-h-4 px-2 text-xs leading-4 ${errors[name] ? 'font-medium text-red-300' : 'text-slate-400'}`}>
                {note}
              </p>
            </div>
          );
        })}

        <button type="submit" disabled={loading} aria-busy={loading || undefined}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-blue-600
                     text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition
                     hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300
                     disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2">
          {loading && (
            <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-3 text-center text-sm text-slate-300">
        Already registered?{' '}
        <Link to="/login" className="font-medium text-blue-300 underline-offset-4 hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  );
}