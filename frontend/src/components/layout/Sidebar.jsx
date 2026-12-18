import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';

const linkClass = ({ isActive }) =>
  `flex min-h-11 items-center border-l-4 px-4 py-2 text-base ${
    isActive
      ? 'border-blue-600 bg-blue-50 font-semibold text-blue-800'
      : 'border-transparent text-slate-700 hover:bg-slate-50'
  }`;

export default function Sidebar({ open, onClose }) {
  const { user, isInstructor } = useAuth();
  const { hasTeam } = useMyTeam();
  const navRef = useRef(null);

  useEffect(() => {
    if (open) navRef.current?.querySelector('a')?.focus();
  }, [open]);

  const items = isInstructor
    ? [
        { to: '/instructor', label: 'Dashboard', end: true },
        { to: '/instructor/milestones', label: 'Milestones' },
        { to: '/instructor/teams', label: 'Teams' },
        { to: '/instructor/students', label: 'Students' },
      ]
    : [
        { to: '/dashboard', label: 'Dashboard', end: true },
        hasTeam
          ? { to: '/team', label: 'My Team' }
          : { to: '/team/create', label: 'Create your team' },
        { to: '/contribution', label: 'Contribution' },
      ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 md:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}
      <aside
        id="app-sidebar"
        className={`${open ? 'block' : 'hidden'} fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto border-r border-slate-200 bg-white md:static md:block md:w-60 md:shrink-0`}
      >
        <div className="flex items-center gap-2 p-2 md:hidden">
          <div className="min-w-0 flex-1 px-2 text-sm leading-tight sm:hidden">
            <div className="truncate font-semibold text-slate-900">{user?.fullName}</div>
            <div className="text-slate-600">{isInstructor ? 'Instructor' : 'Student'}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto min-h-11 shrink-0 rounded border border-slate-400 px-4 font-medium text-slate-800"
          >
            Close menu
          </button>
        </div>
        <nav ref={navRef} aria-label="Main" className="py-2">
          <ul>
            {items.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} onClick={onClose} className={linkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  );
}
