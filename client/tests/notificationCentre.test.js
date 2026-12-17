import test from "node:test";
import assert from "node:assert/strict";
import { Clock, AlertTriangle } from "lucide-react";
import {
  NOTIFICATION_PAGE_SIZE,
  buildNotificationQuery,
  filtersToSearchParams,
  groupNotificationsByPeriod,
  notificationCategoryLabel,
  notificationContent,
  notificationTagLabel,
  periodRange,
  readFiltersFromSearchParams,
  resolveNotificationActions,
  resolveNotificationLink,
  roleAudience,
  sanitizeLegacyNotificationText,
  visualFor,
} from "../src/features/notifications/notificationViewModel.js";

// safeNotificationUrl validates internal paths against the current origin.
globalThis.window = {
  location: { origin: "https://germany-assist.test" },
};

const createT = (dictionary = {}) =>
  (key, fallbackOrParams, maybeParams) => {
    let fallback = fallbackOrParams;
    let params = maybeParams;
    if (
      fallbackOrParams &&
      typeof fallbackOrParams === "object" &&
      !Array.isArray(fallbackOrParams)
    ) {
      params = fallbackOrParams;
      fallback = undefined;
    }
    const text = dictionary[key] ?? fallback ?? key;
    if (!params || typeof params !== "object") return text;
    return String(text).replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) =>
      params[name] === undefined ? match : String(params[name]),
    );
  };

const DEFAULT_FILTERS = {
  status: "unread",
  category: "all",
  period: "all",
  urgent: false,
  page: 1,
};

test("resolveNotificationLink prefers safe direct links and role-aware fallbacks", () => {
  assert.equal(
    resolveNotificationLink(
      { link: "/dashboard/orders/9", metadata: { orderId: "7" } },
      "client",
    ),
    "/dashboard/orders/9",
  );
  assert.equal(
    resolveNotificationLink({ link: "https://example.com/help" }, "client"),
    "https://example.com/help",
  );
  assert.equal(
    resolveNotificationLink({ url: "/dashboard/settings" }, "admin"),
    "/dashboard/settings",
  );

  assert.equal(
    resolveNotificationLink({ metadata: { orderId: "7" } }, "client"),
    "/dashboard/orders/7",
  );
  assert.equal(
    resolveNotificationLink(
      { metadata: { orderId: "7" } },
      "service_provider_rep",
    ),
    "/dashboard/orders/7",
  );
  assert.equal(
    resolveNotificationLink({ metadata: { orderId: "7" } }, "admin"),
    "/dashboard/orders",
  );
  assert.equal(
    resolveNotificationLink({ metadata: { orderId: "7" } }, "super_admin"),
    "/dashboard/orders",
  );

  assert.equal(
    resolveNotificationLink({ metadata: { serviceId: "55" } }, "service_provider_root"),
    "/dashboard/services/55/edit",
  );
  assert.equal(
    resolveNotificationLink({ metadata: { serviceId: "55" } }, "admin"),
    "/admin/service/55",
  );
  assert.equal(
    resolveNotificationLink({ metadata: { serviceId: "55" } }, "client"),
    "/service/55",
  );
  assert.equal(
    resolveNotificationLink({ metadata: { disputeId: "d1" } }, "client"),
    "/dashboard/disputes",
  );
  assert.equal(resolveNotificationLink({}, "client"), null);
});

test("resolveNotificationLink rejects unsafe URLs and falls back to metadata", () => {
  for (const unsafe of [
    "javascript:alert(1)",
    "//evil.example/path",
    "data:text/html,<script>alert(1)</script>",
    "/\\evil.example",
  ]) {
    assert.equal(
      resolveNotificationLink({ link: unsafe }, "client"),
      null,
      unsafe,
    );
    assert.equal(
      resolveNotificationLink(
        { link: unsafe, url: unsafe, metadata: { orderId: "7" } },
        "client",
      ),
      "/dashboard/orders/7",
      unsafe,
    );
  }
});

