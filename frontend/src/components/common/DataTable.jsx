export default function DataTable({ columns, rows, rowKey = 'id', caption, emptyMessage }) {
  if (rows.length === 0 && emptyMessage) {
    return <p className="rounded border border-slate-200 p-4 text-slate-600">{emptyMessage}</p>;
  }
  const keyOf = (row) => (typeof rowKey === 'function' ? rowKey(row) : row[rowKey]);

  return (
    <div
      role="region"
      aria-label={caption || 'Data table'}
      tabIndex={0}
      className="overflow-x-auto rounded border border-slate-200"
    >
      <table className="w-full border-collapse text-left text-base">
        {caption && (
          <caption className="p-3 text-left font-semibold text-slate-900">{caption}</caption>
        )}
        <thead className="bg-slate-100 text-slate-900">
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={keyOf(row)} className="border-t border-slate-200 align-top">
              {columns.map((col) => (
                <td key={col.key} className="px-3 py-2">
                  {col.render ? col.render(row) : (row[col.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
