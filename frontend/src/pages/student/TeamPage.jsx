import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import MemberList from '../../components/team/MemberList.jsx';
import TeamLeaderActions from '../../components/team/TeamLeaderActions.jsx';
import SyncStatus from '../../components/github/SyncStatus.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { getErrorMessage } from '../../utils/errors.js';

const ICONS = {
  users: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
  sync: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  repo: 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z',
  arrow: 'M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14',
  plus: 'M12 4v16m8-8H4',
  user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  shield: 'M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z',
  layers: 'M12 3l9 5-9 5-9-5 9-5zm0 9l9 5-9 5-9-5 9-5z',
};

function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={ICONS[name]} />
    </svg>
  );
}

/* Elevated surface panel with icon badge header */
function Panel({ icon, title, note, action, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white
                        shadow-[0_4px_24px_-8px_rgba(15,23,42,0.08)]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100
                      bg-slate-50/60 px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3.5">
          {icon && (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl
                             bg-accent/10 text-accent ring-1 ring-inset ring-accent/20">
              <Icon name={icon} className="h-5 w-5" />
            </span>
          )}
          <div>
            <h2 className="text-base font-semibold tracking-tight text-ink sm:text-lg">{title}</h2>
            {note && <p className="mt-0.5 text-sm text-slate-500">{note}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="p-4 sm:p-6 sm:px-8">{children}</div>
    </section>
  );
}

export default function TeamPage() {
  const { team, hasTeam, isLeader, loading, error, reload } = useMyTeam();

  if (loading && !team) return <Spinner />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={reload} />;

  if (!hasTeam) {
    return (
      <div className="space-y-6">
        <PageHeader title="My team" subtitle="Your team workspace" />
        <EmptyState
          title="You are not in a team yet"
          message="Create or join a team to manage members, sync GitHub, and submit coursework."
          action={
            <Link
              to="/team/create"
              className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl
                         bg-accent px-6 text-sm font-semibold text-white shadow-sm
                         shadow-accent/20 transition-all duration-200 hover:bg-accent-hover
                         hover:shadow-md hover:shadow-accent/25 focus:outline-none
                         focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2
                         active:scale-[0.99]"
            >
              <Icon name="plus" className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
              Create your team
            </Link>
          }
        />
      </div>
    );
  }

  const memberCount = team.memberCount ?? team.members?.length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader title={team.name} subtitle={team.projectTitle}>
        {/* Redesigned Section & Overview strip */}
        <div className="border-t border-white/15 px-4 py-4 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Left: Section identity (no Leader badge) */}
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl
                               bg-white/10 text-white ring-1 ring-inset ring-white/20">
                <Icon name="layers" className="h-6 w-6" />
              </span>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Section
                </span>
                <p className="mt-1 wrap-break-word text-2xl font-semibold tracking-tight text-white">
                  {team.section || 'Unassigned'}
                </p>
              </div>
            </div>

            {/* Right: Compact stat pills */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3.5 py-2
                              ring-1 ring-inset ring-white/10">
                <Icon name="users" className="h-4 w-4 text-slate-400" />
                <span className="text-xs text-slate-400">Members</span>
                <span className="text-sm font-semibold text-white">{memberCount}</span>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3.5 py-2
                              ring-1 ring-inset ring-white/10">
                <Icon name={isLeader ? 'shield' : 'user'} className="h-4 w-4 text-slate-400" />
                <span className="text-xs text-slate-400">Role</span>
                <span className="text-sm font-semibold text-white">
                  {isLeader ? 'Team leader' : 'Member'}
                </span>
              </div>
            </div>
          </div>

          {/* Repository row */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
              <Icon name="repo" className="h-4 w-4" />
              Repository
            </span>
            {team.repositoryUrl ? (
              <a
                href={team.repositoryUrl}
                target="_blank"
                rel="noreferrer"
                className="group ml-auto inline-flex max-w-full items-center gap-1.5 rounded-lg
                           bg-white/5 px-3 py-1.5 text-sm font-medium text-accent-light
                           ring-1 ring-inset ring-white/10 transition-all duration-200
                           hover:bg-white/10 hover:text-white hover:ring-white/25 sm:ml-3"
              >
                <span className="truncate">{team.repositoryUrl}</span>
                <Icon
                  name="arrow"
                  className="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200
                             group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                />
              </a>
            ) : (
              <span className="ml-auto inline-flex items-center rounded-lg bg-white/5 px-3 py-1.5
                               text-sm text-slate-300 ring-1 ring-inset ring-white/10 sm:ml-3">
                Not set
              </span>
            )}
          </div>
        </div>
      </PageHeader>

      <div className="space-y-6">
        {/* TeamLeaderActions inside the same card surface, with no title header above it */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white
                            shadow-[0_4px_24px_-8px_rgba(15,23,42,0.08)]">
          <div className="p-4 sm:p-6 sm:px-8">
            <TeamLeaderActions team={team} onChanged={reload} />
          </div>
        </section>

        <Panel
          icon="users"
          title="Team members"
          note="Everyone on your team and their project roles"
        >
          <MemberList
            members={team.members}
            teamId={team.id}
            canManage={isLeader}
            onChanged={reload}
          />
        </Panel>

        <Panel
          icon="sync"
          title="GitHub sync"
          note="Keep commit data current so contributions stay accurate"
        >
          <SyncStatus teamId={team.id} canSync={isLeader} />
        </Panel>
      </div>
    </div>
  );
}