import React from "react";
import { useT } from "../../../i18n/index.jsx";
import {
  MessageSquare,
  ShoppingBag,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Users,
} from "lucide-react";

const iconMap = {
  message: {
    icon: MessageSquare,
    color: "text-ink-700",
    bg: "border-paper-line bg-white",
  },
  order: {
    icon: ShoppingBag,
    color: "text-ink-700",
    bg: "border-paper-line bg-white",
  },
  event: {
    icon: Clock,
    color: "text-ink-700",
    bg: "border-paper-line bg-white",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-amber-700",
    bg: "border-amber-200 bg-amber-50",
  },
  verification: {
    icon: ShieldCheck,
    color: "text-ink-700",
    bg: "border-paper-line bg-white",
  },
  default: {
    icon: Users,
    color: "text-ink-600",
    bg: "border-paper-line bg-white",
  },
};

export function ActionFeed({ items = [], onItemClick, emptyMessage }) {
  const t = useT();
  if (!items.length) {
    return (
      <div className="py-10 text-center text-[13px] text-ink-500">
        {emptyMessage ?? t("client.table.noActivity")}
      </div>
    );
  }

  return (
    <div>
      {items.map((item, idx) => {
        const { icon: Icon, color, bg } = iconMap[item.type] || iconMap.default;

        return (
          <div
            key={item.id || idx}
            onClick={() => onItemClick?.(item)}
            className="flex cursor-pointer items-start gap-3 border-b border-paper-line/70 py-3 last:border-0 hover:bg-paper-subtle"
          >
            <div
              className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border ${bg}`}
            >
              <Icon
                size={14}
                strokeWidth={1.5}
                className={color}
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-[12.5px] leading-snug text-ink-700">
                {item.text}
              </p>
              {item.urgent && (
                <span className="mt-1.5 inline-flex rounded-full border border-red-200 bg-red-50 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-red-700">
                  {item.urgent}
                </span>
              )}
            </div>
            <span className="flex-shrink-0 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-400">
              {item.time}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default ActionFeed;
