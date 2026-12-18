const variants = {
  primary: 'border-blue-700 bg-blue-700 text-white hover:bg-blue-800',
  secondary: 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50',
  danger: 'border-red-700 bg-red-700 text-white hover:bg-red-800',
};

export default function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded border px-4 py-2 text-base font-medium disabled:opacity-60 ${variants[variant] ?? variants.primary} ${className}`}
      {...rest}
    >
      {children}
      {loading && <span aria-hidden="true">…</span>}
    </button>
  );
}
