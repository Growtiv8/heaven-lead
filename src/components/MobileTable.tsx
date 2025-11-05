interface Column<T> {
  key: keyof T;
  label: string;
  render?: (value: T[keyof T], item: T) => React.ReactNode;
  hidden?: boolean;
}

interface MobileTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyField: keyof T;
  actions?: (item: T) => React.ReactNode;
  emptyMessage?: string;
}

export default function MobileTable<T>({
  data,
  columns,
  keyField,
  actions,
  emptyMessage = 'No data available',
}: MobileTableProps<T>) {
  const visibleColumns = columns.filter((c) => !c.hidden);

  if (data.length === 0) {
    return (
      <div className="text-center py-8 bg-white rounded-lg border border-gray-200">
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {visibleColumns.map((col) => (
                <th
                  key={String(col.key)}
                  className="px-6 py-3 text-left text-sm font-semibold text-gray-900"
                >
                  {col.label}
                </th>
              ))}
              {actions && <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.map((item) => (
              <tr key={String(item[keyField])} className="hover:bg-gray-50 transition">
                {visibleColumns.map((col) => (
                  <td key={String(col.key)} className="px-6 py-4 text-sm text-gray-900">
                    {col.render ? col.render(item[col.key], item) : String(item[col.key])}
                  </td>
                ))}
                {actions && (
                  <td className="px-6 py-4 text-right text-sm space-x-2">{actions(item)}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {data.map((item) => (
          <div
            key={String(item[keyField])}
            className="bg-white rounded-lg border border-gray-200 p-4 space-y-3"
          >
            {visibleColumns.map((col) => (
              <div key={String(col.key)} className="flex justify-between items-start">
                <span className="text-sm font-medium text-gray-600">{col.label}</span>
                <span className="text-sm text-gray-900 text-right max-w-[60%]">
                  {col.render ? col.render(item[col.key], item) : String(item[col.key])}
                </span>
              </div>
            ))}
            {actions && <div className="pt-3 border-t border-gray-100 space-y-2">{actions(item)}</div>}
          </div>
        ))}
      </div>
    </>
  );
}
