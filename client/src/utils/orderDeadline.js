export const ORDER_DEADLINE_SOON_MS = 24 * 60 * 60 * 1000;

const CLOSED_ORDER_STATUSES = new Set([
  "completed",
  "cancelled",
  "refunded",
]);

export function deadlineStatus(value, now = Date.now()) {
  if (!value) return "none";
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return "none";
  if (time <= now) return "overdue";
  if (time - now <= ORDER_DEADLINE_SOON_MS) return "soon";
  return "upcoming";
}

export function getOrderDeadlines(order) {
  if (!order) return [];
  const items = [];
  if (order.status === "pending_acceptance" && order.acceptanceDeadline) {
    items.push({
      kind: "acceptance",
      date: order.acceptanceDeadline,
      labelKey: "order.deadline.acceptance",
    });
  }
  // A completion deadline is only actionable while the accepted order is in
  // progress. Once delivered, the review window replaces it; pending-acceptance
  // orders show the acceptance deadline; closed orders show nothing.
  if (order.dueAt && order.status === "active") {
    items.push({
      kind: "completion",
      date: order.dueAt,
      labelKey: "order.deadline.completion",
    });
  }
  if (order.status === "pending_completion" && order.reviewEndsAt) {
    items.push({
      kind: "review",
      date: order.reviewEndsAt,
      labelKey: "order.deadline.review",
    });
  }
  return items;
}

export function primaryOrderDeadline(order) {
  return getOrderDeadlines(order)[0] || null;
}
