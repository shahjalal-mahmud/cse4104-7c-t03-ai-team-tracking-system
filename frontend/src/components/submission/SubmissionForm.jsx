import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { submissionApi } from '../../api/submissionApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateLiveUrl, validateNotes } from '../../utils/validators.js';
import Button from '../common/Button.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import Input from '../common/Input.jsx';
import Textarea from '../common/Textarea.jsx';
import { useToast } from '../common/Toast.jsx';
import ValidationReport from './ValidationReport.jsx';

const MAX_BYTES = 10 * 1024 * 1024;
const FIX_MESSAGE = 'Please correct the highlighted fields.';
const FAILED_MESSAGE = 'Submission failed validation. Nothing was stored.';
const CODE_MESSAGES = {
  SUBMISSION_EXISTS: 'This milestone was already submitted.',
  TEAM_TOO_SMALL: 'Your team does not have enough members to submit.',
  NOT_TEAM_LEADER: 'Only the Team Leader can submit.',
  MILESTONE_NOT_PUBLISHED: 'This milestone is not published, so it cannot be submitted.',
  FILE_TOO_LARGE: 'A file is larger than 10 MB. Choose a smaller file.',
  UPSTREAM_ERROR:
    'File storage is not available right now. Nothing was stored. Please try again later.',
};

const extOf = (name) => {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
};

function validateFile(file, doc) {
  if (!file) return doc.isRequired ? `Choose a file for ${doc.label}.` : '';
  if (extOf(file.name) !== doc.ext) return `The file must be a .${doc.ext} file.`;
  if (file.size > MAX_BYTES) return 'The file must be 10 MB or smaller.';
  if (file.name !== doc.expected) return `The file name must be exactly ${doc.expected}`;
  return '';
}

export default function SubmissionForm({ milestone, team }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [files, setFiles] = useState({});
  const [liveUrl, setLiveUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [checks, setChecks] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const docs = [...(milestone.documents ?? [])]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((d) => {
      const expected = d.filenamePattern.replaceAll('{TEAM}', team.name);
      return { ...d, expected, ext: extOf(expected) };
    });

  const liveUrlError = () => {
    if (!milestone.requireLiveUrl) return '';
    return liveUrl.trim() ? validateLiveUrl(liveUrl) : 'Live URL is required.';
  };

  const handleFile = (doc, e) => {
    const file = e.target.files?.[0] ?? null;
    setFiles((f) => ({ ...f, [doc.key]: file }));
    setErrors((er) => ({ ...er, [doc.key]: file ? validateFile(file, doc) : '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = {};
    docs.forEach((d) => {
      const msg = validateFile(files[d.key], d);
      if (msg) found[d.key] = msg;
    });
    const urlMsg = liveUrlError();
    if (urlMsg) found.liveUrl = urlMsg;
    const notesMsg = validateNotes(notes);
    if (notesMsg) found.notes = notesMsg;
    setErrors(found);
    setChecks([]);
    if (Object.keys(found).length) {
      setBanner(FIX_MESSAGE);
      return;
    }
    setBanner('');
    setConfirmOpen(true);
  };

  const handleError = (err) => {
    const serverChecks = err.details?.checks;
    if (Array.isArray(serverChecks) && serverChecks.length) {
      setChecks(serverChecks);
      setBanner(FAILED_MESSAGE);
      toast.error(FAILED_MESSAGE);
      return;
    }
    const fields = getFieldErrors(err);
    if (Object.keys(fields).length) {
      setErrors(fields);
      setBanner(FIX_MESSAGE);
      toast.error(FIX_MESSAGE);
      return;
    }
    const message = CODE_MESSAGES[err.code] ?? getErrorMessage(err);
    setBanner(message);
    toast.error(message);
  };

  const send = async () => {
    setSubmitting(true);
    const formData = new FormData();
    if (milestone.requireLiveUrl) formData.append('liveUrl', liveUrl.trim());
    if (notes.trim()) formData.append('notes', notes.trim());
    docs.forEach((d) => {
      if (files[d.key]) formData.append(d.key, files[d.key]);
    });
    try {
      await submissionApi.create(team.id, milestone.id, formData);
      toast.success('Submission received.');
      navigate(`/milestones/${milestone.id}`, { replace: true });
    } catch (err) {
      setConfirmOpen(false);
      setSubmitting(false);
      handleError(err);
    }
  };

  return (
    <div className="max-w-2xl">
      {banner && (
        <div role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <strong>Error: </strong>
          {banner}
        </div>
      )}
      {checks.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 text-lg font-semibold text-slate-900">Validation report</h2>
          <ValidationReport checks={checks} />
        </div>
      )}

      <dl className="mb-6 rounded border border-slate-200 p-4">
        <dt className="text-sm text-slate-600">Repository (read-only)</dt>
        <dd>
          <a
            href={team.repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-medium text-blue-700 underline"
          >
            {team.repositoryUrl}
          </a>
        </dd>
      </dl>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {milestone.requireLiveUrl && (
          <Input
            label="Live URL"
            name="liveUrl"
            type="url"
            required
            placeholder="https://example.com"
            hint="Link to the running project (http or https)."
            value={liveUrl}
            error={errors.liveUrl}
            onChange={(e) => {
              setLiveUrl(e.target.value);
              setErrors((er) => ({ ...er, liveUrl: '' }));
            }}
            onBlur={() => setErrors((er) => ({ ...er, liveUrl: liveUrlError() }))}
          />
        )}

        {docs.map((d) => (
          <div key={d.id}>
            <Input
              label={d.isRequired ? d.label : `${d.label} (optional)`}
              name={d.key}
              type="file"
              accept={`.${d.ext}`}
              required={d.isRequired}
              hint={
                <>
                  Expected file name: <code className="break-all font-semibold">{d.expected}</code>
                </>
              }
              error={errors[d.key]}
              onChange={(e) => handleFile(d, e)}
            />
            <p className="mt-1 break-all text-sm text-slate-700">
              Chosen file: {files[d.key] ? files[d.key].name : 'none'}
            </p>
          </div>
        ))}

        <Textarea
          label="Notes (optional)"
          name="notes"
          hint={`${notes.length} / 2000 characters`}
          value={notes}
          error={errors.notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setErrors((er) => ({ ...er, notes: '' }));
          }}
          onBlur={() => setErrors((er) => ({ ...er, notes: validateNotes(notes) }))}
        />

        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Link
            to={`/milestones/${milestone.id}`}
            className="inline-flex min-h-11 items-center justify-center rounded border border-slate-300 bg-white px-4 py-2 font-medium text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <Button type="submit" loading={submitting}>
            Submit
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit this milestone?"
        message="You can submit only once for this milestone. Continue?"
        confirmText="Submit"
        loading={submitting}
        onConfirm={send}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
