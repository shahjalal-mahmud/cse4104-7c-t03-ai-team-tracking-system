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

/* ---------- Icons ---------- */
const AlertIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v4M12 17h.01" />
  </svg>
);

const RepoIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
  </svg>
);

const ExternalLinkIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
  </svg>
);

const UploadIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="M17 8l-5-5-5 5" />
    <path d="M12 3v12" />
  </svg>
);

const FileCheckIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6" />
    <path d="m9 15 2 2 4-4" />
  </svg>
);

/* ---------- Sub-section card ---------- */
function SubSection({ icon: Icon, title, subtitle, accent = 'blue', children }) {
  const accents = {
    blue: 'from-blue-500 to-indigo-500',
    emerald: 'from-emerald-500 to-teal-500',
    amber: 'from-amber-500 to-orange-500',
    slate: 'from-slate-600 to-slate-800',
  };
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100
                      bg-linear-to-r from-slate-50/80 to-white px-5 py-3.5 sm:px-6">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
                          bg-linear-to-br ${accents[accent]} text-white shadow-sm`}>
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-[#0B1F3A]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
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

  const selectedCount = docs.filter((d) => files[d.key]).length;

  return (
    <div className="space-y-6">
      {/* ===== Error banner ===== */}
      {banner && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200
                     bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <strong className="font-semibold">Error: </strong>
            {banner}
          </div>
        </div>
      )}

      {/* ===== Validation report ===== */}
      {checks.length > 0 && (
        <SubSection
          icon={FileCheckIcon}
          title="Validation report"
          subtitle="Checks that failed on the server"
          accent="amber"
        >
          <ValidationReport checks={checks} />
        </SubSection>
      )}

      {/* ===== Repository card ===== */}
      <div className="flex items-start gap-3 rounded-2xl border border-slate-200
                      bg-white p-4 shadow-sm">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl
                         bg-slate-100 text-slate-600">
          <RepoIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Repository (read-only)
          </p>
          <a
            href={team.repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex max-w-full items-center gap-1.5 break-all
                       text-sm font-semibold text-blue-700 hover:underline"
          >
            <span className="truncate">{team.repositoryUrl}</span>
            <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>
      </div>

      {/* ===== Main form ===== */}
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Live URL + Notes card */}
        <SubSection
          icon={UploadIcon}
          title="Submission details"
          subtitle="Links and notes for this milestone"
          accent="blue"
        >
          <div className="space-y-5">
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
                onBlur={() =>
                  setErrors((er) => ({ ...er, liveUrl: liveUrlError() }))
                }
              />
            )}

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
              onBlur={() =>
                setErrors((er) => ({ ...er, notes: validateNotes(notes) }))
              }
            />
          </div>
        </SubSection>

        {/* Files card */}
        {docs.length > 0 && (
          <SubSection
            icon={FileCheckIcon}
            title="Required documents"
            subtitle={`Upload ${docs.length} file${docs.length === 1 ? '' : 's'} · ${selectedCount} selected`}
            accent="emerald"
          >
            <div className="space-y-5">
              {docs.map((d) => {
                const chosen = files[d.key];
                return (
                  <div key={d.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <Input
                      label={d.isRequired ? d.label : `${d.label} (optional)`}
                      name={d.key}
                      type="file"
                      accept={`.${d.ext}`}
                      required={d.isRequired}
                      hint={
                        <>
                          Expected file name:{' '}
                          <code className="break-all font-semibold text-blue-700">
                            {d.expected}
                          </code>
                        </>
                      }
                      error={errors[d.key]}
                      onChange={(e) => handleFile(d, e)}
                    />
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          chosen ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                      Chosen file:{' '}
                      <span className="font-semibold text-[#0B1F3A]">
                        {chosen ? chosen.name : 'none'}
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>
          </SubSection>
        )}

        {/* Footer actions */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center
                        sm:justify-end">
          <Link
            to={`/milestones/${milestone.id}`}
            className="inline-flex min-h-11 items-center justify-center rounded-full
                       border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold
                       text-slate-700 shadow-sm transition hover:bg-slate-50
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60"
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