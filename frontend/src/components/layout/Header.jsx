import { useAuth } from '../../context/AuthContext.jsx';

const GraduationCapIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22 10 12 5 2 10l10 5 10-5Z" />
    <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
  </svg>
);

export default function Header({ menuOpen, onMenuToggle, menuButtonRef }) {
  const { user, logout } = useAuth();
  const roleLabel = user?.role === 'instructor' ? 'Instructor' : 'Student';

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95
                       backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 md:px-6 lg:px-8">

        {/* Hamburger (mobile) */}
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onMenuToggle}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="app-sidebar"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg
                     border border-slate-300 bg-white text-slate-700 transition
                     hover:bg-slate-50 focus:outline-none focus-visible:ring-2
                     focus-visible:ring-blue-500/40 md:hidden"
        >
          <span aria-hidden="true" className="text-lg leading-none">
            {menuOpen ? '✕' : '☰'}
          </span>
        </button>

        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full
                           bg-[#0B1F3A] text-white">
            <GraduationCapIcon className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-[#0B1F3A]">
            CourseLens
          </span>
        </div>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-3">

          {/* User name + role pill */}
          <div className="hidden items-center gap-3 sm:flex">
            <div className="min-w-0 text-right leading-tight">
              <div className="max-w-[10rem] truncate text-sm font-semibold text-slate-900">
                {user?.fullName}
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-blue-50
                             px-2.5 py-1 text-xs font-medium text-blue-700
                             ring-1 ring-blue-100">
              {roleLabel}
            </span>
          </div>

          {/* Logout */}
          <button
            type="button"
            onClick={logout}
            className="inline-flex h-10 items-center justify-center rounded-lg
                       border border-slate-300 bg-white px-4 text-sm font-medium
                       text-slate-700 transition hover:bg-slate-50
                       focus:outline-none focus-visible:ring-2
                       focus-visible:ring-blue-500/40"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}