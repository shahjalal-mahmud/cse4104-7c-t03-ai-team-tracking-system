import { Link, useParams } from 'react-router-dom';
import { milestoneApi } from '../../api/milestoneApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import Countdown from '../../components/milestone/Countdown.jsx';
import FileList from '../../components/submission/FileList.jsx';
import ValidationReport from '../../components/submission/ValidationReport.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/errors.js';
import { milestoneStatusLabel, statusLabel } from '../../utils/statusLabels.js';

const ICONS = {
  back: 'M15 19l-7-7 7-7',
  calendar: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  award: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
  link: 'M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71m2.83 2.83a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71',
  file: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  check: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  info: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  lock: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
};

function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={ICONS[name]} />
    </svg>
  );
}

function SectionCard({ icon, title, subtitle, children, className = '' }) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white
                        shadow-[0_4px_24px_-8px_rgba(15,23,42,0.08)] ${className}`}>
      <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/60
                      px-5 py-3.5 sm:px-6">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl
                         bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
          <Icon name={icon} className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#0B1F3A] sm:text-base">
            {title}
          </h2>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

export default function MilestonePage() {
  const { milestoneId } = useParams();
  const { team, isLeader } = useMyTeam();
  const ms = useApi(() => milestoneApi.get(milestoneId), [milestoneId]);
  const subs = useApi(
    () => submissionApi.listForTeam(team.id, { milestoneId }),
    [team?.id, milestoneId],
  );

  if (ms.loading && !ms.data) return <Spinner />;
  if (ms.error) return <ErrorState message={getErrorMessage(ms.error)} onRetry={ms.reload} />;
  if (!ms.data) return null;

  const milestone = ms.data;
  const existing = (subs.data ?? []).find((s) => s.milestoneId === milestone.id);

  return (
    <div className="space-y-6">
      {/* Top Back Link */}
      <Link
        to="/dashboard"
        className="group inline-flex items-center gap-1.5 text-sm font-medium text-slate-500
                   transition-colors hover:text-[#0B1F3A]"
      >
        <Icon name="back" className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        Back to dashboard
      </Link>

      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200
                      bg-linear-to-br from-white via-blue-50/40 to-indigo-50/30 p-6
                      shadow-[0_4px_24px_-8px_rgba(15,23,42,0.08)] sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-300/20 blur-3xl" />
          <div className="absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-indigo-300/20 blur-3xl" />
        </div>

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-blue-600/10 px-2.5 py-0.5
                               text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/20">
                Week {milestone.weekNumber}
              </span>
              <StatusBadge
                label={milestoneStatusLabel(milestone.status)}
                tone={milestone.status === 'published' ? 'green' : 'gray'}
              />
            </div>

            <h1 className="mt-3 font-serif text-2xl font-bold tracking-tight text-[#0B1F3A] sm:text-3xl">
              {milestone.title}
            </h1>

            {milestone.deadline && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="calendar" className="h-4 w-4 text-slate-400" />
                  Deadline: <span className="font-semibold text-[#0B1F3A]">{formatDate(milestone.deadline)}</span>
                </span>
                <Countdown deadline={milestone.deadline} />
              </div>
            )}
          </div>

          {/* Quick info pills */}
          <div className="flex flex-wrap gap-2.5 lg:flex-col">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/80 bg-white/70
                            px-3.5 py-2 backdrop-blur-sm">
              <Icon name="award" className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Max Marks
                </p>
                <p className="text-sm font-bold text-[#0B1F3A]">{milestone.maxMarks}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/80 bg-white/70
                            px-3.5 py-2 backdrop-blur-sm">
              <Icon name={milestone.requireLiveUrl ? 'link' : 'file'}
                className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Live URL
                </p>
                <p className="text-sm font-bold text-[#0B1F3A]">
                  {milestone.requireLiveUrl ? 'Required' : 'Optional'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Left Column */}
        <div className="space-y-6 lg:col-span-2">
          {(milestone.description || milestone.guidelines) && (
            <SectionCard icon="info" title="Overview & Guidelines">
              <div className="space-y-5 text-sm leading-relaxed text-slate-700">
                {milestone.description && (
                  <div>
                    <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Description
                    </h3>
                    <p className="whitespace-pre-line">{milestone.description}</p>
                  </div>
                )}
                {milestone.guidelines && (
                  <div className={milestone.description ? 'border-t border-slate-100 pt-4' : ''}>
                    <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Guidelines
                    </h3>
                    <p className="whitespace-pre-line">{milestone.guidelines}</p>
                  </div>
                )}
              </div>
            </SectionCard>
          )}

          <SectionCard icon="file" title="Required documents"
            subtitle="Files that must be uploaded as part of your submission">
            {!milestone.documents?.length ? (
              <p className="text-sm text-slate-500">No specific documents required for this milestone.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-[11px] font-semibold
                                   uppercase tracking-wider text-slate-500">
                      <th className="pb-2.5 pr-4">Document</th>
                      <th className="pb-2.5 pr-4">Expected filename</th>
                      <th className="pb-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {milestone.documents.map((doc) => (
                      <tr key={doc.key} className="text-slate-700">
                        <td className="py-3 pr-4 font-medium text-[#0B1F3A]">{doc.label}</td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                          {doc.filenamePattern?.replace('{TEAM}', team?.name || 'TEAM')}
                        </td>
                        <td className="py-3 text-right">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold
                            ${doc.required
                              ? 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200'
                              : 'bg-slate-100 text-slate-600'}`}>
                            {doc.required ? 'Required' : 'Optional'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>

        {/* Right Sidebar: Submission & Grade */}
        <div className="space-y-6">
          <SectionCard icon="check" title="Your submission">
            {!team ? (
              <p className="text-sm text-slate-500">You need to join a team before submitting.</p>
            ) : existing ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <StatusBadge label={statusLabel(existing.status, 'student')} tone="green" />
                  {existing.isLate && <StatusBadge label="Late" tone="amber" />}
                </div>
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Submitted</dt>
                    <dd className="font-medium text-[#0B1F3A]">{formatDate(existing.submittedAt)}</dd>
                  </div>
                  {existing.liveUrl && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Live URL</dt>
                      <dd className="truncate text-right">
                        <a href={existing.liveUrl} target="_blank" rel="noreferrer"
                          className="text-blue-600 underline underline-offset-2 hover:text-blue-700">
                          {existing.liveUrl}
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                {existing.files?.length > 0 && (
                  <div className="border-t border-slate-100 pt-4">
                    <FileList submissionId={existing.id} files={existing.files} />
                  </div>
                )}

                {existing.validationReport && (
                  <div className="border-t border-slate-100 pt-4">
                    <ValidationReport checks={existing.validationReport} />
                  </div>
                )}

                {existing.grade?.status === 'published' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                      Published Grade
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#0B1F3A]">
                      {existing.grade.totalScore} <span className="text-sm font-medium text-slate-500">/ {milestone.maxMarks}</span>
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  You have not submitted anything for this milestone yet.
                </p>
                {!isLeader ? (
                  <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3
                                  text-xs text-slate-600 ring-1 ring-inset ring-slate-200">
                    <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>Only the team leader can submit coursework on behalf of the team.</span>
                  </div>
                ) : (
                  <Link
                    to={`/milestones/${milestone.id}/submit`}
                    className="flex h-11 w-full items-center justify-center rounded-xl
                               bg-blue-600 text-sm font-semibold text-white shadow-sm
                               transition hover:bg-blue-700"
                  >
                    Submit milestone
                  </Link>
                )}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}