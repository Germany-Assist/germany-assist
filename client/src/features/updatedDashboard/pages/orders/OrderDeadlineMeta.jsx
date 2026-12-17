import React from "react";
import { Clock } from "lucide-react";
import { useT } from "../../../../i18n";
import { deadlineStatus, getOrderDeadlines } from "../../../../utils/orderDeadline";
import { formatDate, C } from "../../ui";
import { acceptanceCountdown } from "./orderRowUtils";

function Countdown({ deadline, now }) {
  const t = useT();
  const text = acceptanceCountdown(deadline, t, now);
  if (!text) return null;
  const expired = deadlineStatus(deadline, now) === "overdue";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        fontSize: "12px",
        fontWeight: 600,
        color: expired ? C.red : C.warn,
        lineHeight: 1.4,
      }}
    >
      <Clock size={12} aria-hidden="true" />
      {text}
    </span>
  );
}

/**
 * Deadline line(s) for a provider order row/card. Every deadline comes from
 * the shared `getOrderDeadlines` helper so the list can never show a stale
 * provider completion deadline on a delivered or closed order.
 */
export default function OrderDeadlineMeta({ order, now = Date.now() }) {
  const t = useT();
  if (!order) return null;

  const deadlines = getOrderDeadlines(order).filter((item) => {
    if (order.status === "pending_acceptance") return item.kind === "acceptance";
    if (order.status === "active") return item.kind === "completion";
    if (order.status === "pending_completion") return item.kind === "review";
    return false;
  });
  if (deadlines.length === 0) return null;

  return (
    <div style={{ display: "grid", gap: "2px", justifyItems: "start" }}>
      {deadlines.map((item) => {
        if (item.kind === "acceptance") {
          const expired = deadlineStatus(item.date, now) === "overdue";
          return (
            <React.Fragment key={item.kind}>
              <Countdown deadline={item.date} now={now} />
              <span
                style={{
                  fontSize: "12px",
                  color: expired ? C.red : C.muted,
                  lineHeight: 1.45,
                }}
              >
                {t(
                  "order.deadline.acceptance",
                  "Accept by {date}",
                  { date: formatDate(item.date) },
                )}
              </span>
            </React.Fragment>
          );
        }
        if (item.kind === "completion") {
          const status = deadlineStatus(item.date, now);
          const suffix =
            status === "overdue"
              ? ` · ${t("order.deadline.overdue", "Overdue")}`
              : status === "soon"
                ? ` · ${t("order.deadline.soon", "Due soon")}`
                : "";
          return (
            <span
              key={item.kind}
              style={{
                fontSize: "12px",
                fontWeight: status === "overdue" ? 600 : 400,
                color:
                  status === "overdue"
                    ? C.red
                    : status === "soon"
                      ? C.warn
                      : C.muted,
                lineHeight: 1.45,
              }}
            >
              {t(
                "order.deadline.completion",
                "Complete by {date}",
                { date: formatDate(item.date) },
              )}
              {suffix}
            </span>
          );
        }
        return (
          <span
            key={item.kind}
            style={{ fontSize: "12px", color: C.muted, lineHeight: 1.45 }}
          >
            {t(
              item.labelKey || "order.deadline.review",
              "Review ends {date}",
              { date: formatDate(item.date) },
            )}
          </span>
        );
      })}
    </div>
  );
}
