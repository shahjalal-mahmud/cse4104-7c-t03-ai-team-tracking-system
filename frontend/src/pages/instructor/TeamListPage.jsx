import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { courseApi } from '../../api/courseApi.js';
import { teamApi } from '../../api/teamApi.js';
import Button from '../../components/common/Button.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Input from '../../components/common/Input.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import Select from '../../components/common/Select.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getErrorMessage } from '../../utils/errors.js';

const PAGE_SIZE = 20;

/* ---------- Icons ---------- */
const SparkIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
  </svg>
);

const UsersIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const SearchIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const FilterIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M3 6h18M7 12h10M11 18h2" />
  </svg>
);

const CloseIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

const linkClass =
  'font-semibold text-blue-700 transition hover:text-blue-600 hover:underline';

const initials = (name) =>
  String(name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?';

function LeaderCell({ leader }) {
  if (!leader?.fullName) return <span className="text-slate-400">—</span>;
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full
                       bg-blue-50 text-[10px] font-semibold text-blue-700
                       ring-1 ring-blue-100">
        {initials(leader.fullName)}
      </span>
      <span className="truncate text-sm font-medium text-slate-700">
        {leader.fullName}
      </span>
    </div>
  );
}

const columns = [
  {
    key: 'name',
    header: 'Team',
    render: (t) => (
      <Link to={`/instructor/teams/${t.id}`} className={linkClass}>
        {t.name}
      </Link>
    ),
  },
  { key: 'section', header: 'Section' },
  {
    key: 'projectTitle',
    header: 'Project title',
    render: (t) => (
      <span className="text-slate-600">{t.projectTitle || '—'}</span>
    ),
  },
  {
    key: 'leader',
    header: 'Leader',
    render: (t) => <LeaderCell leader={t.leader} />,
  },
  {
    key: 'memberCount',
    header: 'Members',
    render: (t) => (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100
                       px-2.5 py-0.5 text-xs font-semibold text-slate-700">
        {t.memberCount ?? 0}
      </span>
    ),
  },
];

function FilterChip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1
                     text-xs font-semibold text-blue-700 ring-1 ring-blue-100">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter ${label}`}
        className="rounded-full p-0.5 text-blue-500 transition hover:bg-blue-100
                   hover:text-blue-700"
      >
        <CloseIcon className="h-3 w-3" />
      </button>
    </span>
  );
}

export default function TeamListPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [section, setSection] = useState('');
  const [page, setPage] = useState(1);
  const course = useApi(() => courseApi.get(), []);
  const teams = useApi(
    () => teamApi.list({ search: search.trim(), section, page, pageSize: PAGE_SIZE }),
    [search, section, page],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(id);
  }, [searchInput]);

  const reset = () => {
    setSearchInput('');
    setSearch('');
    setSection('');
    setPage(1);
  };

  const raw = teams.data;
  const rows = Array.isArray(raw) ? raw : (raw?.items ?? []);
  const sections = course.data?.allowedSections ?? [];
  const filtered = Boolean(search.trim() || section);
  const total = teams.meta?.total ?? rows.length;
  const activeCount = (search.trim() ? 1 : 0) + (section ? 1 : 0);

  let body;
  if (teams.error) {
    body = <ErrorState message={getErrorMessage(teams.error)} onRetry={teams.reload} />;
  } else if (teams.loading && !raw) {
    body = <Spinner />;
  } else if (rows.length === 0) {
    body = (
      <EmptyState
        title="No teams found."
        message={filtered ? 'Try a different search or section.' : undefined}
      />
    );
  } else {
    body = (
      <>
        <DataTable caption="Teams" columns={columns} rows={rows} rowKey="id" />
        {teams.loading && <Spinner label="Updating…" />}
      </>
    );
  }

  return (
    <div className="space-y-6">
      {/* ===== Hero band ===== */}
      <section className="relative overflow-hidden rounded-3xl
                          bg-linear-to-br from-[#0B1F3A] via-[#122c4f] to-[#0B1F3A]
                          p-6 text-white shadow-xl sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -bottom-24 -left-16 h-48 w-48 rounded-full border border-white/8" />
          <div className="absolute right-16 top-8 h-20 w-20 rounded-2xl border border-white/8 rotate-12" />
        </div>

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase
                            tracking-widest text-blue-200/80">
              <SparkIcon className="h-3.5 w-3.5" />
              Team directory
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Teams</h1>
            <p className="mt-2 text-sm text-blue-100/70">
              Browse all teams, filter by section, and open a team to view details.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {total > 0 && (
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10
                               px-4 py-2 text-sm font-semibold text-white
                               ring-1 ring-white/20">
                <UsersIcon className="h-4 w-4" />
                {total} {total === 1 ? 'team' : 'teams'}
              </span>
            )}
            {filtered && (
              <span className="inline-flex items-center gap-1.5 rounded-full
                               bg-white/10 px-3 py-2 text-xs font-semibold text-blue-100
                               ring-1 ring-white/20">
                {rows.length} shown
              </span>
            )}
          </div>
        </div>
      </section>

      {/* ===== Filter bar card ===== */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg
                             bg-blue-50 text-blue-600">
              <FilterIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#0B1F3A]">Filters</h2>
              <p className="text-xs text-slate-500">Search and narrow the team list</p>
            </div>
          </div>

          {activeCount > 0 && (
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px]
                             font-semibold text-blue-700 ring-1 ring-blue-100">
              {activeCount} active
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid gap-4 sm:grid-cols-[1fr_14rem_auto] sm:items-end"
        >
          <div className="relative">
            <Input
              label="Search by team name"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-9.5 h-4 w-4
                         text-slate-400"
            />
          </div>

          <Select
            label="Section"
            value={section}
            onChange={(e) => {
              setSection(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All sections</option>
            {sections.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Button variant="secondary" onClick={reset}>
            Reset filters
          </Button>
        </form>

        {/* Active filter chips */}
        {activeCount > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t
                          border-slate-100 pt-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider
                             text-slate-500">
              Active:
            </span>
            {search.trim() && (
              <FilterChip
                label={`Search: "${search.trim()}"`}
                onRemove={() => {
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              />
            )}
            {section && (
              <FilterChip
                label={`Section: ${section}`}
                onRemove={() => {
                  setSection('');
                  setPage(1);
                }}
              />
            )}
          </div>
        )}
      </section>

      {/* ===== Table card ===== */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100
                        bg-linear-to-r from-slate-50/80 to-white px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl
                             bg-linear-to-br from-blue-500 to-indigo-500 text-white shadow-sm">
              <UsersIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A]">All teams</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {filtered ? 'Filtered results' : 'Sorted by newest first'}
              </p>
            </div>
          </div>

          {rows.length > 0 && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold
                             text-blue-700 ring-1 ring-blue-100">
              {filtered ? `${rows.length} shown` : `${total} total`}
            </span>
          )}
        </div>

        <div className="p-4 sm:p-6">{body}</div>

        {teams.meta && rows.length > 0 && (
          <div className="border-t border-slate-100 px-4 py-3 sm:px-6">
            <Pagination meta={teams.meta} onPageChange={setPage} />
          </div>
        )}
      </section>
    </div>
  );
}