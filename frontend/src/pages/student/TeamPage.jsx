import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import SyncStatus from '../../components/github/SyncStatus.jsx';
import MemberList from '../../components/team/MemberList.jsx';
import TeamLeaderActions from '../../components/team/TeamLeaderActions.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';

export default function TeamPage() {
  const { team, isLeader, loading, reload } = useMyTeam();

  if (!team) return loading ? <Spinner /> : null;

  return (
    <>
      <PageHeader
        title={team.name}
        actions={isLeader ? <StatusBadge label="Team Leader" tone="blue" /> : null}
      />

      <section aria-labelledby="details" className="mb-8 rounded border border-slate-200 p-4">
        <h2 id="details" className="sr-only">
          Team details
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-600">Section</dt>
            <dd className="font-medium">{team.section}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Project title</dt>
            <dd className="font-medium">{team.projectTitle}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm text-slate-600">Repository</dt>
            <dd>
              <a
                href={team.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all font-medium text-blue-700 underline"
              >
                {team.repositoryUrl}
              </a>{' '}
              <span className="text-sm text-slate-600">(opens GitHub in a new tab)</span>
            </dd>
          </div>
        </dl>
      </section>

      <TeamLeaderActions team={team} onChanged={reload} />

      <section aria-labelledby="members" className="mb-8">
        <h2 id="members" className="mb-3 text-xl font-semibold text-slate-900">
          Members
        </h2>
        <MemberList
          members={team.members}
          teamId={team.id}
          canManage={isLeader}
          onChanged={reload}
        />
      </section>

      <section aria-labelledby="github">
        <h2 id="github" className="mb-3 text-xl font-semibold text-slate-900">
          GitHub sync
        </h2>
        <SyncStatus teamId={team.id} canSync={isLeader} />
      </section>
    </>
  );
}
