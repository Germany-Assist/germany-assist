import React from "react";
import { useT } from "../../../i18n/index.jsx";
import { statusLabel } from "../../../features/Dashboard/clientUi";

const statusStyles = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  active: "border-paper-line bg-white text-ink-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  disputed: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-paper-line bg-paper-subtle text-ink-500",
};

export function PendingOrders({
  items = [],
  onItemClick,
  onViewAll,
  emptyMessage,
}) {
  const t = useT();
  if (!items.length) {
    return (
      <div className="py-10 text-center text-[13px] text-ink-500">
        {emptyMessage ?? t("client.table.noPendingOrders")}
      </div>
    );
  }

  return (
    <div>
      {items.slice(0, 5).map((item, idx) => (
        <div
          key={item.id || idx}
          onClick={() => onItemClick?.(item)}
          className="flex cursor-pointer items-center gap-3 border-b border-paper-line/70 py-3 last:border-0 hover:bg-paper-subtle"
        >
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-ink-950">
              {item.service}
            </div>
            <div className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.06em] text-ink-400">
              {item.client} · #{item.orderId}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[12.5px] font-medium text-ink-950">
              {item.amount}
            </div>
            <span
              className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] ${
                statusStyles[item.status] || statusStyles.pending
              }`}
            >
              {statusLabel(item.status, t)}
            </span>
          </div>
        </div>
      ))}

      {items.length > 5 && (
        <button
          type="button"
          onClick={onViewAll}
          className="mt-3 inline-flex min-h-9 items-center text-[12px] font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-900"
        >
          {t("client.table.allPending", null, { count: items.length })}
        </button>
      )}
    </div>
  );
}

export default PendingOrders;
