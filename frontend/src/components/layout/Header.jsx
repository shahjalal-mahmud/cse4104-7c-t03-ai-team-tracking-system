import { useAuth } from '../../context/AuthContext.jsx';

export default function Header({ menuOpen, onMenuToggle, menuButtonRef }) {
  const { user, logout } = useAuth();
  const roleLabel = user?.role === 'instructor' ? 'Instructor' : 'Student';

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2">
      <button
        ref={menuButtonRef}
        type="button"
        onClick={onMenuToggle}
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={menuOpen}
        aria-controls="app-sidebar"
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-slate-400 bg-white text-xl md:hidden"
      >
        <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
      </button>

      <span className="text-xl font-bold text-blue-700">CourseLens</span>

      <div className="ml-auto flex items-center gap-3">
        <div className="hidden min-w-0 text-right text-sm leading-tight sm:block">
          <div className="max-w-xs truncate font-semibold text-slate-900">{user?.fullName}</div>
          <div className="text-slate-600">{roleLabel}</div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="min-h-11 rounded border border-slate-400 bg-white px-4 font-medium text-slate-800 hover:bg-slate-50"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
