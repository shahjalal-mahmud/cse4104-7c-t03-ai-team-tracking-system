import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { courseApi } from '../../api/courseApi.js';
import { teamApi } from '../../api/teamApi.js';
import Button from '../../components/common/Button.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Input from '../../components/common/Input.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Select from '../../components/common/Select.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { required, validateProjectTitle, validateRepositoryUrl } from '../../utils/validators.js';

const REPO_CODES = [
  'INVALID_REPOSITORY_URL',
  'REPOSITORY_UNREACHABLE',
  'REPOSITORY_IN_USE',
  'GITHUB_RATE_LIMITED',
];
const BANNER_MESSAGES = {
  ALREADY_IN_TEAM: 'You already belong to a team.',
  TEAM_LIMIT_REACHED: 'This section already has 99 teams.',
};
const FIX_MESSAGE = 'Please correct the highlighted fields.';

const validateField = (name, v) => {
  if (name === 'section') return required(v.section, 'Section');
  if (name === 'projectTitle') return validateProjectTitle(v.projectTitle);
  return validateRepositoryUrl(v.repositoryUrl);
};

const validateAll = (v) => {
  const errors = {};
  ['section', 'projectTitle', 'repositoryUrl'].forEach((name) => {
    const msg = validateField(name, v);
    if (msg) errors[name] = msg;
  });
  return errors;
};

export default function CreateTeamPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { hasTeam, loading: teamLoading, reload } = useMyTeam();
  const {
    data: course,
    loading: courseLoading,
    error: courseError,
    reload: reloadCourse,
  } = useApi(() => courseApi.get(), []);
  const [values, setValues] = useState({ section: '', projectTitle: '', repositoryUrl: '' });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (hasTeam) return <Navigate to="/team" replace />;
  if (teamLoading || (courseLoading && !course)) return <Spinner />;
  if (courseError)
    return <ErrorState message={getErrorMessage(courseError)} onRetry={reloadCourse} />;

  const sections = course?.allowedSections ?? [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setErrors((er) => ({ ...er, [name]: validateField(name, values) }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validateAll(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setBanner(FIX_MESSAGE);
      return;
    }
    setBanner('');
    setConfirmOpen(true);
  };

  const handleError = (err) => {
    const message = getErrorMessage(err);
    if (err.code === 'VALIDATION_ERROR') {
      const fields = getFieldErrors(err);
      setErrors(fields);
      setBanner(Object.keys(fields).length ? FIX_MESSAGE : message);
    } else if (REPO_CODES.includes(err.code)) {
      setErrors({
        repositoryUrl:
          err.code === 'INVALID_REPOSITORY_URL'
            ? 'Use a link like https://github.com/owner/repository.'
            : message,
      });
      setBanner(FIX_MESSAGE);
    } else {
      setBanner(BANNER_MESSAGES[err.code] ?? message);
      if (err.code === 'ALREADY_IN_TEAM') reload();
    }
    toast.error(BANNER_MESSAGES[err.code] ?? message);
  };

  const createTeam = async () => {
    setSubmitting(true);
    try {
      const { data } = await teamApi.create({
        section: values.section,
        projectTitle: values.projectTitle.trim(),
        repositoryUrl: values.repositoryUrl.trim(),
      });
      toast.success(data?.name ? `Team ${data.name} was created.` : 'Team created.');
      reload();
      navigate('/team', { replace: true });
    } catch (err) {
      setConfirmOpen(false);
      setSubmitting(false);
      handleError(err);
    }
  };

  return (
    <div className="max-w-xl">
      <PageHeader
        title="Create your team"
        subtitle="Choose your section and enter your project details."
      />

      {banner && (
        <div role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <strong>Error: </strong>
          {banner}
        </div>
      )}

      {sections.length === 0 ? (
        <EmptyState
          title="No sections available"
          message="The course has no sections open for teams yet."
        />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Select
            label="Section"
            name="section"
            required
            value={values.section}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.section}
          >
            <option value="">Select a section</option>
            {sections.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Input
            label="Project title"
            name="projectTitle"
            required
            value={values.projectTitle}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.projectTitle}
            hint="3–150 characters."
          />
          <div>
            <Input
              label="Repository URL"
              name="repositoryUrl"
              type="url"
              required
              placeholder="https://github.com/owner/repository"
              value={values.repositoryUrl}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.repositoryUrl}
            />
            <p className="mt-1 text-sm text-slate-700">
              The repository cannot be changed after the team is created. Check the link carefully.
            </p>
          </div>
          <Button type="submit" loading={submitting} className="w-full sm:w-auto">
            Create team
          </Button>
        </form>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Create this team?"
        message="Create this team? The repository cannot be changed later."
        confirmText="Create team"
        loading={submitting}
        onConfirm={createTeam}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
