export default function PageHeader({ title, subtitle, actions, children }) {
  return (
    <header className="mb-8 overflow-hidden rounded-xl bg-ink text-white">
      <div aria-hidden="true" className="h-1 bg-accent-light" />
      <div className="flex flex-col gap-5 px-5 py-7 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div className="min-w-0">
          <h1 className="wrap-break-word font-serif text-2xl font-semibold leading-tight sm:text-3xl">
            {title}
          </h1>
          {subtitle && <p className="mt-1 wrap-break-word text-base text-slate-300">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 self-start rounded-lg bg-white p-2 sm:self-auto">{actions}</div>}
      </div>
      {children}
    </header>
  );
}