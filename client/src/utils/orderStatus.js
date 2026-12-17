import { deadlineStatus, getOrderDeadlines } from "./orderDeadline.js";

// Ordered canonical order lifecycle statuses. Shared by client, provider and
// admin order lists, filters and guides.
export const ORDER_STATUSES = Object.freeze([
  "pending_acceptance",
  "active",
  "pending_completion",
  "completed",
  "cancelled",
  "refunded",
]);

export const OPEN_ORDER_STATUSES = Object.freeze([
  "pending_acceptance",
  "active",
  "pending_completion",
]);

export const CLOSED_ORDER_STATUSES = Object.freeze([
  "completed",
  "cancelled",
  "refunded",
]);

// Only an open or in-review dispute is "active"; resolved/cancelled disputes
// are historical. Shared by client/provider filtering and row badges.
export const ACTIVE_DISPUTE_STATUSES = Object.freeze(["open", "in_review"]);

export const ORDER_DISPUTE_LABEL_KEYS = Object.freeze({
  disputed: "order.status.disputed",
  disputeResolved: "order.status.disputeResolved",
});

export const ORDER_STATUS_KEYS = Object.freeze({
  pending_acceptance: "order.status.pendingAcceptance",
  active: "order.status.active",
  pending_completion: "order.status.pendingCompletion",
  completed: "order.status.completed",
  cancelled: "order.status.cancelled",
  refunded: "order.status.refunded",
  ...ORDER_DISPUTE_LABEL_KEYS,
});

// Canonical English copy for the shared `order.status.*` keys. Used as a
// graceful fallback if a translation key is missing so no raw enum or key
// string ever reaches the UI.
export const ORDER_STATUS_LABELS = Object.freeze({
  pending_acceptance: "Pending acceptance",
  active: "In progress",
  pending_completion: "Awaiting confirmation",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  disputed: "Disputed",
  disputeResolved: "Dispute resolved",
});

function translate(t, key, fallback) {
  if (typeof t !== "function") return fallback;
  let value;
  try {
    value = t(key, fallback);
  } catch {
    return fallback;
  }
  if (typeof value !== "string" || !value.trim()) return fallback;
  if (value === key) return fallback;
  return value;
}