test("roleAudience maps provider and admin roles", () => {
  assert.equal(roleAudience("admin"), "admin");
  assert.equal(roleAudience("super_admin"), "admin");
  assert.equal(roleAudience("service_provider_root"), "provider");
  assert.equal(roleAudience("service_provider_rep"), "provider");
  assert.equal(roleAudience("client"), "client");
  assert.equal(roleAudience(undefined), "client");
});

test("readFiltersFromSearchParams returns defaults for empty, invalid and missing input", () => {
  assert.deepEqual(readFiltersFromSearchParams(), DEFAULT_FILTERS);
  assert.deepEqual(readFiltersFromSearchParams(new URLSearchParams()), DEFAULT_FILTERS);
  assert.deepEqual(readFiltersFromSearchParams({}), DEFAULT_FILTERS);
  assert.deepEqual(
    readFiltersFromSearchParams(
      new URLSearchParams(
        "status=bogus&category=urgent&period=never&urgent=false&page=0",
      ),
    ),
    DEFAULT_FILTERS,
  );
  assert.deepEqual(
    readFiltersFromSearchParams({ page: "2.5", urgent: "0" }),
    DEFAULT_FILTERS,
  );
});

test("readFiltersFromSearchParams accepts valid values and round-trips with filtersToSearchParams", () => {
  const filters = {
    status: "read",
    category: "finance",
    period: "today",
    urgent: true,
    page: 3,
  };
  const params = filtersToSearchParams(filters);
  assert.equal(params.get("status"), "read");
  assert.equal(params.get("category"), "finance");
  assert.equal(params.get("period"), "today");
  assert.equal(params.get("urgent"), "true");
  assert.equal(params.get("page"), "3");
  assert.deepEqual(readFiltersFromSearchParams(params), filters);

  assert.deepEqual(
    readFiltersFromSearchParams(
      new URLSearchParams("status=all&urgent=1&page=2"),
    ),
    { status: "all", category: "all", period: "all", urgent: true, page: 2 },
  );
  assert.deepEqual(readFiltersFromSearchParams({ urgent: "true" }), {
    ...DEFAULT_FILTERS,
    urgent: true,
  });

  assert.equal(filtersToSearchParams(DEFAULT_FILTERS).toString(), "");
  assert.equal(filtersToSearchParams({}).toString(), "");
  assert.equal(
    filtersToSearchParams({
      status: "bogus",
      category: "evil",
      period: "soon",
      urgent: false,
      page: 0,
    }).toString(),
    "",
  );
});

test("buildNotificationQuery maps status, category, urgent, period and limit", () => {
  assert.equal(NOTIFICATION_PAGE_SIZE, 20);
  assert.deepEqual(buildNotificationQuery(DEFAULT_FILTERS), {
    isRead: "false",
    page: 1,
    limit: 20,
  });

  const read = buildNotificationQuery({
    status: "read",
    category: "orders",
    period: "all",
    urgent: true,
    page: 2,
  });
  assert.equal(read.isRead, "true");
  assert.equal(read.category, "orders");
  assert.equal(read.urgent, "true");
  assert.equal(read.page, 2);
  assert.equal(read.limit, 20);
  assert.equal("from" in read, false);
  assert.equal("to" in read, false);

  assert.equal(
    buildNotificationQuery({ status: "all", category: "all" }).isRead,
    "all",
  );
  assert.equal(
    "category" in buildNotificationQuery({ category: "all" }),
    false,
  );

  const today = buildNotificationQuery({ period: "today" });
  assert.ok(typeof today.from === "string");
  assert.equal("to" in today, false);

  const yesterday = buildNotificationQuery({ period: "yesterday" });
  assert.ok(typeof yesterday.from === "string");
  assert.ok(typeof yesterday.to === "string");
  assert.ok(new Date(yesterday.from) < new Date(yesterday.to));

  const earlier = buildNotificationQuery({ period: "earlier" });
  assert.equal("from" in earlier, false);
  assert.ok(typeof earlier.to === "string");

  const overridden = buildNotificationQuery(DEFAULT_FILTERS, {
    limit: 50,
    page: 4,
    isRead: "all",
  });
  assert.equal(overridden.limit, 50);
  assert.equal(overridden.page, 4);
  assert.equal(overridden.isRead, "all");
});

