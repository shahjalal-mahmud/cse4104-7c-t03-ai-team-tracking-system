export default function EmptyState({ title, message, action }) {
  return (
    <div className="rounded border border-dashed border-slate-300 p-6 text-center">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {message && <p className="mt-1 text-slate-600">{message}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
