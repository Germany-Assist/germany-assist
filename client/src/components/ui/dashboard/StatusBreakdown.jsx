import React from "react";

const colors = {
  active: "bg-solid",
  pending: "bg-amber-500",
  completed: "bg-emerald-500",
  disputed: "bg-red-500",
  late: "bg-rose-500",
  cancelled: "bg-ink-300",
};

export function StatusBreakdown({ items = [], onItemClick }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  if (!items.length) return null;

  return (
    <div className="space-y-0.5">
      {items.map((item, idx) => {
        const percent = total > 0 ? Math.round((item.count / total) * 100) : 0;
        const color = colors[item.status] || colors.active;

        return (
          <div
            key={item.status || idx}
            onClick={() => onItemClick?.(item)}
            className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-paper-subtle"
          >
            <div
              className={`h-1.5 w-1.5 rounded-full ${color}`}
              aria-hidden="true"
            />
            <span className="flex-1 text-[12.5px] text-ink-700">
              {item.label}
            </span>
            <div
              className="h-1 w-16 overflow-hidden rounded-full bg-ink-100"
              aria-hidden="true"
            >
              <div
                className={`h-full rounded-full ${color} transition-all duration-500`}
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="min-w-[24px] text-right text-xs font-medium tabular-nums text-ink-700">
              {item.count}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default StatusBreakdown;
