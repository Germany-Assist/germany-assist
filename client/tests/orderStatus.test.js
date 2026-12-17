import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVE_DISPUTE_STATUSES,
  CLOSED_ORDER_STATUSES,
  ORDER_STATUSES,
  ORDER_STATUS_KEYS,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_KEYS,
  OPEN_ORDER_STATUSES,
  PROVIDER_ORDER_VIEWS,
  clientBadgeTone,
  clientOrderGroupKey,
  clientOrderNeedsAttention,
  disputeDisplayStatus,
  isActiveDispute,
  normalizeProviderView,
  orderStatusLabel,
  orderStatusTone,
  orderTypeLabel,
  providerBadgeTone,
  providerViewForLegacyStatus,
  providerViewLabelKey,
} from "../src/utils/orderStatus.js";

const createT = (dictionary = {}) => (key, fallback) =>
  dictionary[key] ?? fallback ?? key;

const NOW = Date.parse("2026-12-17T12:00:00.000Z");
const hoursFromNow = (hours) =>
  new Date(NOW + hours * 60 * 60 * 1000).toISOString();

test("status enum, sets and keys cover the canonical order model", () => {
  assert.deepEqual(ORDER_STATUSES, [
    "pending_acceptance",
    "active",
    "pending_completion",
    "completed",
    "cancelled",
    "refunded",
  ]);
  assert.deepEqual(OPEN_ORDER_STATUSES, [
    "pending_acceptance",
    "active",
    "pending_completion",
  ]);
  assert.deepEqual(CLOSED_ORDER_STATUSES, [
    "completed",
    "cancelled",
    "refunded",
  ]);
  assert.deepEqual(ACTIVE_DISPUTE_STATUSES, ["open", "in_review"]);

  for (const status of ORDER_STATUSES) {
    assert.match(ORDER_STATUS_KEYS[status], /^order\.status\./);
    assert.ok(ORDER_STATUS_LABELS[status]);
  }
  assert.equal(ORDER_STATUS_KEYS.disputed, "order.status.disputed");
  assert.equal(
    ORDER_STATUS_KEYS.disputeResolved,
    "order.status.disputeResolved",
  );
});

test("orderStatusLabel uses shared keys with fallback and never leaks enums", () => {
  assert.equal(
    orderStatusLabel("pending_acceptance", createT()),
    "Pending acceptance",
  );
  assert.equal(
    orderStatusLabel("pending_completion", createT()),
    "Awaiting confirmation",
  );
  assert.equal(orderStatusLabel("disputed", createT()), "Disputed");
  assert.equal(
    orderStatusLabel("disputeResolved", createT()),
    "Dispute resolved",
  );

  const translated = createT({
    "order.status.active": "Läuft",
  });
  assert.equal(orderStatusLabel("active", translated), "Läuft");

  // Unknown/empty statuses never return raw underscore enum strings or keys.
  assert.equal(orderStatusLabel("some_new_status", createT()), "Some new status");
  assert.equal(orderStatusLabel("", createT()), "Unknown");
  assert.equal(orderStatusLabel(null, createT()), "Unknown");
  assert.doesNotMatch(orderStatusLabel("some_new_status", null), /_/);
});

test("status tones map to canonical names with client/provider adapters", () => {
  assert.equal(orderStatusTone("pending_acceptance"), "warn");
  assert.equal(orderStatusTone("active"), "blue");
  assert.equal(orderStatusTone("pending_completion"), "warn");
  assert.equal(orderStatusTone("completed"), "green");
  assert.equal(orderStatusTone("cancelled"), "gray");
  assert.equal(orderStatusTone("refunded"), "red");
  assert.equal(orderStatusTone("disputed"), "red");
  assert.equal(orderStatusTone("unknown"), "gray");

  assert.equal(clientBadgeTone(orderStatusTone("pending_acceptance")), "amber");
  assert.equal(clientBadgeTone(orderStatusTone("active")), "sky");
  assert.equal(clientBadgeTone(orderStatusTone("cancelled")), "slate");
  assert.equal(providerBadgeTone(orderStatusTone("pending_acceptance")), "warn");
  assert.equal(providerBadgeTone(orderStatusTone("active")), "blue");
  assert.equal(providerBadgeTone(orderStatusTone("cancelled")), "gray");
});

test("isActiveDispute accepts only open and in_review dispute statuses", () => {
  assert.equal(isActiveDispute({ dispute: { status: "open" } }), true);
  assert.equal(isActiveDispute({ dispute: { status: "in_review" } }), true);
  assert.equal(isActiveDispute({ Dispute: { status: "open" } }), true);
  assert.equal(isActiveDispute({ dispute: { status: "resolved" } }), false);
  assert.equal(isActiveDispute({ dispute: { status: "cancelled" } }), false);
  assert.equal(isActiveDispute({ dispute: null }), false);
  assert.equal(isActiveDispute({}), false);
  assert.equal(isActiveDispute(null), false);
});

