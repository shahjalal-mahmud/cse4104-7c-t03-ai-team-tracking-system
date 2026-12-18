import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DataTable from '../common/DataTable.jsx';
import EmptyState from '../common/EmptyState.jsx';
import ChartCard from './ChartCard.jsx';

const BLUE = '#1d4ed8';
const GRAY = '#64748b';
const round1 = (n) => Math.round(Number(n || 0) * 10) / 10;
const num = (n) => Number(n || 0).toLocaleString('en-US');
const shortName = (s) => (String(s).length > 14 ? `${String(s).slice(0, 13)}…` : s);

function MemberBars({ data, dataKey, name, percent = false }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" interval={0} tickFormatter={shortName} />
        <YAxis
          allowDecimals={percent}
          domain={percent ? [0, 100] : [0, 'auto']}
          tickFormatter={percent ? (v) => `${v}%` : undefined}
        />
        <Tooltip formatter={(v) => (percent ? `${v}%` : v)} />
        <Bar dataKey={dataKey} name={name} fill={BLUE} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="text-lg font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

export default function ContributionCharts({ metrics, emptyHint }) {
  const team = metrics?.team;
  if (!metrics || !team?.countedCommits) {
    return <EmptyState title="No commit data yet." message={emptyHint} />;
  }

  const members = metrics.members ?? [];
  const timeline = metrics.timeline ?? [];
  const excluded = metrics.excluded ?? {};
  const memberData = members.map((m) => ({
    id: m.userId,
    name: m.fullName,
    commits: m.commits,
    activeDays: m.activeDays,
    share: round1(m.sharePercent),
  }));
  const shareData = [...memberData];
  if (team.unassignedCommits > 0) {
    shareData.push({
      id: 'unassigned',
      name: 'Unassigned',
      share: round1((team.unassignedCommits / team.countedCommits) * 100),
      fill: GRAY,
    });
  }

  return (
    <div className="space-y-6">
      <section aria-label="Summary" className="rounded border border-slate-200 p-4">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Stat label="Counted commits" value={num(team.countedCommits)} />
          <Stat label="Active days" value={num(team.activeDays)} />
          <Stat label="Additions" value={num(team.additions)} />
          <Stat label="Deletions" value={num(team.deletions)} />
          <Stat label="Files changed" value={num(team.filesChanged)} />
        </dl>
        <p className="mt-3 text-sm text-slate-700">
          {num(excluded.mergeCommits)} merge commits and {num(excluded.botCommits)} bot commits are
          excluded.
        </p>
      </section>

      <ChartCard
        title="Commits per member"
        table={
          <DataTable
            caption="Commits per member"
            columns={[
              { key: 'name', header: 'Member' },
              { key: 'commits', header: 'Commits' },
            ]}
            rows={memberData}
            rowKey="id"
          />
        }
      >
        <MemberBars data={memberData} dataKey="commits" name="Commits" />
      </ChartCard>

      <ChartCard
        title="Activity timeline (commits per day)"
        table={
          <DataTable
            caption="Commits per day"
            columns={[
              { key: 'date', header: 'Date' },
              { key: 'commits', header: 'Commits' },
            ]}
            rows={timeline}
            rowKey="date"
            emptyMessage="No activity data."
          />
        }
      >
        {timeline.length === 0 ? (
          <p className="text-slate-600">No activity data.</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={timeline} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" minTickGap={24} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="commits"
                name="Commits"
                stroke={BLUE}
                strokeWidth={2}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <ChartCard
        title="Active days per member"
        table={
          <DataTable
            caption="Active days per member"
            columns={[
              { key: 'name', header: 'Member' },
              { key: 'activeDays', header: 'Active days' },
            ]}
            rows={memberData}
            rowKey="id"
          />
        }
      >
        <MemberBars data={memberData} dataKey="activeDays" name="Active days" />
      </ChartCard>

      <ChartCard
        title="Contribution share"
        table={
          <DataTable
            caption="Share of counted commits"
            columns={[
              { key: 'name', header: 'Member' },
              { key: 'share', header: 'Share', render: (r) => `${r.share}%` },
            ]}
            rows={shareData}
            rowKey="id"
          />
        }
      >
        <MemberBars data={shareData} dataKey="share" name="Share" percent />
      </ChartCard>
    </div>
  );
}
