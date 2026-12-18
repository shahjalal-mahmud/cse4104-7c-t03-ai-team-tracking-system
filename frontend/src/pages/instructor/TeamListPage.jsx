import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { courseApi } from '../../api/courseApi.js';
import { teamApi } from '../../api/teamApi.js';
import Button from '../../components/common/Button.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import Input from '../../components/common/Input.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import Select from '../../components/common/Select.jsx';
import Spinner from '../../components/common/Spinner.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getErrorMessage } from '../../utils/errors.js';

const PAGE_SIZE = 20;

const columns = [
  {
    key: 'name',
    header: 'Team',
    render: (t) => (
      <Link to={`/instructor/teams/${t.id}`} className="font-medium text-blue-700 underline">
        {t.name}
      </Link>
    ),
  },
  { key: 'section', header: 'Section' },
  { key: 'projectTitle', header: 'Project title' },
  { key: 'leader', header: 'Leader', render: (t) => t.leader?.fullName ?? '—' },
  { key: 'memberCount', header: 'Members' },
];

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
        <Pagination meta={teams.meta} onPageChange={setPage} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Teams" />
      <form
        onSubmit={(e) => e.preventDefault()}
        className="mb-6 grid gap-4 sm:grid-cols-[1fr_14rem_auto] sm:items-end"
      >
        <Input
          label="Search by team name"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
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
      {body}
    </>
  );
}
