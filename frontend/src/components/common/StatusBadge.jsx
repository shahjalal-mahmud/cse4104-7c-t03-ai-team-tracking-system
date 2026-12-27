const tones = {
  gray: 'border-slate-300 bg-slate-50 text-slate-700',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
  green: 'border-green-300 bg-green-50 text-green-900',
  amber: 'border-amber-300 bg-amber-50 text-amber-900',
  red: 'border-red-300 bg-red-50 text-red-900',
};

export default function StatusBadge({ label, tone = 'gray' }) {
  return (
    <span
      className={`inline-block rounded-full border px-3 py-0.5 text-sm font-semibold
                  ${tones[tone] ?? tones.gray}`}
    >
      {label}
    </span>
  );
}