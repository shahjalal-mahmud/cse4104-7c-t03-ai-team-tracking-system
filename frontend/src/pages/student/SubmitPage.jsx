import { Link, useParams } from 'react-router-dom';
import { courseApi } from '../../api/courseApi.js';
import { milestoneApi } from '../../api/milestoneApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import ErrorState from '../../components/common/ErrorState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import SubmissionForm from '../../components/submission/SubmissionForm.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getErrorMessage } from '../../utils/errors.js';

const NONE = { data: null, meta: null };
const backClass = 'inline-block min-h-11 py-2 font-medium text-blue-700 underline';

function Blocked({ message, to, linkText }) {
  return (
    <>
      <PageHeader title="Submit milestone" />
      <p role="status" className="mb-2">
        {message}
      </p>
      <Link to={to} className={backClass}>
        {linkText}
      </Link>
    </>
  );
}

export default function SubmitPage() {
  const { milestoneId } = useParams();
  const { team, hasTeam, isLeader, loading: teamLoading } = useMyTeam();
  const ms = useApi(() => milestoneApi.get(milestoneId), [milestoneId]);
  const course = useApi(() => courseApi.get(), []);
  const existing = useApi(async () => {
    if (!team) return NONE;
    const { data: list } = await submissionApi.listForTeam(team.id, { pageSize: 100 });
    const items = Array.isArray(list) ? list : (list?.items ?? []);
    return { data: items.find((s) => s.milestone?.id === milestoneId) ?? null, meta: null };
  }, [team?.id, milestoneId]);

  const back = `/milestones/${milestoneId}`;
  const error = ms.error ?? course.error ?? existing.error;
  const reloadAll = () => {
    ms.reload();
    course.reload();
    existing.reload();
  };

  if (teamLoading && !team) return <Spinner />;
  if (!hasTeam) {
    return (
      <Blocked
        message="You need a team before you can submit."
        to="/team/create"
        linkText="Create your team"
      />
    );
  }
  if (!isLeader) {
    return (
      <Blocked message="Only the Team Leader can submit." to={back} linkText="Back to milestone" />
    );
  }
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={reloadAll} />;
  if (
    (ms.loading && !ms.data) ||
    (course.loading && !course.data) ||
    (existing.loading && !existing.data)
  ) {
    return <Spinner />;
  }

  const m = ms.data;
  if (!m) return null;
  const minSize = course.data?.minTeamSize ?? 0;

  if (m.status !== 'published') {
    return (
      <Blocked
        message="This milestone is not published, so it cannot be submitted."
        to="/dashboard"
        linkText="Back to dashboard"
      />
    );
  }
  if (existing.data) {
    return (
      <Blocked
        message="This milestone was already submitted."
        to={back}
        linkText="Back to milestone"
      />
    );
  }
  if (team.memberCount < minSize) {
    return (
      <Blocked
        message={`Your team needs at least ${minSize} members before you can submit.`}
        to={back}
        linkText="Back to milestone"
      />
    );
  }

  return (
    <>
      <PageHeader title={`Submit: ${m.title}`} subtitle={`Week ${m.weekNumber}`} />
      <SubmissionForm milestone={m} team={team} />
    </>
  );
}
