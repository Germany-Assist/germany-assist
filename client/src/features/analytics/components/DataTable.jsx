import React from "react";
import { cx } from "../../Dashboard/clientUi";

/**
 * Compact, responsive table used by the analytics tabs. Rows are plain objects;
 * columns declare `key`, `label`, optional `render(row)` and `align`.
 */
export default function DataTable({
  columns = [],
  rows = [],
  emptyLabel = "No rows",
  maxRows,
  className = "",
}) {
  const visible = maxRows ? rows.slice(0, maxRows) : rows;
  return (
    <div className={cx("overflow-x-auto", className)}>
      <table className="min-w-full text-left text-sm">
        <thead>
          <tr className="border-b border-paper-line text-[11px] uppercase tracking-wide text-ink-500">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cx(
                  "whitespace-nowrap px-3 py-2 font-semibold",
                  column.align === "right" && "text-right",
                )}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-3 py-6 text-center text-sm text-ink-500"
              >
                {emptyLabel}
              </td>
            </tr>
          ) : (
            visible.map((row, index) => (
              <tr
                key={row.id ?? row.key ?? index}
                className="border-b border-paper-line/60 last:border-0"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cx(
                      "whitespace-nowrap px-3 py-2.5 text-ink-700",
                      column.align === "right" && "text-right",
                      column.className,
                    )}
                  >
                    {column.render
                      ? column.render(row, index)
                      : row[column.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
