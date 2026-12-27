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

function Panel({ title, note, children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4 sm:px-8">
        <h2 className="text-xl font-semibold text-ink">{title}</h2>
        {note && <p className="text-sm text-slate-600">{note}</p>}
      </div>
      <div className="p-4 sm:px-8 sm:py-6">{children}</div>
    </section>
  );
}

export default function TeamPage() {
  const { team, hasTeam, isLeader, loading, error, reload } = useMyTeam();

  if (loading && !team) return <Spinner />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={reload} />;

  if (!hasTeam) {
    return (
      <>
        <PageHeader title="My team" subtitle="Your team workspace" />
        <EmptyState
          title="You are not in a team yet."
          message="Create or join a team to manage members, sync GitHub, and submit coursework."
          action={
            <Link to="/team/create"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5
                         text-sm font-semibold text-white hover:bg-accent-hover">
              Create your team
            </Link>
          }
        />
      </>
    );
  }

  const memberCount = team.memberCount ?? team.members?.length ?? 0;
  const facts = [
    ['Section', team.section],
    ['Members', memberCount],
    ['Your role', isLeader ? 'Team leader' : 'Member'],
  ];

  return (
    <>
      <PageHeader title={team.name} subtitle={team.projectTitle}>
        <dl className="grid grid-cols-3 divide-x divide-white/15 border-t border-white/15">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0 px-4 py-3 sm:px-8">
              <dt className="text-sm text-slate-400">{label}</dt>
              <dd className="wrap-break-word text-lg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <dl className="border-t border-white/15 px-4 py-3 sm:px-8">
          <dt className="text-sm text-slate-400">Repository</dt>
          <dd className="break-all">
            {team.repositoryUrl ? (
              <a href={team.repositoryUrl} target="_blank" rel="noreferrer"
                className="text-accent-light underline underline-offset-4 hover:text-white">
                {team.repositoryUrl}
              </a>
            ) : (
              <span className="text-slate-300">Not set</span>
            )}
          </dd>
        </dl>
      </PageHeader>

      <div className="space-y-6">
        <TeamLeaderActions team={team} onChanged={reload} />

        <Panel title="Team members" note="Everyone on your team and their project roles">
          <MemberList
            members={team.members}
            teamId={team.id}
            canManage={isLeader}
            onChanged={reload}
          />
        </Panel>

        <Panel title="GitHub sync" note="Keep commit data current so contributions stay accurate">
          <SyncStatus teamId={team.id} canSync={isLeader} />
        </Panel>
      </div>
    </>
  );
}