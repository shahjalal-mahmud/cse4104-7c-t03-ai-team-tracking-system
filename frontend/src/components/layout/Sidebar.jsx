import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';

/* ---------- Inline Icons ---------- */
const DashboardIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
  </svg>
);

const MilestoneIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <line x1="4" y1="22" x2="4" y2="15" />
  </svg>
);

const TeamIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const StudentIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22 10 12 5 2 10l10 5 10-5Z" />
    <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
  </svg>
);

const ContributionIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 20V10" />
    <path d="M10 20V4" />
    <path d="M16 20v-7" />
    <path d="M22 20H2" />
  </svg>
);

const CreateTeamIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8.5" cy="7" r="4" />
    <line x1="20" y1="8" x2="20" y2="14" />
    <line x1="23" y1="11" x2="17" y2="11" />
  </svg>
);

/* ---------- Nav Link Styling (Navy Theme, white text) ---------- */
const linkClass = ({ isActive }) =>
  `group flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition
   ${isActive
     ? 'bg-blue-600/30 font-semibold text-white ring-1 ring-blue-400/40'
     : 'font-medium text-white hover:bg-white/10'}`;

export default function Sidebar({ open, onClose }) {
  const { user, isInstructor } = useAuth();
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
          ? { to: '/team', label: 'My Team', icon: TeamIcon }
          : { to: '/team/create', label: 'Create your team', icon: CreateTeamIcon },
        { to: '/contribution', label: 'Contribution', icon: ContributionIcon },
      ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm md:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside
        id="app-sidebar"
        className={`${open ? 'block' : 'hidden'} fixed inset-y-0 left-0 z-40
                    w-64 overflow-y-auto border-r border-slate-800
                    bg-linear-to-b from-[#0B1F3A] via-[#0F2A4A] to-[#0B1F3A]
                    text-white md:static md:block md:w-60 md:shrink-0`}
      >
        {/* Mobile header inside sidebar */}
        <div className="flex items-center gap-2 border-b border-slate-700/60 p-3 md:hidden">
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-semibold text-white">
              {user?.fullName}
            </div>
            <div className="text-xs text-white/70">
              {isInstructor ? 'Instructor' : 'Student'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto inline-flex h-9 shrink-0 items-center justify-center
                       rounded-lg border border-slate-500 bg-white/10 px-3 text-sm
                       font-medium text-white transition hover:bg-white/20
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60"
          >
            Close
          </button>
        </div>

        {/* Section label */}
        <p className="px-5 pb-1 pt-4 text-[15px] font-semibold uppercase
                      tracking-widest text-white">
          Menu
        </p>

        <nav ref={navRef} aria-label="Main" className="px-3 py-2">
          <ul className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} onClick={onClose} className={linkClass}>
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-6 w-5 shrink-0 transition ${
                            isActive ? 'text-white' : 'text-white/80 group-hover:text-white'
                          }`}
                        />
                        <span>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer brand note (desktop) */}
        <div className="hidden px-5 py-4 md:block">
          <p className="text-xs text-white/60">
            © {new Date().getFullYear()} CourseLens
          </p>
        </div>
      </aside>
    </>
  );
}