/* Shared shell for Sign in and Create account. The left panel is identical on
   both pages, and only the right-hand card animates in. */
const Icon = ({ children, ...props }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
    {children}
  </svg>
);

const Cap = (props) => (
  <Icon {...props}><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" /></Icon>
);

const FEATURES = [
  ['Real-time course analysis & insights', <path key="c" d="M4 20V10M10 20V4M16 20v-7M22 20H2" />],
  ['Program announcements & updates', <path key="b" d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />],
  ['Secure student-only access', <path key="s" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-4" />],
];

// eslint-disable-next-line react-refresh/only-export-components
export const inputClass = (hasError) =>
  `block h-11 w-full rounded-full border bg-[#0a1a30]/70 px-5 text-base text-white
   placeholder:text-slate-500 transition sm:text-sm focus:outline-none focus:ring-2
   ${hasError
     ? 'border-red-400 focus:ring-red-400/40'
     : 'border-white/15 hover:border-white/30 focus:border-blue-400/70 focus:ring-blue-400/50'}`;

export function PasswordToggle({ shown, onToggle }) {
  return (
    <button type="button" onClick={onToggle}
      aria-label={shown ? 'Hide password' : 'Show password'}
      className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center
                 justify-center rounded-full text-slate-300 hover:text-white focus:outline-none
                 focus-visible:ring-2 focus-visible:ring-blue-400/60">
      <Icon className="h-5 w-5">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        {shown && <path d="m3 3 18 18" />}
      </Icon>
    </button>
  );
}

export default function AuthLayout({ wide = false, children }) {
  const year = new Date().getFullYear();
  return (
    <main className="grid min-h-screen bg-[#0B1F3A] lg:h-dvh lg:min-h-0
                     lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:grid-rows-[minmax(0,1fr)]">
      <style>{`
        @keyframes auth-in { from { opacity: 0; transform: translateX(24px); } }
        .auth-in { animation: auth-in .35s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .auth-in { animation: none; } }
      `}</style>

      <section className="relative hidden overflow-hidden border-r border-white/10 p-10
                          lg:flex lg:flex-col lg:justify-between lg:gap-6 xl:p-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute right-10 top-24 h-52 w-52 rounded-full border border-white/[0.07]" />
          <div className="absolute -bottom-20 -left-16 h-72 w-72 rounded-[3rem] border border-white/10" />
          <div className="absolute -right-12 bottom-24 h-40 w-40 rounded-3xl border border-white/8" />
        </div>

        <div className="relative flex items-center gap-3 text-white">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
            <Cap className="h-6 w-6" />
          </span>
          <span className="text-lg font-semibold tracking-tight">CourseLens</span>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl">
            Analyze, learn, and grow,<br /> all in one place.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Analyze course metrics, stay organized, and gain insights with
            CourseLens — all within your student portal.
          </p>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(([text, path]) => (
              <li key={text} className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-white/15">
                  <Icon className="h-4 w-4">{path}</Icon>
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-400">© {year} CourseLens. All rights reserved.</p>
      </section>

      {/* Scrolls on its own only if the window is too short to hold the card. */}
      <section className="relative flex min-h-0 flex-col overflow-x-hidden px-4
                          py-[max(1.5rem,env(safe-area-inset-top))] sm:px-8 lg:overflow-y-auto lg:py-4">
        <div className={`auth-in relative m-auto w-full rounded-2xl border border-white/15
                         bg-white/10 p-6 shadow-2xl backdrop-blur-xl sm:px-8
                         ${wide ? 'max-w-2xl' : 'max-w-md sm:py-9'}`}>
          <div className="mb-4 flex items-center justify-center gap-2 text-white lg:hidden">
            <Cap className="h-6 w-6" />
            <span className="text-lg font-semibold">CourseLens</span>
          </div>
          {children}
        </div>
        <p className="mt-4 text-center text-xs text-slate-400 lg:hidden">© {year} CourseLens</p>
      </section>
    </main>
  );
}