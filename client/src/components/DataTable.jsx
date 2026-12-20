// columns: [{ key, header, render?(row), sortKey?, className? }]
export default function DataTable({ columns, rows, sort, onSort, onRowClick }) {
  const [sortField, sortDir] = (sort || '').split(':');
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            {columns.map((c) => {
              const active = c.sortKey && sortField === c.sortKey;
              return (
                <th key={c.key} className={`px-4 py-3 font-medium ${c.className || ''}`}
                  aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {c.sortKey && onSort ? (
                    <button className="inline-flex items-center gap-1 hover:text-white" onClick={() => onSort(c.sortKey)}>
                      {c.header}<span className="text-brand">{active ? (sortDir === 'asc' ? '▲' : '▼') : ''}</span>
                    </button>
                  ) : c.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((row) => (
            <tr key={row._id} onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`transition hover:bg-white/5 ${onRowClick ? 'cursor-pointer' : ''}`}>
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-3 ${c.className || ''}`}>{c.render ? c.render(row) : row[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
