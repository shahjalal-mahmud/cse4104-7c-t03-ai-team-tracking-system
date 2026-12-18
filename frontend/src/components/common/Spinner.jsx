export default function Spinner({ label = 'Loading…' }) {
  return (
    <div role="status" className="p-6 text-center text-slate-600">
      {label}
    </div>
  );
}