function humanizeStatus(status) {
  const cleaned = String(status || "")
    .replace(/[_-]+/g, " ")
    .trim();
  if (!cleaned) return "Unknown";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function orderStatusLabel(status, t) {
  const value = String(status || "").trim();
  if (!value) return translate(t, "client.status.unknown", "Unknown");
  const key = ORDER_STATUS_KEYS[value];
  if (key) return translate(t, key, ORDER_STATUS_LABELS[value]);
  return humanizeStatus(value);
}

export function isClosedOrderStatus(status) {
  return CLOSED_ORDER_STATUSES.includes(status);
}

// Canonical tonal names. Client uses amber/sky/slate; provider ui uses
// warn/blue/gray. `orderStatusTone` is the shared source and the two adapters
// below translate to each UI kit's Badge tone keys.
export const ORDER_STATUS_TONES = Object.freeze({
  pending_acceptance: "warn",
  active: "blue",
  pending_completion: "warn",
  completed: "green",
  cancelled: "gray",
  refunded: "red",
  disputed: "red",
});

export function orderStatusTone(status) {
  return ORDER_STATUS_TONES[status] || "gray";
}

export const CLIENT_BADGE_TONES = Object.freeze({
  warn: "amber",
  blue: "sky",
  green: "green",
  gray: "slate",
  red: "red",
  amber: "amber",
  sky: "sky",
  slate: "slate",
  indigo: "indigo",
});

export function clientBadgeTone(tone) {
  return CLIENT_BADGE_TONES[tone] || "slate";
}

export const PROVIDER_BADGE_TONES = Object.freeze({
  warn: "warn",
  blue: "blue",
  green: "green",
  gray: "gray",
  red: "red",
  amber: "warn",
  sky: "sky",
  slate: "gray",
  indigo: "blue",
  purple: "purple",
});

export function providerBadgeTone(tone) {
  return PROVIDER_BADGE_TONES[tone] || "gray";
}

export function activeDisputeStatus(order) {
  const raw = order?.dispute?.status ?? order?.Dispute?.status ?? "";
  const status = String(raw).trim();
  return ACTIVE_DISPUTE_STATUSES.includes(status) ? status : "";
}

export function isActiveDispute(order) {
  return Boolean(activeDisputeStatus(order));
}

// Disputes have no dedicated "cancelled" status in the database: a cancelled
// dispute is stored as resolved with resolution "cancelled". UI badges and
// filters display and treat that pair as its own Cancelled state.
export function disputeDisplayStatus(orderOrDispute) {
  const dispute = orderOrDispute?.dispute ?? orderOrDispute?.Dispute ?? orderOrDispute;
  const status = String(dispute?.status || "").trim();
  if (!status) return "";
  if (status === "resolved" && String(dispute?.resolution || "") === "cancelled") {
    return "cancelled";
  }
  return status;
}

// Client priority bucket rules (ADR-DESIGN-ORDERS-01 D2.2 / D3).
// Needs attention when there is an active dispute, the order awaits the
// client's confirmation, or an open order has a deadline overdue/within 24h.
export function clientOrderNeedsAttention(order, now = Date.now()) {
  if (!order) return false;
  if (isActiveDispute(order)) return true;
  if (order.status === "pending_completion") return true;
  if (order.status === "pending_acceptance" || order.status === "active") {
    return getOrderDeadlines(order).some((deadline) =>
      ["overdue", "soon"].includes(deadlineStatus(deadline.date, now)),
    );
  }
  return false;
}

export function clientOrderGroupKey(order, now = Date.now()) {
  if (clientOrderNeedsAttention(order, now)) return "attention";
  if (order && OPEN_ORDER_STATUSES.includes(order.status)) return "inProgress";
  return "closed";
}

// Provider task views (D4). Server exposes `meta.views` using the same keys.
export const PROVIDER_ORDER_VIEWS = Object.freeze([
  "all",
  "needs_action",
  "in_progress",
  "completed",
  "closed",
]);

export const PROVIDER_ORDER_VIEW_KEYS = Object.freeze({
  all: "provider.orders.view.all",
  needs_action: "provider.orders.view.needsAction",
  in_progress: "provider.orders.view.inProgress",
  completed: "provider.orders.view.completed",
  closed: "provider.orders.view.closed",
});

export const PROVIDER_ORDER_VIEW_LABELS = Object.freeze({
  all: "All",
  needs_action: "Needs action",
  in_progress: "In progress",
  completed: "Completed",
  closed: "Closed",
});

export function normalizeProviderView(view) {
  const value = String(view || "").trim();
  return PROVIDER_ORDER_VIEWS.includes(value) ? value : "all";
}

export function providerViewLabelKey(view) {
  return PROVIDER_ORDER_VIEW_KEYS[normalizeProviderView(view)];
}

const PROVIDER_VIEW_BY_STATUS = Object.freeze({
  pending_acceptance: "needs_action",
  active: "in_progress",
  pending_completion: "in_progress",
  completed: "completed",
  cancelled: "closed",
  refunded: "closed",
});

// Legacy `?status=` links (Finance, Dashboard, old bookmarks) map to a view
// plus an exact status filter; `?status=disputed` maps to active disputes in
// Needs action. Unknown values fall back to the unfiltered All view.
export function providerViewForLegacyStatus(statusOrDisputed) {
  const value = String(statusOrDisputed || "").trim();
  if (!value) {
    return { view: "all", status: null, onlyDisputed: false };
  }
  if (value === "disputed") {
    return { view: "needs_action", status: null, onlyDisputed: true };
  }
  if (Object.prototype.hasOwnProperty.call(PROVIDER_VIEW_BY_STATUS, value)) {
    return {
      view: PROVIDER_VIEW_BY_STATUS[value],
      status: value,
      onlyDisputed: false,
    };
  }
  return { view: "all", status: null, onlyDisputed: false };
}

// Canonical offering-type nouns shared across actor Orders views.
export const ORDER_TYPE_KEYS = Object.freeze({
  oneTime: "order.type.oneTime",
  timeline: "order.type.timeline",
});

export const ORDER_TYPE_LABELS = Object.freeze({
  oneTime: "One-time service",
  timeline: "Timeline plan",
});

export function orderTypeLabelKey(type) {
  return ORDER_TYPE_KEYS[type] || null;
}

export function orderTypeLabel(type, t) {
  const key = ORDER_TYPE_KEYS[type];
  if (!key) return "";
  return translate(t, key, ORDER_TYPE_LABELS[type]);
}
