export default function DataTable({ columns, rows, rowKey, caption, emptyMessage = 'No data.' }) {
  if (!rows?.length) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60
                    px-4 py-8 text-center text-sm text-slate-500">
        {emptyMessage}
      </p>
    );
  }

  const getKey = (row) => (typeof rowKey === 'function' ? rowKey(row) : row[rowKey]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-full border-separate border-spacing-0 text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="text-left">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className="whitespace-nowrap border-b border-slate-200 bg-slate-50/80
                           px-4 py-3 text-[11px] font-semibold uppercase tracking-wider
                           text-slate-500 first:rounded-tl-xl last:rounded-tr-xl"
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={getKey(row)}
              className="group transition hover:bg-blue-50/50"
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className="border-b border-slate-100 px-4 py-3.5 align-middle
                             text-slate-700 last:border-b-0"
                >
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}