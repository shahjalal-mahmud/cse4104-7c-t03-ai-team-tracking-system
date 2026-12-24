const variants = {
  primary:
    'border-blue-600 bg-blue-600 text-white hover:bg-blue-700 ' +
    'focus-visible:ring-blue-500/50',
  secondary:
    'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 ' +
    'focus-visible:ring-slate-400/50',
  danger:
    'border-red-600 bg-red-600 text-white hover:bg-red-700 ' +
    'focus-visible:ring-red-500/50',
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
      className={`inline-flex min-h-11 items-center justify-center gap-2
                  rounded-lg border px-4 py-2.5 text-sm font-semibold
                  transition
                  focus:outline-none focus-visible:ring-2
                  disabled:cursor-not-allowed disabled:opacity-60
                  ${variants[variant] ?? variants.primary} ${className}`}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full
                     border-2 border-white/40 border-t-white"
        />
      )}
      {children}
    </button>
  );
}