import { useId } from 'react';

export default function Input({
  label,
  error,
  hint,
  id,
  required,
  className = '',
  ...rest
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-sm font-medium text-slate-700"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="text-red-600">
            {' '}*
          </span>
        )}
      </label>

      {hint && (
        <p id={hintId} className="mb-1.5 text-sm text-slate-500">
          {hint}
        </p>
      )}

      <input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`block min-h-11 w-full rounded-lg border bg-white
                    px-3.5 py-2.5 text-sm text-slate-900
                    placeholder:text-slate-400
                    transition focus:outline-none focus:ring-2
                    focus:ring-blue-500/40 focus:border-blue-500
                    disabled:bg-slate-100
                    ${error ? 'border-red-400' : 'border-slate-300'}`}
        {...rest}
      />

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-xs font-medium text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}