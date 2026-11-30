import React from "react";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "../../../i18n/index.jsx";

const MultiUseTable = ({
  columns,
  data,
  loading,
  pagination,
  onPageChange,
  emptyMessage,
  rowClassName,
}) => {
  const t = useT();
  return (
    <div className="relative overflow-hidden rounded-2xl border border-paper-line bg-white">
      {loading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/70">
          <Loader2
            className="animate-spin text-ink-900"
            size={24}
            aria-label={t("client.ui.loading")}
          />
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-paper-line bg-paper-subtle">
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className={`px-5 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-500 ${
                    col.align === "right" ? "text-right" : ""
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.length > 0 ? (
              data.map((row, rowIndex) => (
                <tr
                  key={row.id || rowIndex}
                  className={`group border-b border-paper-line/70 transition-colors last:border-0 hover:bg-paper-subtle ${
                    rowClassName ? rowClassName(row) : ""
                  }`}
                >
                  {columns.map((col, colIndex) => (
                    <td
                      key={colIndex}
                      className={`px-5 py-4 text-[13px] text-ink-600 ${
                        col.align === "right" ? "text-right" : ""
                      }`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-16 text-center text-[13px] text-ink-500"
                >
                  {emptyMessage ?? t("client.table.noRecords")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex items-center justify-between gap-3 border-t border-paper-line px-5 py-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-500">
            {t("client.table.page", null, {
              page: pagination.page,
              total: pagination.totalPages,
            })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              aria-label={t("client.table.previousPage")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-paper-line text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-950 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              aria-label={t("client.table.nextPage")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-paper-line text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-950 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiUseTable;
