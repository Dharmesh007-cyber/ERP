import type { ReactNode } from "react";

import { EmptyState } from "./EmptyState";

export interface DataColumn<TItem> {
  key: string;
  header: string;
  className?: string;
  render: (item: TItem) => ReactNode;
}

interface DataTableProps<TItem> {
  columns: DataColumn<TItem>[];
  rows: TItem[];
  rowKey: (item: TItem) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (item: TItem) => void;
  getRowClassName?: (item: TItem) => string;
}

export function DataTable<TItem>({
  columns,
  rows,
  rowKey,
  emptyTitle = "No records found",
  emptyDescription = "Adjust filters or try a broader search.",
  onRowClick,
  getRowClassName,
}: DataTableProps<TItem>) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-panel">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 ${column.className ?? ""}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className={`hover:bg-slate-50/80 ${onRowClick ? "cursor-pointer" : ""} ${getRowClassName?.(row) ?? ""}`}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((column) => (
                  <td
                    key={`${rowKey(row)}-${column.key}`}
                    className={`whitespace-nowrap px-3 py-2 text-sm text-slate-800 ${column.className ?? ""}`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


