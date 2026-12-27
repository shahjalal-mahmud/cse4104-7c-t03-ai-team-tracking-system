import { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';

/* ---------- Inline Icons ---------- */
const Icon = ({ children, ...props }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    {children}
  </svg>
);

const DashboardIcon = (props) => (
  <Icon {...props}>
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </Icon>
);

const MilestoneIcon = (props) => (
  <Icon {...props}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <path d="M4 22v-7" />
  </Icon>
);

const TeamIcon = (props) => (
  <Icon {...props}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Icon>
);

const StudentIcon = (props) => (
  <Icon {...props}>
    <path d="M22 10 12 5 2 10l10 5 10-5Z" />
    <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
  </Icon>
);

const ContributionIcon = (props) => (
  <Icon {...props}>
    <path d="M4 20V10" />
    <path d="M10 20V4" />
    <path d="M16 20v-7" />
    <path d="M22 20H2" />
  </Icon>
);

const CreateTeamIcon = (props) => (
  <Icon {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8.5" cy="7" r="4" />
    <path d="M20 8v6" />
    <path d="M23 11h-6" />
  </Icon>
);

/* Shared keyboard focus style */
const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C9AE6E]';

/* Full-width rows; the current page is marked by a brass rule on the left. */
const linkClass = ({ isActive }) =>
  `flex h-11 items-center gap-3 border-l-4 pl-5 pr-6 text-sm ${focusRing}
   ${isActive
     ? 'border-[#C9AE6E] bg-white/10 font-semibold text-white'
     : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'}`;

export default function Sidebar({ open, onClose }) {
  const { user, logout, isInstructor } = useAuth();
  const { hasTeam } = useMyTeam();
  const navRef = useRef(null);

  useEffect(() => {
    if (open) navRef.current?.querySelector('a')?.focus();
  }, [open]);

  const items = isInstructor
    ? [
        { to: '/instructor', label: 'Dashboard', end: true, icon: DashboardIcon },
        { to: '/instructor/milestones', label: 'Milestones', icon: MilestoneIcon },
        { to: '/instructor/teams', label: 'Teams', icon: TeamIcon },
        { to: '/instructor/students', label: 'Students', icon: StudentIcon },
      ]
    : [
        { to: '/dashboard', label: 'Dashboard', end: true, icon: DashboardIcon },
        hasTeam
          ? { to: '/team', label: 'My team', icon: TeamIcon }
          : { to: '/team/create', label: 'Create your team', icon: CreateTeamIcon },
        { to: '/contribution', label: 'Contribution', icon: ContributionIcon },
      ];

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-slate-900/60 transition-opacity duration-200
                    motion-reduce:transition-none md:hidden
                    ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        aria-hidden="true"
        onClick={onClose}
      />

      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-64 shrink-0 flex-col
                    bg-[#14213D] text-white duration-200 ease-out motion-reduce:transition-none
                    md:visible md:sticky md:top-0 md:translate-x-0
                    ${open
                      ? 'visible translate-x-0 transition-transform'
                      : 'invisible -translate-x-full transition-[translate,visibility]'}`}
      >
        {/* Masthead */}
        <div className="flex h-20 shrink-0 items-center justify-between border-b
                        border-[#C9AE6E]/40 pl-6 pr-3">
          <Link
            to={isInstructor ? '/instructor' : '/dashboard'}
            onClick={onClose}
            className={`flex items-center gap-3 ${focusRing}`}
          >
            <StudentIcon className="h-7 w-7 text-[#C9AE6E]" />
            <span className="font-serif text-[22px] font-semibold">CourseLens</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={`inline-flex h-10 w-10 items-center justify-center text-slate-300
                        hover:bg-white/10 hover:text-white md:hidden ${focusRing}`}
          >
            <Icon className="h-5 w-5">
              <path d="M18 6 6 18M6 6l12 12" />
            </Icon>
          </button>
        </div>

        {/* Navigation */}
        <nav ref={navRef} aria-label="Main" className="min-h-0 flex-1 overflow-y-auto py-4">
          <ul>
            {items.map(({ to, label, end, icon: ItemIcon }) => (
              <li key={to}>
                <NavLink to={to} end={end} onClick={onClose} className={linkClass}>
                  <ItemIcon className="h-4.5 w-4.5 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Account */}
        <div className="shrink-0 border-t border-white/15">
          <div className="px-6 py-4">
            <p className="truncate font-serif text-base" title={user?.fullName}>
              {user?.fullName}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {isInstructor ? 'Instructor' : 'Student'}
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className={`flex h-12 w-full items-center gap-3 border-t border-white/15 px-6
                        text-sm text-slate-300 hover:bg-white/5 hover:text-white ${focusRing}`}
          >
            <Icon className="h-4.5 w-4.5 shrink-0">
              <path d="M10 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5M21 12H9" />
            </Icon>
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}