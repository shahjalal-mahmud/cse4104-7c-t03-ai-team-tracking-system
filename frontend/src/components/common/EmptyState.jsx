export default function EmptyState({ title, message, action }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
      {/* Subtle background pattern/circles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-40">
        <div className="h-64 w-64 rounded-full border border-slate-200" />
        <div className="absolute h-40 w-40 rounded-full border border-dashed border-slate-300" />
      </div>

      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm ring-1 ring-slate-200">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>
        <h3 className="text-xl font-bold tracking-tight text-slate-900">{title}</h3>
        {message && <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">{message}</p>}
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
}