test("client bucket helpers follow the attention and grouping rules", () => {
  const base = { status: "active", dueAt: hoursFromNow(72) };

  assert.equal(clientOrderNeedsAttention(base, NOW), false);
  assert.equal(clientOrderGroupKey(base, NOW), "inProgress");

  // Active dispute always needs attention, even on closed orders.
  assert.equal(
    clientOrderNeedsAttention(
      { status: "completed", dispute: { status: "in_review" } },
      NOW,
    ),
    true,
  );
  assert.equal(
    clientOrderGroupKey(
      { status: "refunded", Dispute: { status: "open" } },
      NOW,
    ),
    "attention",
  );

  // Pending completion always needs the client's confirmation.
  const pendingCompletion = {
    status: "pending_completion",
    reviewEndsAt: hoursFromNow(72),
  };
  assert.equal(clientOrderNeedsAttention(pendingCompletion, NOW), true);
  assert.equal(clientOrderGroupKey(pendingCompletion, NOW), "attention");

  // Pending acceptance: due soon/overdue via acceptanceDeadline or dueAt.
  const pendingAcceptance = {
    status: "pending_acceptance",
    dueAt: hoursFromNow(72),
  };
  assert.equal(
    clientOrderNeedsAttention(pendingAcceptance, NOW),
    false,
  );
  assert.equal(
    clientOrderGroupKey(
      {
        status: "pending_acceptance",
        acceptanceDeadline: hoursFromNow(12),
        dueAt: hoursFromNow(72),
      },
      NOW,
    ),
    "attention",
  );
  assert.equal(
    clientOrderNeedsAttention(
      {
        status: "pending_acceptance",
        acceptanceDeadline: hoursFromNow(-1),
      },
      NOW,
    ),
    true,
  );

  // Active order deadline overdue/within 24h versus later.
  assert.equal(
    clientOrderNeedsAttention(
      { status: "active", dueAt: hoursFromNow(23) },
      NOW,
    ),
    true,
  );
  assert.equal(
    clientOrderNeedsAttention(
      { status: "active", dueAt: hoursFromNow(-1) },
      NOW,
    ),
    true,
  );
  assert.equal(clientOrderGroupKey({ status: "active", dueAt: hoursFromNow(25) }, NOW), "inProgress");

  // Closed orders without an active dispute are closed.
  assert.equal(
    clientOrderNeedsAttention(
      { status: "completed", dueAt: hoursFromNow(-5) },
      NOW,
    ),
    false,
  );
  assert.equal(clientOrderGroupKey({ status: "cancelled" }, NOW), "closed");
  assert.equal(clientOrderGroupKey({ status: "refunded" }, NOW), "closed");
});

test("provider view definitions and legacy status mapping", () => {
  assert.deepEqual(PROVIDER_ORDER_VIEWS, [
    "all",
    "needs_action",
    "in_progress",
    "completed",
    "closed",
  ]);

  assert.equal(providerViewLabelKey("all"), "provider.orders.view.all");
  assert.equal(
    providerViewLabelKey("needs_action"),
    "provider.orders.view.needsAction",
  );
  assert.equal(
    providerViewLabelKey("in_progress"),
    "provider.orders.view.inProgress",
  );
  assert.equal(
    providerViewLabelKey("completed"),
    "provider.orders.view.completed",
  );
  assert.equal(providerViewLabelKey("closed"), "provider.orders.view.closed");
  assert.equal(providerViewLabelKey("bogus"), "provider.orders.view.all");
  assert.equal(normalizeProviderView("in_progress"), "in_progress");
  assert.equal(normalizeProviderView("bogus"), "all");

  assert.deepEqual(providerViewForLegacyStatus("pending_acceptance"), {
    view: "needs_action",
    status: "pending_acceptance",
    onlyDisputed: false,
  });
  assert.deepEqual(providerViewForLegacyStatus("active"), {
    view: "in_progress",
    status: "active",
    onlyDisputed: false,
  });
  assert.deepEqual(providerViewForLegacyStatus("pending_completion"), {
    view: "in_progress",
    status: "pending_completion",
    onlyDisputed: false,
  });
  assert.deepEqual(providerViewForLegacyStatus("completed"), {
    view: "completed",
    status: "completed",
    onlyDisputed: false,
  });
  assert.deepEqual(providerViewForLegacyStatus("cancelled"), {
    view: "closed",
    status: "cancelled",
    onlyDisputed: false,
  });
  assert.deepEqual(providerViewForLegacyStatus("refunded"), {
    view: "closed",
    status: "refunded",
    onlyDisputed: false,
  });
  assert.deepEqual(providerViewForLegacyStatus("disputed"), {
    view: "needs_action",
    status: null,
    onlyDisputed: true,
  });
  assert.deepEqual(providerViewForLegacyStatus("unknown"), {
    view: "all",
    status: null,
    onlyDisputed: false,
  });
  assert.deepEqual(providerViewForLegacyStatus(""), {
    view: "all",
    status: null,
    onlyDisputed: false,
  });
});

test("offering type keys and labels use the canonical nouns", () => {
  assert.deepEqual(ORDER_TYPE_KEYS, {
    oneTime: "order.type.oneTime",
    timeline: "order.type.timeline",
  });
  assert.equal(orderTypeLabel("oneTime", createT()), "One-time service");
  assert.equal(orderTypeLabel("timeline", createT()), "Timeline plan");
  assert.equal(orderTypeLabel("unknown", createT()), "");
  assert.equal(
    orderTypeLabel("oneTime", createT({ "order.type.oneTime": "Einmalig" })),
    "Einmalig",
  );
});

test("disputeDisplayStatus treats cancelled resolutions as Cancelled", () => {
  assert.equal(
    disputeDisplayStatus({ dispute: { status: "resolved", resolution: "cancelled" } }),
    "cancelled",
  );
  assert.equal(
    disputeDisplayStatus({ dispute: { status: "resolved", resolution: "buyer_won" } }),
    "resolved",
  );
  assert.equal(disputeDisplayStatus({ dispute: { status: "open" } }), "open");
  assert.equal(disputeDisplayStatus({}), "");
});
