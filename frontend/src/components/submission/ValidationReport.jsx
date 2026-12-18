import StatusBadge from '../common/StatusBadge.jsx';

const CHECK = {
  passed: ['Passed', 'green'],
  failed: ['Failed', 'red'],
  skipped: ['Skipped', 'gray'],
  error: ['Error', 'amber'],
};

const humanize = (v) => {
  const t = String(v ?? '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Check';
};

export default function ValidationReport({ checks }) {
  if (!checks?.length) return <p className="text-slate-600">No checks were recorded.</p>;
  return (
    <ul className="divide-y divide-slate-200 rounded border border-slate-200">
      {checks.map((c, i) => {
        const [label, tone] = CHECK[c.status] ?? [humanize(c.status), 'gray'];
        return (
          <li key={`${c.checkType}-${i}`} className="flex flex-wrap items-start gap-3 p-3">
            <StatusBadge label={label} tone={tone} />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-slate-900">{humanize(c.checkType)}</p>
              {c.message && <p className="text-slate-700">{c.message}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
