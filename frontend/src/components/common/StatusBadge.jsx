const tones = {
  gray: 'border-slate-300 bg-slate-100 text-slate-800',
  blue: 'border-blue-300 bg-blue-50 text-blue-800',
  green: 'border-green-300 bg-green-50 text-green-800',
  amber: 'border-amber-300 bg-amber-50 text-amber-900',
  red: 'border-red-300 bg-red-50 text-red-800',
};

export default function StatusBadge({ label, tone = 'gray' }) {
  return (
    <span
      className={`inline-block rounded border px-2 py-0.5 text-sm font-medium ${tones[tone] ?? tones.gray}`}
    >
      {label}
    </span>
  );
}
