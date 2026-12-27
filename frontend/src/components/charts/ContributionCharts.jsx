import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, PieChart, Pie, Cell,
} from 'recharts';
import ChartCard from './ChartCard.jsx';

const PALETTE = ['#2563eb', '#6366f1', '#0ea5e9', '#8b5cf6', '#14b8a6', '#f59e0b', '#ef4444'];

const num = (n) => Number(n || 0).toLocaleString('en-US');

function ChartTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2
                    shadow-lg backdrop-blur-sm">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      {payload.map((p) => (
        <p key={p.dataKey} className="mt-1 flex items-center gap-2 text-sm">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          <span className="text-slate-600">{p.name}:</span>
          <span className="font-bold text-[#0B1F3A]">
            {num(p.value)}{suffix}
          </span>
        </p>
      ))}
    </div>
  );
}

function CommitsPerMemberChart({ members }) {
  const data = (members ?? [])
    .filter((m) => m.commits > 0)
    .map((m) => ({ name: m.name || m.fullName || 'Unknown', commits: m.commits }))
    .sort((a, b) => b.commits - a.commits);

  const table = (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-slate-200 text-left text-[11px] font-semibold
                       uppercase tracking-wider text-slate-500">
          <th className="py-2 pr-4">Member</th>
          <th className="py-2 text-right">Commits</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {data.map((d, i) => (
          <tr key={d.name} className="text-slate-700">
            <td className="py-2 pr-4">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full"
                      style={{ background: PALETTE[i % PALETTE.length] }} />
                {d.name}
              </span>
            </td>
            <td className="py-2 text-right font-semibold text-[#0B1F3A]">{num(d.commits)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <ChartCard title="Commits per member" table={table}>
      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-xl border
                        border-dashed border-slate-300 bg-slate-50/60">
          <p className="text-sm font-medium text-slate-500">No commit data yet.</p>
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 16, right: 16, left: 0, bottom: 8 }}
                      barCategoryGap="25%">
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0.85} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }}
                     axisLine={{ stroke: '#cbd5e1' }} tickLine={false}
                     interval={0} tickMargin={8} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false}
                     tickLine={false} tickMargin={6} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#eff6ff' }} />
              <Bar dataKey="commits" name="Commits" fill="url(#barGrad)"
                   radius={[8, 8, 0, 0]} maxBarSize={56}
                   animationDuration={700}>
                {data.map((_, i) => (
                  <Cell key={i} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

/* ---------- Baki charts (same data, consistent style) ---------- */

function TimelineChart({ timeline }) {
  const data = (timeline ?? []).map((t) => ({
    date: t.date?.slice(5) || t.date,
    commits: t.commits ?? 0,
  }));
  const table = (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-slate-200 text-left text-[11px] font-semibold
                       uppercase tracking-wider text-slate-500">
          <th className="py-2 pr-4">Date</th>
          <th className="py-2 text-right">Commits</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {data.map((d) => (
          <tr key={d.date} className="text-slate-700">
            <td className="py-2 pr-4">{d.date}</td>
            <td className="py-2 text-right font-semibold text-[#0B1F3A]">{num(d.commits)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <ChartCard title="Commit timeline" table={table}>
      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-xl border
                        border-dashed border-slate-300 bg-slate-50/60">
          <p className="text-sm font-medium text-slate-500">No commit data yet.</p>
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 16, right: 16, left: 0, bottom: 8 }}>
              <defs>
                <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }}
                     axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false}
                     tickLine={false} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Line type="monotone" dataKey="commits" name="Commits"
                    stroke="url(#lineGrad)" strokeWidth={2.5}
                    dot={{ r: 3, fill: '#2563eb', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#6366f1' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

function ActiveDaysChart({ members }) {
  const data = (members ?? [])
    .filter((m) => m.activeDays > 0)
    .map((m) => ({ name: m.name || m.fullName || 'Unknown', activeDays: m.activeDays }))
    .sort((a, b) => b.activeDays - a.activeDays);

  const table = (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-slate-200 text-left text-[11px] font-semibold
                       uppercase tracking-wider text-slate-500">
          <th className="py-2 pr-4">Member</th>
          <th className="py-2 text-right">Active days</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {data.map((d, i) => (
          <tr key={d.name} className="text-slate-700">
            <td className="py-2 pr-4">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full"
                      style={{ background: PALETTE[i % PALETTE.length] }} />
                {d.name}
              </span>
            </td>
            <td className="py-2 text-right font-semibold text-[#0B1F3A]">{num(d.activeDays)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <ChartCard title="Active days per member" table={table}>
      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-xl border
                        border-dashed border-slate-300 bg-slate-50/60">
          <p className="text-sm font-medium text-slate-500">No commit data yet.</p>
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 16, right: 16, left: 0, bottom: 8 }}
                      barCategoryGap="25%">
              <defs>
                <linearGradient id="activeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14b8a6" stopOpacity={1} />
                  <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0.85} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }}
                     axisLine={{ stroke: '#cbd5e1' }} tickLine={false}
                     interval={0} tickMargin={8} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false}
                     tickLine={false} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f0fdfa' }} />
              <Bar dataKey="activeDays" name="Active days" fill="url(#activeGrad)"
                   radius={[8, 8, 0, 0]} maxBarSize={56} animationDuration={700} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

function ShareChart({ members }) {
  const data = (members ?? [])
    .filter((m) => m.commits > 0)
    .map((m) => ({ name: m.name || m.fullName || 'Unknown', value: m.commits }))
    .sort((a, b) => b.value - a.value);

  const table = (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-slate-200 text-left text-[11px] font-semibold
                       uppercase tracking-wider text-slate-500">
          <th className="py-2 pr-4">Member</th>
          <th className="py-2 text-right">Commits</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {data.map((d, i) => (
          <tr key={d.name} className="text-slate-700">
            <td className="py-2 pr-4">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full"
                      style={{ background: PALETTE[i % PALETTE.length] }} />
                {d.name}
              </span>
            </td>
            <td className="py-2 text-right font-semibold text-[#0B1F3A]">{num(d.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <ChartCard title="Share of commits" table={table}>
      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-xl border
                        border-dashed border-slate-300 bg-slate-50/60">
          <p className="text-sm font-medium text-slate-500">No commit data yet.</p>
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" innerRadius={55}
                   outerRadius={95} paddingAngle={3} stroke="#fff" strokeWidth={2}>
                {data.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
              <Legend verticalAlign="bottom" height={36}
                      iconType="circle" iconSize={8}
                      formatter={(v) => <span className="text-xs text-slate-600">{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

/* ---------- Main export ---------- */

export default function ContributionCharts({ metrics, emptyHint }) {
  if (!metrics) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70
                      px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-600">No commit data yet.</p>
        {emptyHint && <p className="mt-1 text-xs text-slate-500">{emptyHint}</p>}
      </div>
    );
  }

  const { members = [], timeline = [], team = {}, excluded = {} } = metrics;
  const countedCommits = team.countedCommits ?? 0;
  const activeDays = team.activeDays ?? 0;
  const additions = team.additions ?? 0;
  const deletions = team.deletions ?? 0;
  const filesChanged = team.filesChanged ?? 0;
  const excludedCount = (excluded.mergeCommits ?? 0) + (excluded.botCommits ?? 0);

  if (countedCommits === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70
                      px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-600">No commit data yet.</p>
        {emptyHint && <p className="mt-1 text-xs text-slate-500">{emptyHint}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary row */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white
                      p-4 shadow-sm sm:grid-cols-3 lg:grid-cols-6 sm:p-5">
        {[
          ['Counted commits', num(countedCommits)],
          ['Active days', num(activeDays)],
          ['Additions', num(additions)],
          ['Deletions', num(deletions)],
          ['Files changed', num(filesChanged)],
          ['Excluded (merge/bot)', num(excludedCount)],
        ].map(([label, value]) => (
          <div key={label} className="text-center sm:text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {label}
            </p>
            <p className="mt-1 text-lg font-bold text-[#0B1F3A]">{value}</p>
          </div>
        ))}
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CommitsPerMemberChart members={members} />
        <ShareChart members={members} />
        <TimelineChart timeline={timeline} />
        <ActiveDaysChart members={members} />
      </div>
    </div>
  );
}