test("periodRange uses local day boundaries", () => {
  assert.deepEqual(periodRange("all"), {});
  const today = periodRange("today");
  assert.ok(today.from);
  const todayStart = new Date(today.from);
  assert.equal(todayStart.getHours(), 0);
  assert.equal(todayStart.getMinutes(), 0);
  assert.equal(todayStart.getSeconds(), 0);
  assert.equal(todayStart.getMilliseconds(), 0);

  const yesterday = periodRange("yesterday");
  assert.equal(yesterday.to, today.from);
  assert.ok(new Date(yesterday.from) < new Date(yesterday.to));

  const earlier = periodRange("earlier");
  assert.equal(earlier.to, yesterday.from);
  assert.equal("from" in earlier, false);
});

test("groupNotificationsByPeriod buckets by local day and preserves order", () => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const earlier = new Date(today);
  earlier.setDate(earlier.getDate() - 4);

  const input = [
    { id: "e1", createdAt: earlier.toISOString() },
    { id: "t1", createdAt: today.toISOString() },
    { id: "y1", createdAt: yesterday.toISOString() },
    {
      id: "t2",
      createdAt: new Date(today.getTime() + 60 * 60 * 1000).toISOString(),
    },
    { id: "bad", createdAt: "not-a-date" },
  ];
  const groups = groupNotificationsByPeriod(input);
  assert.deepEqual(
    groups.map((group) => group.key),
    ["today", "yesterday", "earlier"],
  );
  assert.deepEqual(
    groups[0].items.map((item) => item.id),
    ["t1", "t2"],
  );
  assert.deepEqual(
    groups[1].items.map((item) => item.id),
    ["y1"],
  );
  assert.deepEqual(
    groups[2].items.map((item) => item.id),
    ["e1", "bad"],
  );
  assert.deepEqual(groupNotificationsByPeriod([]), []);
});

test("visualFor maps overdue and urgent tones with token colours", () => {
  const overdue = visualFor({ tag: "overdue", category: "orders" });
  assert.equal(overdue.tag, "overdue");
  assert.equal(overdue.Icon, Clock);
  assert.equal(overdue.toneKey, "warn");
  assert.match(overdue.tone.color, /^rgb\(var\(--/);
  assert.match(overdue.tone.background, /^rgb\(var\(--/);
  assert.equal(overdue.tone.color.includes("#"), false);

  const alert = visualFor({ tag: "payout", category: "finance", type: "alert" });
  assert.equal(alert.toneKey, "red");
  const warning = visualFor({
    tag: "payout",
    category: "finance",
    type: "warning",
  });
  assert.equal(warning.toneKey, "warn");

  const urgent = visualFor({
    tag: "dispute",
    category: "orders",
    type: "alert",
    isUrgent: true,
  });
  assert.equal(urgent.Icon, AlertTriangle);
  assert.equal(urgent.toneKey, "red");

  const analytics = visualFor({
    tag: "analytics_alert",
    category: "system",
  });
  assert.equal(analytics.tag, "analytics_alert");
  assert.equal(analytics.toneKey, "warn");
  assert.ok(analytics.Icon);

  const categoryFallback = visualFor({
    category: "unknown",
    linkType: "finance",
  });
  assert.equal(categoryFallback.category, "finance");
  assert.equal(categoryFallback.tag, "finance");
  assert.equal(categoryFallback.toneKey, "green");
});

test("tag and category labels use translations with humanized fallbacks", () => {
  const t = createT({
    "common.notif.tag.overdue": "Overdue",
    "common.notif.category.orders": "Orders",
  });
  assert.equal(notificationTagLabel(t, { tag: "overdue" }), "Overdue");
  assert.equal(notificationTagLabel(t, { tag: "brand_new" }), "Brand New");
  assert.equal(notificationCategoryLabel(t, "orders"), "Orders");
  assert.equal(notificationCategoryLabel(t, "custom_kind"), "Custom Kind");
});

test("sanitizeLegacyNotificationText replaces banned copy and formats order IDs", () => {
  const cleaned = sanitizeLegacyNotificationText(
    "Your money will be available to checkout shortly. Funds should arrive within 3–5 business days. GA Wallet scheduled payout. Document expiry. Sent via WhatsApp. Order AB123 is ready.",
    { metadata: { orderId: "AB123" } },
  );
  assert.match(
    cleaned,
    /Your earnings are available in your provider balance after the review window\./,
  );
  assert.match(cleaned, /Payouts are reviewed and transferred manually\./);
  assert.match(cleaned, /earnings and payouts/);
  assert.match(cleaned, /manual payout/);
  assert.match(cleaned, /Verification updates/);
  assert.match(cleaned, /Order #AB123/);
  assert.doesNotMatch(cleaned, /escrow/i);
  assert.doesNotMatch(cleaned, /3[–-]5 business days/i);
  assert.doesNotMatch(cleaned, /available to checkout shortly/i);
  assert.doesNotMatch(cleaned, /WhatsApp/i);

  assert.equal(
    sanitizeLegacyNotificationText(
      "otherwise the escrow is released after the review window",
      {},
    ),
    "otherwise the payment is released after the review window",
  );
  assert.equal(
    sanitizeLegacyNotificationText("paid from escrow", {}),
    "paid from protected payments",
  );
  assert.equal(
    sanitizeLegacyNotificationText("held in escrow", {}),
    "held in payment protection",
  );
  assert.equal(
    sanitizeLegacyNotificationText("Order #AB123 is ready", {
      metadata: { orderId: "AB123" },
    }),
    "Order #AB123 is ready",
  );
  assert.equal(
    sanitizeLegacyNotificationText("Order AB1234 is ready", {
      metadata: { orderId: "AB123" },
    }),
    "Order AB1234 is ready",
  );
});

test("notificationContent resolves localized templates with formatted params", () => {
  const t = createT({
    "common.notif.verificationStatus.approved": "approved",
    "common.notif.verificationStatus.more_info": "needs more information",
    "common.notif.payoutStatus.paid": "paid",
    "common.notif.event.note": "Reviewer note: {note}",
    "common.notif.event.order.accepted.title": "Order accepted",
    "common.notif.event.order.accepted.body":
      "Your order {orderRef} for {serviceTitle} was accepted.",
    "common.notif.event.order.review.closing.title": "Review window closing",
    "common.notif.event.order.review.closing.body":
      "Your review window for order {orderRef} for {serviceTitle} ends {date}.",
    "common.notif.event.verification.updated.title": "Verification updated",
    "common.notif.event.verification.updated.body":
      "Your verification is {statusLabel}. {note}",
    "common.notif.event.payout.updated.title": "Payout updated",
    "common.notif.event.payout.updated.body":
      "Your withdrawal of {amount} is {statusLabel}.",
    "common.notif.event.service.rejected.title": "Service needs changes",
    "common.notif.event.service.rejected.body":
      "Your service {serviceTitle} needs changes. {note}",
  });

  assert.deepEqual(
    notificationContent(
      {
        templateKey: "order.accepted",
        params: { orderId: "AB12", serviceTitle: "Visa help" },
        title: "Legacy title",
        message: "Legacy message",
      },
      t,
    ),
    {
      title: "Order accepted",
      description: "Your order #AB12 for Visa help was accepted.",
    },
  );

  const expectedDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(2026, 11, 20));
  assert.deepEqual(
    notificationContent(
      {
        templateKey: "order.review.closing",
        params: { orderRef: "77", serviceTitle: "Move", date: "2026-12-20" },
      },
      t,
    ),
    {
      title: "Review window closing",
      description: `Your review window for order #77 for Move ends ${expectedDate}.`,
    },
  );

  assert.deepEqual(
    notificationContent(
      {
        templateKey: "verification.updated",
        params: { status: "approved", note: "Clear copy received" },
      },
      t,
    ),
    {
      title: "Verification updated",
      description: "Your verification is approved. Clear copy received",
    },
  );
  assert.equal(
    notificationContent(
      {
        templateKey: "verification.updated",
        params: { status: "more_info" },
      },
      t,
    ).description,
    "Your verification is needs more information.",
  );

  const expectedMoney = new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(150);
  assert.deepEqual(
    notificationContent(
      {
        templateKey: "payout.updated",
        metadata: {
          templateParams: { amount: 150, currency: "EUR", status: "paid" },
        },
      },
      t,
    ),
    {
      title: "Payout updated",
      description: `Your withdrawal of ${expectedMoney} is paid.`,
    },
  );

  assert.equal(
    notificationContent(
      {
        templateKey: "service.rejected",
        params: { serviceTitle: "CV Review", note: "Add pricing" },
      },
      t,
    ).description,
    "Your service CV Review needs changes. Reviewer note: Add pricing",
  );
  assert.equal(
    notificationContent(
      {
        templateKey: "service.rejected",
        params: { serviceTitle: "CV Review" },
      },
      t,
    ).description,
    "Your service CV Review needs changes.",
  );

  const missingRequired = notificationContent(
    {
      metadata: {
        templateKey: "order.accepted",
        templateParams: { serviceTitle: "Visa help" },
      },
      title: "Stored legacy title",
      message: "The escrow is released.",
    },
    t,
  );
  assert.deepEqual(missingRequired, {
    title: "Stored legacy title",
    description: "The payment is released.",
  });
  assert.doesNotMatch(
    `${missingRequired.title}\n${missingRequired.description}`,
    /[{}]/,
  );
});

test("notificationContent maps dispute.updated statuses through disputeStatus locale keys", () => {
  const t = createT({
    "common.notif.disputeStatus.open": "Open",
    "common.notif.disputeStatus.in_review": "In review",
    "common.notif.disputeStatus.resolved": "Resolved",
    "common.notif.event.dispute.updated.title": "Dispute updated",
    "common.notif.event.dispute.updated.body":
      "Dispute {disputeRef} for order {orderRef} is now {statusLabel}.",
  });

  assert.deepEqual(
    notificationContent(
      {
        templateKey: "dispute.updated",
        params: {
          orderRef: "ORD1",
          disputeRef: "DSP2",
          status: "in_review",
        },
      },
      t,
    ),
    {
      title: "Dispute updated",
      description: "Dispute #DSP2 for order #ORD1 is now In review.",
    },
  );

  assert.deepEqual(
    notificationContent(
      {
        metadata: {
          templateKey: "dispute.updated",
          templateParams: { orderRef: "7" },
          status: "resolved",
          disputeId: "DSP9",
        },
      },
      t,
    ),
    {
      title: "Dispute updated",
      description: "Dispute #DSP9 for order #7 is now Resolved.",
    },
  );

  const fallbackT = createT({
    "common.notif.event.dispute.updated.title": "Dispute updated",
    "common.notif.event.dispute.updated.body":
      "Order {orderRef} is {statusLabel}.",
  });
  const humanized = notificationContent(
    {
      templateKey: "dispute.updated",
      params: { orderRef: "1", status: "in_review" },
    },
    fallbackT,
  );
  assert.equal(humanized.description, "Order #1 is In review.");
});

test("notificationContent falls back to sanitized legacy copy when required template params are missing", () => {
  const t = createT({
    "common.notif.verificationStatus.approved": "Approved",
    "common.notif.payoutStatus.paid": "Paid",
    "common.notif.disputeStatus.in_review": "In review",
    "common.notif.event.verification.updated.title": "Verification updated",
    "common.notif.event.verification.updated.body":
      "Verification status: {statusLabel}. {note}",
    "common.notif.event.payout.updated.title": "Payout updated",
    "common.notif.event.payout.updated.body":
      "Your withdrawal of {amount} is {statusLabel}.",
    "common.notif.event.dispute.updated.title": "Dispute updated",
    "common.notif.event.dispute.updated.body":
      "Dispute {disputeRef} for order {orderRef} is now {statusLabel}.",
  });

  const cases = [
    {
      templateKey: "verification.updated",
      params: { note: "Upload the document again" },
      title: "Legacy verification update",
      message: "Stored verification copy.",
    },
    {
      templateKey: "payout.updated",
      params: { status: "paid" },
      title: "Legacy payout update",
      message: "Stored payout copy.",
    },
    {
      templateKey: "dispute.updated",
      params: { orderRef: "ORD1", disputeRef: "DSP1" },
      title: "Legacy dispute update",
      message: "Stored dispute copy.",
    },
  ];

  for (const item of cases) {
    const result = notificationContent(item, t);
    assert.deepEqual(
      result,
      { title: item.title, description: item.message },
      item.templateKey,
    );
  }
});

test("notificationContent falls back to legacy copy for unknown templates with unresolved placeholders", () => {
  const t = createT({
    "common.notif.event.test.leftover.title": "Hello {missing}",
    "common.notif.event.test.leftover.body":
      "Order {orderRef} {unknown} finished",
  });
  const result = notificationContent(
    {
      templateKey: "test.leftover",
      params: { orderRef: "ORD1" },
      title: "Legacy title",
      message: "Legacy message",
    },
    t,
  );
  assert.deepEqual(result, {
    title: "Legacy title",
    description: "Legacy message",
  });
  assert.doesNotMatch(`${result.title}\n${result.description}`, /[{}]/);
});

test("notificationContent resolves order acceptance and delivery reminders", () => {
  const t = createT({
    "common.notif.event.order.acceptance.reminder.title":
      "Order acceptance reminder",
    "common.notif.event.order.acceptance.reminder.body":
      "Your order {orderRef} for {serviceTitle} needs to be accepted by {date}.",
    "common.notif.event.order.delivery.reminder.title": "Order delivery reminder",
    "common.notif.event.order.delivery.reminder.body":
      "Your order {orderRef} for {serviceTitle} is due for delivery by {date}.",
  });
  const expectedDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(2026, 11, 20));

  const acceptance = notificationContent(
    {
      templateKey: "order.acceptance.reminder",
      metadata: {
        templateParams: {
          orderRef: "ORD1",
          serviceTitle: "Visa help",
          date: "2026-12-20",
        },
      },
    },
    t,
  );
  assert.deepEqual(acceptance, {
    title: "Order acceptance reminder",
    description: `Your order #ORD1 for Visa help needs to be accepted by ${expectedDate}.`,
  });

  const delivery = notificationContent(
    {
      templateKey: "order.delivery.reminder",
      metadata: {
        templateParams: {
          orderRef: "ORD2",
          serviceTitle: "Move support",
          date: "2026-12-20",
        },
      },
    },
    t,
  );
  assert.deepEqual(delivery, {
    title: "Order delivery reminder",
    description: `Your order #ORD2 for Move support is due for delivery by ${expectedDate}.`,
  });
});

const KNOWN_EVENT_TEMPLATES = [
  {
    key: "order.accepted",
    title: "Order accepted",
    body: "Your order {orderRef} for {serviceTitle} was accepted.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.paymentConfirmed",
    title: "Payment confirmed",
    body: "Your payment for order {orderRef} for {serviceTitle} was confirmed.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.completed",
    title: "Order completed",
    body: "Your order {orderRef} for {serviceTitle} is complete. Leave a review and share your experience.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.closed",
    title: "Order closed",
    body: "Order {orderRef} for {serviceTitle} was closed by the provider.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.cancelled",
    title: "Order cancelled",
    body: "Order {orderRef} for {serviceTitle} was cancelled.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.cancellationRequested",
    title: "Cancellation requested",
    body: "The client asked to cancel order {orderRef} for {serviceTitle}. Open the order to respond.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.rejected",
    title: "Order declined",
    body: "The provider declined order {orderRef} for {serviceTitle}.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.refunded",
    title: "Order refunded",
    body: "Order {orderRef} for {serviceTitle} was refunded.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.deadline.overdue",
    title: "Order overdue",
    body: "The deadline for order {orderRef} for {serviceTitle} has passed.",
    params: { orderRef: "A1", serviceTitle: "Visa help" },
  },
  {
    key: "order.review.closing",
    title: "Review window closing",
    body: "Your review window for order {orderRef} for {serviceTitle} ends {date}. Confirm delivery or open a dispute before then; if no dispute is raised, the payment is released after the review window.",
    params: {
      orderRef: "A1",
      serviceTitle: "Visa help",
      date: "2026-12-20",
    },
  },
  {
    key: "order.acceptance.reminder",
    title: "Order acceptance reminder",
    body: "Your order {orderRef} for {serviceTitle} needs to be accepted by {date}.",
    params: {
      orderRef: "A1",
      serviceTitle: "Visa help",
      date: "2026-12-20",
    },
  },
  {
    key: "order.delivery.reminder",
    title: "Order delivery reminder",
    body: "Your order {orderRef} for {serviceTitle} is due for delivery by {date}.",
    params: {
      orderRef: "A1",
      serviceTitle: "Visa help",
      date: "2026-12-20",
    },
  },
  {
    key: "dispute.raised",
    title: "Dispute opened",
    body: "A dispute was opened for order {orderRef}.",
    params: { orderRef: "A1" },
  },
  {
    key: "dispute.updated",
    title: "Dispute updated",
    body: "Dispute {disputeRef} for order {orderRef} is now {statusLabel}.",
    params: { orderRef: "A1", disputeRef: "D9", status: "in_review" },
  },
  {
    key: "verification.updated",
    title: "Verification updated",
    body: "Verification status: {statusLabel}. {note}",
    params: { status: "approved" },
  },
  {
    key: "payout.updated",
    title: "Payout updated",
    body: "Your withdrawal of {amount} is {statusLabel}.",
    params: { amount: 150, currency: "EUR", status: "paid" },
  },
  {
    key: "service.approved",
    title: "Service approved",
    body: "Your service {serviceTitle} was approved.",
    params: { serviceTitle: "Visa help" },
  },
  {
    key: "service.rejected",
    title: "Service needs changes",
    body: "Your service {serviceTitle} needs changes. {note}",
    params: { serviceTitle: "Visa help" },
  },
  {
    key: "service.created",
    title: "Service submitted for review",
    body: "Your service {serviceTitle} was submitted for review.",
    params: { serviceTitle: "Visa help" },
  },
  {
    key: "service.reviewRequested",
    title: "Service review requested",
    body: "Review was requested for service {serviceTitle}.",
    params: { serviceTitle: "Visa help" },
  },
  {
    key: "service.paused",
    title: "Service paused",
    body: "Your service {serviceTitle} was paused.",
    params: { serviceTitle: "Visa help" },
  },
  {
    key: "service.resumed",
    title: "Service resumed",
    body: "Your service {serviceTitle} is live again.",
    params: { serviceTitle: "Visa help" },
  },
  {
    key: "message.new",
    title: "New message",
    body: "You received a new message.",
    params: {},
  },
  {
    key: "badge.awarded",
    title: "Quality badge earned",
    body: "Your profile earned a quality badge.",
    params: {},
  },
  {
    key: "security.login",
    title: "New login detected",
    body: "A login to your account from a new device or location was detected. If this wasn't you, secure your account immediately.",
    params: {},
  },
];

test("notificationContent renders every known event template without unresolved placeholders", () => {
  const dictionary = {
    "common.notif.verificationStatus.approved": "Approved",
    "common.notif.payoutStatus.paid": "Paid",
    "common.notif.disputeStatus.in_review": "In review",
  };
  for (const item of KNOWN_EVENT_TEMPLATES) {
    dictionary[`common.notif.event.${item.key}.title`] = item.title;
    dictionary[`common.notif.event.${item.key}.body`] = item.body;
  }
  const t = createT(dictionary);

  for (const item of KNOWN_EVENT_TEMPLATES) {
    const result = notificationContent(
      {
        templateKey: item.key,
        params: item.params,
        title: "Legacy title",
        message: "Legacy message",
      },
      t,
    );
    assert.equal(result.title, item.title, `${item.key} title`);
    assert.ok(result.title.trim(), `${item.key} title should be non-empty`);
    assert.ok(
      result.description.trim(),
      `${item.key} body should be non-empty`,
    );
    assert.notEqual(
      result.description,
      "Legacy message",
      `${item.key} should render the template body`,
    );
    assert.doesNotMatch(
      `${result.title}\n${result.description}`,
      /[{}]/,
      `${item.key} should not contain braces`,
    );
  }
});

test("notificationContent falls back to sanitized legacy copy when templates are missing", () => {
  const t = createT({});
  assert.deepEqual(
    notificationContent(
      {
        title: "Order completed",
        message:
          "Order ABrIL is complete. The escrow is released after the review window.",
        metadata: { orderId: "ABrIL" },
      },
      t,
    ),
    {
      title: "Order completed",
      description:
        "Order #ABrIL is complete. The payment is released after the review window.",
    },
  );
  assert.deepEqual(
    notificationContent({ title: "Same", message: "Same" }, t),
    { title: "Same", description: "" },
  );
  assert.deepEqual(
    notificationContent(
      {
        message: "Funds should arrive within 3–5 business days.",
      },
      t,
    ),
    {
      title: "Payouts are reviewed and transferred manually.",
      description: "",
    },
  );
  assert.deepEqual(notificationContent({}, t), { title: "", description: "" });
  assert.deepEqual(
    notificationContent(
      { templateKey: "unknown.event", title: "Legacy", message: "Message" },
      t,
    ),
    { title: "Legacy", description: "Message" },
  );
});

test("resolveNotificationActions localizes, filters unsafe links and caps at three", () => {
  const t = createT({
    "common.notif.action.viewOrder": "View order",
    "common.notif.action.viewService": "View service",
  });
  assert.deepEqual(resolveNotificationActions(t, {}), []);
  assert.deepEqual(resolveNotificationActions(t, { actions: [] }), []);

  const actions = resolveNotificationActions(t, {
    actions: [
      { id: "viewOrder", link: "/dashboard/orders/1", tone: "primary" },
      { id: "custom_action", label: "Custom", link: "/dashboard/orders/2" },
      { id: "viewDispute", link: "javascript:alert(1)", tone: "danger" },
      {
        id: "viewService",
        link: "https://example.com/help",
        external: true,
      },
      { id: "viewFinance", link: "/dashboard/finance" },
    ],
  });
  assert.equal(actions.length, 3);
  assert.deepEqual(actions[0], {
    id: "viewOrder",
    label: "View order",
    link: "/dashboard/orders/1",
    tone: "primary",
    external: false,
  });
  assert.equal(actions[1].label, "Custom");
  assert.equal(actions[1].tone, "secondary");
  assert.equal(actions[2].id, "viewService");
  assert.equal(actions[2].label, "View service");
  assert.equal(actions[2].external, true);

  const humanized = resolveNotificationActions(t, {
    actions: [{ id: "leaveReview", link: "/dashboard/orders/1" }],
  });
  assert.equal(humanized[0].label, "Leave Review");
});
