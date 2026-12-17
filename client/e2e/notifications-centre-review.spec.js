import { test, expect } from "@playwright/test";
import { installApiMocks, settings as mockSettings } from "./support/mocks.js";
import {
  BANNED_COPY,
  auditProviderPage,
  expectBannedCopyAbsent,
  expectNoHorizontalOverflow,
  expectOneH1,
  expectReadableText,
  expectTargetFloor,
} from "./support/providerAudit.js";

const DESKTOP = { width: 1440, height: 900 };
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 320, height: 720 },
];

const NOTIF_BANNED_COPY =
  /escrow|treuhand|الضمان|\b3\s*[–—-]\s*5\s+business\s+days\b|available to checkout shortly|whatsapp|document expiry|\(s\)/i;

const ROLE_NAMES = [
  "client",
  "admin",
  "super_admin",
  "provider",
  "provider_rep",
];

const ROLE_COPY = {
  client: {
    subtitle:
      "Order, dispute and account updates. Open one to jump straight to the related page.",
    scope: null,
    absent: [],
  },
  admin: {
    subtitle:
      "Shared operations inbox for service approvals and disputes. Marking an item read changes it for every admin.",
    scope: "Read state is shared with every admin and super admin.",
    absent: [
      "Order, dispute and account updates. Open one to jump straight to the related page.",
    ],
  },
  super_admin: {
    subtitle:
      "Shared operations inbox for service approvals, disputes and analytics alerts. Marking an item read changes it for every admin.",
    scope: "Read state is shared with every admin and super admin.",
    absent: [
      "Order, dispute and account updates. Open one to jump straight to the related page.",
    ],
  },
  provider: {
    subtitle:
      "Order, dispute, payment and verification updates for your team.",
    scope: "Read state and notification settings apply to your whole team.",
    absent: [
      "Order, dispute and account updates. Open one to jump straight to the related page.",
    ],
  },
  provider_rep: {
    subtitle:
      "Order, dispute, payment and verification updates for your team.",
    scope: "Read state and notification settings apply to your whole team.",
    absent: [
      "Order, dispute and account updates. Open one to jump straight to the related page.",
    ],
  },
};

const daysAgoIso = (days) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

const makeItem = (overrides = {}) => ({
  id: "notif_base",
  title: "Account update",
  message: "Something changed on your account.",
  type: "info",
  category: "system",
  tag: "verification",
  isRead: false,
  createdAt: daysAgoIso(0),
  link: "",
  linkType: "system",
  ...overrides,
});

const createGate = () => {
  let release;
  const promise = new Promise((resolve) => {
    release = resolve;
  });
  return { promise, release: () => release() };
};

const clone = (value) => JSON.parse(JSON.stringify(value));

const categoryCountsFor = (items) => {
  const categories = {
    all: items.length,
    orders: 0,
    finance: 0,
    verification: 0,
    system: 0,
    account: 0,
  };
  for (const item of items) {
    const category = String(item?.category || "").trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(categories, category)) {
      categories[category] += 1;
    }
  }
  return categories;
};

const jsonRoute = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

async function installNotificationsMock(page, options = {}) {
  const state = {
    items: clone(options.items || []),
    calls: [],
  };

  const defaultFeed = async (call) => {
    const params = call.params;
    let list = state.items.slice();
    if (params.isRead === "false") {
      list = list.filter((item) => !item.isRead);
    } else if (params.isRead === "true") {
      list = list.filter((item) => item.isRead);
    }
    if (params.category) {
      list = list.filter((item) => item.category === params.category);
    }
    if (params.urgent === "true") {
      list = list.filter((item) => Boolean(item.isUrgent));
    }
    if (params.from) {
      const from = new Date(params.from).getTime();
      list = list.filter((item) => new Date(item.createdAt).getTime() >= from);
    }
    if (params.to) {
      const to = new Date(params.to).getTime();
      list = list.filter((item) => new Date(item.createdAt).getTime() < to);
    }
    const pageNumber = Math.max(1, Number(params.page) || 1);
    const limit = Number(params.limit) || 20;
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / limit) || 1);
    const start = (pageNumber - 1) * limit;
    const notifications = list.slice(start, start + limit);
    let meta = {
      total,
      pages,
      page: pageNumber,
      limit,
      unread: state.items.filter((item) => !item.isRead).length,
      categories: categoryCountsFor(state.items),
    };
    if (options.meta) {
      const override =
        typeof options.meta === "function"
          ? await options.meta(call, state, meta)
          : options.meta;
      meta = { ...meta, ...(override || {}) };
    }
    return { notifications, meta };
  };

  await page.route("**/api/notification**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, "");
    const method = request.method();
    let body = null;
    if (method !== "GET" && method !== "HEAD") {
      try {
        body = request.postDataJSON();
      } catch {
        body = null;
      }
    }
    const index = state.calls.filter(
      (entry) => entry.method === method && entry.path === path,
    ).length;
    const call = {
      method,
      path,
      params: Object.fromEntries(url.searchParams.entries()),
      index,
      body,
    };
    state.calls.push(call);

    if (options.before) await options.before(call, state, route);

    const fallback = async () => {
      if (path === "/notification" && method === "GET") {
        const result = options.feed
          ? await options.feed(call, state)
          : await defaultFeed(call);
        return { status: 200, body: result };
      }
      if (path === "/notification/markAllAsRead" && method === "PUT") {
        const changed = state.items
          .filter((item) => !item.isRead)
          .map((item) => item.id);
        state.items = state.items.map((item) => ({ ...item, isRead: true }));
        return {
          status: 200,
          body: {
            success: true,
            markedReadCount: changed.length,
            markedReadIds: changed,
          },
        };
      }
      if (path === "/notification/updateRead" && method === "PUT") {
        const payload = call.body || {};
        const ids = new Set((payload.notificationIds || []).map(String));
        const nextRead = payload.markAs === "unread" ? false : true;
        state.items = state.items.map((item) =>
          ids.has(String(item.id)) ? { ...item, isRead: nextRead } : item,
        );
        return {
          status: 200,
          body: { success: true, updated: ids.size },
        };
      }
      return { status: 200, body: { success: true } };
    };

    const result = options.respond
      ? await options.respond(call, state, fallback)
      : await fallback();
    return route.fulfill({
      status: result.status || 200,
      contentType: "application/json",
      body: JSON.stringify(result.body),
    });
  });

  return state;
}

const createSharedNotificationStore = (items) => ({
  items: clone(items),
  calls: [],
});

async function attachSharedNotificationRoutes(page, store, label) {
  await page.route("**/api/notification**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, "");
    const method = request.method();
    let body = null;
    if (method !== "GET" && method !== "HEAD") {
      try {
        body = request.postDataJSON();
      } catch {
        body = null;
      }
    }
    const call = {
      label,
      method,
      path,
      params: Object.fromEntries(url.searchParams.entries()),
      body,
    };
    store.calls.push(call);
    const fulfill = (payload) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(payload),
      });

    if (path === "/notification" && method === "GET") {
      const params = call.params;
      let list = store.items.slice();
      if (params.isRead === "false") {
        list = list.filter((item) => !item.isRead);
      } else if (params.isRead === "true") {
        list = list.filter((item) => item.isRead);
      }
      if (params.category) {
        list = list.filter((item) => item.category === params.category);
      }
      if (params.urgent === "true") {
        list = list.filter((item) => Boolean(item.isUrgent));
      }
      const pageNumber = Math.max(1, Number(params.page) || 1);
      const limit = Number(params.limit) || 20;
      const total = list.length;
      const pages = Math.max(1, Math.ceil(total / limit) || 1);
      const start = (pageNumber - 1) * limit;
      return fulfill({
        notifications: list.slice(start, start + limit),
        meta: {
          total,
          pages,
          page: pageNumber,
          limit,
          unread: store.items.filter((item) => !item.isRead).length,
          categories: categoryCountsFor(store.items),
        },
      });
    }
    if (path === "/notification/markAllAsRead" && method === "PUT") {
      const changed = store.items
        .filter((item) => !item.isRead)
        .map((item) => item.id);
      store.items = store.items.map((item) => ({ ...item, isRead: true }));
      return fulfill({
        success: true,
        markedReadCount: changed.length,
        markedReadIds: changed,
      });
    }
    if (path === "/notification/updateRead" && method === "PUT") {
      const payload = call.body || {};
      const ids = new Set((payload.notificationIds || []).map(String));
      const nextRead = payload.markAs === "unread" ? false : true;
      store.items = store.items.map((item) =>
        ids.has(String(item.id)) ? { ...item, isRead: nextRead } : item,
      );
      return fulfill({ success: true, updated: ids.size });
    }
    return fulfill({ success: true });
  });
}

const feedCalls = (state) =>
  state.calls.filter((call) => call.method === "GET" && call.path === "/notification");

const latestFeedCall = (state) => feedCalls(state).at(-1);

async function waitForFeedGet(state, action) {
  const before = feedCalls(state).length;
  await action();
  await expect
    .poll(() => feedCalls(state).length)
    .toBeGreaterThan(before);
  return latestFeedCall(state);
}

const readUrl = (page) => {
  const url = new URL(page.url());
  return {
    pathname: url.pathname,
    params: Object.fromEntries(url.searchParams.entries()),
  };
};

const expectNotificationUrl = async (page, expectedParams) => {
  await expect
    .poll(() => {
      const { pathname, params } = readUrl(page);
      expect(pathname).toBe("/dashboard/notifications");
      return params;
    })
    .toEqual(expectedParams);
};

const normalizedText = (value) =>
  String(value || "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const expectTextContains = async (locator, expected) => {
  await expect
    .poll(async () => normalizedText(await locator.innerText()))
    .toContain(normalizedText(expected));
};

async function expectStrictNamedTargets(page) {
  const offenders = await page.evaluate(() => {
    const selector =
      'button, [role="button"], [role="switch"], select, a.ga-btn, a.ga-notif-btn';
    const rows = [];
    for (const el of document.querySelectorAll(selector)) {
      if (
        el.closest("[aria-hidden='true']") ||
        el.closest("[inert]") ||
        el.hidden ||
        el.closest("[hidden]")
      ) {
        continue;
      }
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const name = (
        el.getAttribute("aria-label") ||
        el.innerText ||
        el.textContent ||
        ""
      ).trim();
      if (rect.width < 43.5 || rect.height < 43.5) {
        rows.push({
          tag: el.tagName,
          name: name.slice(0, 60),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    }
    return rows;
  });
  expect(
    offenders,
    `named notification controls below 44x44: ${JSON.stringify(offenders)}`,
  ).toEqual([]);
}

async function assertNotificationSurface(page, lang) {
  await expectOneH1(page);
  await expectNoHorizontalOverflow(page);
  await expectReadableText(page);
  await expectTargetFloor(page);
  await expectBannedCopyAbsent(page);
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toMatch(NOTIF_BANNED_COPY);
  await expectStrictNamedTargets(page);

  const unreadCard = page.locator("article.ga-notif-card.is-unread").first();
  await expect(unreadCard).toBeVisible();
  const metrics = await unreadCard.evaluate((el) => {
    const cardStyle = getComputedStyle(el);
    const time = el.querySelector(".ga-notif-time");
    const main = el.querySelector(".ga-notif-main");
    const timeStyle = time ? getComputedStyle(time) : null;
    const mainStyle = main ? getComputedStyle(main) : null;
    const cardRect = el.getBoundingClientRect();
    const timeRect = time ? time.getBoundingClientRect() : null;
    return {
      direction: cardStyle.direction,
      cardTextAlign: cardStyle.textAlign,
      mainTextAlign: mainStyle ? mainStyle.textAlign : "",
      borderInlineStartWidth: cardStyle.borderInlineStartWidth,
      borderLeftWidth: cardStyle.borderLeftWidth,
      borderRightWidth: cardStyle.borderRightWidth,
      timeStyleAttr: time ? time.getAttribute("style") || "" : "",
      timeMarginLeft: time ? time.style.marginLeft : "",
      timeMarginLeftComputed: timeStyle ? timeStyle.marginLeft : "",
      timeCenterX: timeRect ? timeRect.left + timeRect.width / 2 : null,
      cardCenterX: cardRect.left + cardRect.width / 2,
    };
  });
  expect(metrics.cardTextAlign, "card text-align").toBe("start");
  expect(metrics.mainTextAlign, "title link text-align").toBe("start");
  expect(metrics.timeStyleAttr).not.toMatch(/margin-left\s*:\s*auto/i);
  expect(metrics.timeMarginLeft).not.toBe("auto");
  expect(metrics.timeMarginLeftComputed).not.toBe("auto");
  expect(metrics.borderInlineStartWidth, "inline-start accent").toBe("3px");

  if (lang === "ar") {
    expect(metrics.direction).toBe("rtl");
    expect(metrics.borderRightWidth).toBe("3px");
    expect(metrics.borderLeftWidth).toBe("1px");
    expect(metrics.timeCenterX).toBeLessThan(metrics.cardCenterX);
  } else {
    expect(metrics.direction).toBe("ltr");
    expect(metrics.borderLeftWidth).toBe("3px");
    expect(metrics.borderRightWidth).toBe("1px");
    expect(metrics.timeCenterX).toBeGreaterThan(metrics.cardCenterX);
  }
}

const richItems = () => [
  makeItem({
    id: "notif_today_1",
    title: "Stored English title",
    message: "Stored English message",
    templateKey: "order.completed",
    params: { orderRef: "ORD-42", serviceTitle: "Visa Help" },
    category: "orders",
    tag: "order_accepted",
    createdAt: daysAgoIso(0),
    link: "/dashboard/orders/ord_1",
    linkType: "order",
    isUrgent: true,
    chips: [
      { label: "#ORD-42", mono: true },
      { label: "Visa Help" },
    ],
    actions: [
      {
        id: "leaveReview",
        label: "Leave a review",
        link: "/service/srv_1",
        tone: "primary",
      },
    ],
    details: [
      { label: "Order", value: "#ORD-42" },
      { label: "Amount", value: "€49.00" },
    ],
    metadata: { orderId: "ORD-42" },
  }),
  makeItem({
    id: "notif_today_read",
    title: "Payout approved",
    message: "Your payout was approved.",
    category: "finance",
    tag: "payout",
    isRead: true,
    createdAt: daysAgoIso(0),
    link: "https://example.com/payout",
    linkType: "finance",
    chips: [{ label: "Paid" }],
  }),
  makeItem({
    id: "notif_yesterday",
    title: "Dispute update",
    message: "A dispute is now under review.",
    category: "orders",
    tag: "dispute_updated",
    createdAt: daysAgoIso(1),
    link: "/dashboard/disputes",
    linkType: "dispute",
  }),
  makeItem({
    id: "notif_earlier",
    title: "New login detected",
    message: "A login from a new device was detected.",
    category: "system",
    tag: "security",
    isRead: true,
    createdAt: daysAgoIso(4),
    link: "/dashboard/profile",
    linkType: "profile",
  }),
];

for (const role of ROLE_NAMES) {
  test(`shared notification centre renders rich cards and role copy for ${role}`, async ({
    page,
  }) => {
    const copy = ROLE_COPY[role];
    await page.setViewportSize(DESKTOP);
    await installApiMocks(page, { role });
    const state = await installNotificationsMock(page, {
      items: richItems(),
    });

    await page.goto("/dashboard/notifications");
    const main = page.locator("main");
    await expect(
      page.getByRole("heading", { level: 1, name: "Notifications" }),
    ).toBeVisible();
    await expectOneH1(page);
    await expectNotificationUrl(page, {});
    const initialCall = latestFeedCall(state);
    expect(initialCall.params).toEqual(
      expect.objectContaining({
        isRead: "false",
        page: "1",
        limit: "20",
      }),
    );
    expect(initialCall.params.category).toBeUndefined();
    expect(initialCall.params.urgent).toBeUndefined();
    expect(initialCall.params.from).toBeUndefined();
    expect(initialCall.params.to).toBeUndefined();

    await page
      .locator(".ga-status-tabs")
      .getByRole("button", { name: "All", exact: true })
      .click();
    const cards = page.locator("article.ga-notif-card");
    await expect(cards).toHaveCount(4);
    const firstCard = cards.nth(0);
    const secondCard = cards.nth(1);

    // Localized template content wins over stored legacy strings.
    await expect(firstCard).not.toContainText("Stored English");
    const internalTitle = firstCard.getByRole("link", {
      name: "Order completed",
    });
    await expect(internalTitle).toBeVisible();
    expect(await internalTitle.getAttribute("href")).toBe(
      "/dashboard/orders/ord_1",
    );
    expect(await internalTitle.getAttribute("target")).toBeNull();

    // Typed tag/icon/urgent text, chips, action and details.
    await expect(firstCard.locator(".ga-notif-tag")).toHaveText(
      "Order accepted",
    );
    await expect(firstCard.locator(".ga-notif-card__icon svg")).toHaveCount(1);
    const iconMarkup = await firstCard
      .locator(".ga-notif-card__icon svg")
      .innerHTML();
    const secondIconMarkup = await secondCard
      .locator(".ga-notif-card__icon svg")
      .innerHTML();
    expect(iconMarkup).not.toBe(secondIconMarkup);
    await expect(firstCard.locator(".ga-notif-urgent")).toContainText("Urgent");
    await expect(firstCard.locator(".ga-notif-chip")).toHaveCount(2);
    await expect(firstCard).toContainText("#ORD-42");
    await expect(firstCard).toContainText("Visa Help");
    await expect(
      firstCard.getByRole("link", { name: "Leave a review" }),
    ).toBeVisible();

    const detailsToggle = firstCard.getByRole("button", { name: "Details" });
    await expect(detailsToggle).toHaveAttribute("aria-expanded", "false");
    const detailsId = await detailsToggle.getAttribute("aria-controls");
    expect(detailsId).toBeTruthy();
    const detailsRegion = page.locator(`[id="${detailsId}"]`);
    await expect(detailsRegion).toHaveCount(1);
    await expect(detailsRegion).toBeHidden();
    await detailsToggle.click();
    await expect(detailsToggle).toHaveAttribute("aria-expanded", "true");
    await expect(
      firstCard.getByRole("button", { name: "Hide details" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(detailsRegion).toBeVisible();
    await expect(detailsRegion).toContainText("€49.00");

    // External link is a real external anchor; internal link is not.
    const externalTitle = secondCard.getByRole("link", {
      name: "Payout approved",
    });
    await expect(externalTitle).toHaveAttribute(
      "href",
      "https://example.com/payout",
    );
    await expect(externalTitle).toHaveAttribute("target", "_blank");
    expect(await externalTitle.getAttribute("rel")).toMatch(/noopener/);
    expect(await externalTitle.getAttribute("rel")).toMatch(/noreferrer/);

    // Read/unread toggle labels reflect state.
    await expect(
      firstCard.getByRole("button", { name: "Mark as read" }),
    ).toBeVisible();
    await expect(
      secondCard.getByRole("button", { name: "Mark as unread" }),
    ).toBeVisible();

    // Date group headings are real h2 headings.
    const groupHeadings = main.locator("section > h2");
    await expect(groupHeadings).toHaveCount(3);
    expect(await groupHeadings.allInnerTexts()).toEqual([
      "Today",
      "Yesterday",
      "Earlier",
    ]);

    // Banned/legacy affordances and copy are gone.
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/on this page/i);
    expect(bodyText).not.toMatch(/whatsapp|platform\s*·\s*email/i);
    expect(bodyText).not.toMatch(/templateKey|templateParams|"isUrgent"/);
    await expect(
      page.getByRole("button", { name: /^open$/i }),
    ).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^open$/i })).toHaveCount(0);
    const chipTexts = await main.locator(".ga-notif-chip").allInnerTexts();
    expect(chipTexts.length).toBeGreaterThan(0);
    for (const chipText of chipTexts) {
      expect(chipText).not.toMatch(/whatsapp|platform|email/i);
    }

    // Role-aware subtitle and shared scope copy.
    await expect(main.getByText(copy.subtitle, { exact: true })).toBeVisible();
    if (copy.scope) {
      await expect(main.getByText(copy.scope, { exact: true })).toBeVisible();
    }
    for (const absent of copy.absent) {
      await expect(main.getByText(absent, { exact: true })).toHaveCount(0);
    }
  });
}

test("counts, URL-backed filters, urgent intersection and reload/back restore state", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "client" });
  const state = await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "f_orders_today",
        title: "Orders today item",
        category: "orders",
        tag: "new_order",
        createdAt: daysAgoIso(0),
        link: "/dashboard/orders/ord_1",
      }),
      makeItem({
        id: "f_orders_urgent",
        title: "Urgent orders item",
        category: "orders",
        tag: "deadline",
        isUrgent: true,
        createdAt: daysAgoIso(0),
        link: "/dashboard/orders/ord_1",
      }),
      makeItem({
        id: "f_finance_earlier",
        title: "Finance earlier item",
        category: "finance",
        tag: "payout",
        createdAt: daysAgoIso(4),
        link: "/dashboard/finance",
      }),
      makeItem({
        id: "f_read_orders",
        title: "Read orders item",
        category: "orders",
        tag: "order_completed",
        isRead: true,
        createdAt: daysAgoIso(0),
        link: "/dashboard/orders/ord_1",
      }),
    ],
    meta: { total: 25, pages: 2, unread: 25 },
  });

  await page.goto("/dashboard/notifications");
  const main = page.locator("main");
  const cards = main.locator("article.ga-notif-card");
  await expect(cards).toHaveCount(3);
  await expectNotificationUrl(page, {});

  // Header badge, tab count and topbar bell all follow meta.unread; total shown follows meta.total.
  await expect(main.getByText("25 unread", { exact: true })).toBeVisible();
  await expect(
    page.locator(".ga-status-tabs").getByRole("button", {
      name: "Unread (25)",
      exact: true,
    }),
  ).toBeVisible();
  await expect(main.getByText("25 shown", { exact: true })).toBeVisible();
  const bell = page.getByRole("link", { name: "Notifications, 25 unread" });
  await expect(bell).toBeVisible();
  await expect(bell).toContainText("9+");
  await expect(main.getByText(/on this page/i)).toHaveCount(0);

  const tabs = page.locator(".ga-status-tabs");
  const categorySelect = page
    .locator("label.ga-notif-filter-field")
    .filter({ hasText: "Category" })
    .locator("select");
  const periodSelect = page
    .locator("label.ga-notif-filter-field")
    .filter({ hasText: "Time period" })
    .locator("select");
  const urgentCheckbox = page.locator(".ga-notif-check input[type=checkbox]");
  await expect(page.locator(".ga-notif-check")).toContainText("Urgent only");
  await expect(urgentCheckbox).not.toBeChecked();

  // Category select has no Urgent option; urgent is a separate checkbox.
  await expect(
    page.getByText("Category (all-time totals)", { exact: true }),
  ).toBeVisible();
  const categoryOptions = await categorySelect
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => ({
        value: option.value,
        text: (option.textContent || "").trim(),
      })),
    );
  expect(categoryOptions.map((option) => option.value)).toEqual([
    "all",
    "orders",
    "finance",
    "verification",
    "system",
    "account",
  ]);
  expect(categoryOptions.map((option) => option.text)).toEqual([
    "All categories (4)",
    "Orders (3)",
    "Finance (1)",
    "Verification (0)",
    "System (0)",
    "Account (0)",
  ]);
  expect(
    categoryOptions.some(
      (option) =>
        option.value.toLowerCase() === "urgent" ||
        /urgent/i.test(option.text),
    ),
  ).toBe(false);

  // Status changes: isRead values and URL defaults omitted.
  let call = await waitForFeedGet(state, () =>
    tabs.getByRole("button", { name: "All", exact: true }).click(),
  );
  await expectNotificationUrl(page, { status: "all" });
  expect(call.params).toEqual(
    expect.objectContaining({ isRead: "all", page: "1", limit: "20" }),
  );

  call = await waitForFeedGet(state, () =>
    tabs.getByRole("button", { name: "Read", exact: true }).click(),
  );
  await expectNotificationUrl(page, { status: "read" });
  expect(call.params).toEqual(
    expect.objectContaining({ isRead: "true", page: "1", limit: "20" }),
  );

  call = await waitForFeedGet(state, () =>
    tabs.getByRole("button", { name: "Unread (25)", exact: true }).click(),
  );
  await expectNotificationUrl(page, {});
  expect(call.params).toEqual(
    expect.objectContaining({ isRead: "false", page: "1", limit: "20" }),
  );

  // Category + period params.
  call = await waitForFeedGet(state, () =>
    categorySelect.selectOption("orders"),
  );
  await expectNotificationUrl(page, { category: "orders" });
  expect(call.params).toEqual(
    expect.objectContaining({
      isRead: "false",
      category: "orders",
      page: "1",
      limit: "20",
    }),
  );

  call = await waitForFeedGet(state, () => periodSelect.selectOption("today"));
  await expectNotificationUrl(page, { category: "orders", period: "today" });
  expect(call.params.category).toBe("orders");
  expect(call.params.from).toBeTruthy();
  expect(call.params.to).toBeUndefined();

  call = await waitForFeedGet(state, () =>
    periodSelect.selectOption("yesterday"),
  );
  await expectNotificationUrl(page, { category: "orders", period: "yesterday" });
  expect(call.params.from).toBeTruthy();
  expect(call.params.to).toBeTruthy();

  call = await waitForFeedGet(state, () =>
    periodSelect.selectOption("earlier"),
  );
  await expectNotificationUrl(page, { category: "orders", period: "earlier" });
  expect(call.params.from).toBeUndefined();
  expect(call.params.to).toBeTruthy();

  await waitForFeedGet(state, () => periodSelect.selectOption("all"));
  await expectNotificationUrl(page, { category: "orders" });

  // Urgent + category is an intersection (both params sent).
  call = await waitForFeedGet(state, () => urgentCheckbox.click());
  await expectNotificationUrl(page, { category: "orders", urgent: "true" });
  await expect(urgentCheckbox).toBeChecked();
  expect(call.params.category).toBe("orders");
  expect(call.params.urgent).toBe("true");
  expect(call.params.isRead).toBe("false");
  expect(call.params.limit).toBe("20");

  await waitForFeedGet(state, () => urgentCheckbox.click());
  await expect(urgentCheckbox).not.toBeChecked();
  await waitForFeedGet(state, () => categorySelect.selectOption("all"));
  await expectNotificationUrl(page, {});

  // Changing a filter resets page to 1.
  call = await waitForFeedGet(state, () =>
    main.getByRole("button", { name: "Next", exact: true }).click(),
  );
  await expectNotificationUrl(page, { page: "2" });
  expect(call.params).toEqual(
    expect.objectContaining({ page: "2", limit: "20", isRead: "false" }),
  );
  call = await waitForFeedGet(state, () =>
    categorySelect.selectOption("orders"),
  );
  await expectNotificationUrl(page, { category: "orders" });
  expect(call.params.page).toBe("1");

  // Filters survive reload and returning with browser Back.
  await waitForFeedGet(state, () =>
    tabs.getByRole("button", { name: "All", exact: true }).click(),
  );
  await waitForFeedGet(state, () => urgentCheckbox.click());
  await expectNotificationUrl(page, {
    status: "all",
    category: "orders",
    urgent: "true",
  });
  await page.reload();
  await expect(main.locator("article.ga-notif-card").first()).toBeVisible();
  await expectNotificationUrl(page, {
    status: "all",
    category: "orders",
    urgent: "true",
  });
  await expect(
    tabs.getByRole("button", { name: "All", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(categorySelect).toHaveValue("orders");
  await expect(urgentCheckbox).toBeChecked();
  expect(latestFeedCall(state).params).toEqual(
    expect.objectContaining({
      isRead: "all",
      category: "orders",
      urgent: "true",
      page: "1",
      limit: "20",
    }),
  );

  const filteredCard = main
    .locator("article.ga-notif-card")
    .filter({ hasText: "Urgent orders item" });
  await filteredCard
    .getByRole("link", { name: "Urgent orders item" })
    .click();
  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
  await page.goBack();
  await expectNotificationUrl(page, {
    status: "all",
    category: "orders",
    urgent: "true",
  });
  await expect(main.locator("article.ga-notif-card").first()).toBeVisible();
  await expect(
    tabs.getByRole("button", { name: "All", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(categorySelect).toHaveValue("orders");
  await expect(urgentCheckbox).toBeChecked();

  // Invalid filter values fall back to defaults (and are omitted from requests).
  await page.goto(
    "/dashboard/notifications?status=bogus&category=bogus&period=bogus&urgent=maybe&page=abc",
  );
  await expect(main.locator("article.ga-notif-card").first()).toBeVisible();
  const invalidCall = latestFeedCall(state);
  expect(invalidCall.params).toEqual(
    expect.objectContaining({ isRead: "false", page: "1", limit: "20" }),
  );
  expect(invalidCall.params.category).toBeUndefined();
  expect(invalidCall.params.urgent).toBeUndefined();
  expect(invalidCall.params.from).toBeUndefined();
  expect(invalidCall.params.to).toBeUndefined();
  await expect(
    tabs.getByRole("button", { name: "Unread (25)", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(categorySelect).toHaveValue("all");
  await expect(urgentCheckbox).not.toBeChecked();
});

const EMPTY_COPY = {
  client: {
    unreadTitle: "You are all caught up",
    unreadBody: "There are no unread notifications right now.",
    allTitle: "No notifications yet",
    allBody: "Order, dispute and account updates will appear here.",
  },
  admin: {
    unreadTitle: "No admin notifications",
    unreadBody:
      "Service approvals, disputes and platform updates will appear in this shared inbox.",
    allTitle: "No admin notifications",
    allBody:
      "Service approvals, disputes and platform updates will appear in this shared inbox.",
  },
  provider: {
    unreadTitle: "You're all caught up",
    unreadBody:
      "New order, dispute, payment and verification updates will appear here.",
    allTitle: "You're all caught up",
    allBody:
      "New order, dispute, payment and verification updates will appear here.",
  },
};

for (const role of ["client", "admin", "provider"]) {
  test(`empty states are role-aware for ${role} (unread, all, filtered)`, async ({
    page,
  }) => {
    const copy = EMPTY_COPY[role];
    await page.setViewportSize(DESKTOP);
    await installApiMocks(page, { role });
    await installNotificationsMock(page, { items: [] });

    await page.goto("/dashboard/notifications");
    const main = page.locator("main");
    await expect(main.getByText(copy.unreadTitle, { exact: true })).toBeVisible();
    await expect(main.getByText(copy.unreadBody, { exact: true })).toBeVisible();
    await expect(
      main.getByRole("button", { name: "View all notifications" }),
    ).toBeVisible();
    if (role !== "client") {
      await expect(
        main.getByText("Order, dispute and account updates", { exact: false }),
      ).toHaveCount(0);
    }

    await main.getByRole("button", { name: "View all notifications" }).click();
    await expectNotificationUrl(page, { status: "all" });
    await expect(main.getByText(copy.allTitle, { exact: true })).toBeVisible();
    await expect(main.getByText(copy.allBody, { exact: true })).toBeVisible();
    await expect(
      main.getByRole("button", { name: "View all notifications" }),
    ).toHaveCount(0);

    await page.goto("/dashboard/notifications?category=orders");
    await expect(
      main.getByText("No notifications match these filters", { exact: true }),
    ).toBeVisible();
    await expect(
      main.getByText("Try a different status, category or time period.", {
        exact: true,
      }),
    ).toBeVisible();
    const filteredCard = main.locator(".ga-card").filter({
      hasText: "No notifications match these filters",
    });
    const clearAction = filteredCard.getByRole("button", {
      name: "Clear filters",
      exact: true,
    });
    await expect(clearAction).toBeVisible();
    await clearAction.click();
    await expectNotificationUrl(page, {});
    await expect(main.getByText(copy.unreadTitle, { exact: true })).toBeVisible();
  });
}

test("loading skeleton, refetch keeps rows with aria-busy and Updating status, and error shows inline Retry", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "client" });
  const gates = new Map();
  const gate0 = createGate();
  gates.set(0, gate0);
  let failFeed = false;
  const state = await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "l_1",
        title: "First loading item",
        category: "orders",
        tag: "new_order",
        link: "/dashboard/orders/ord_1",
      }),
      makeItem({
        id: "l_2",
        title: "Second loading item",
        category: "orders",
        tag: "order_completed",
        link: "/dashboard/orders/ord_1",
      }),
    ],
    before: async (call) => {
      if (call.method === "GET" && call.path === "/notification") {
        const gate = gates.get(call.index);
        if (gate) await gate.promise;
      }
    },
    respond: async (call, _state, fallback) => {
      if (
        failFeed &&
        call.method === "GET" &&
        call.path === "/notification"
      ) {
        return { status: 500, body: { message: "Feed unavailable." } };
      }
      return fallback();
    },
  });

  await page.goto("/dashboard/notifications", {
    waitUntil: "domcontentloaded",
  });
  const main = page.locator("main");
  const skeleton = page
    .locator('[role="status"][aria-busy="true"]')
    .filter({ hasText: "Loading notifications…" });
  await expect(skeleton).toBeVisible();
  await expect(page.locator(".ga-notif-card")).toHaveCount(4);
  gate0.release();
  await expect(main.locator("article.ga-notif-card")).toHaveCount(2);
  await expect(main.getByText("First loading item", { exact: true })).toBeVisible();

  // Filter change keeps current rows and announces Updating… with aria-busy.
  const gate1 = createGate();
  gates.set(1, gate1);
  const tabs = page.locator(".ga-status-tabs");
  await tabs.getByRole("button", { name: "All", exact: true }).click();
  await expect(main.locator("article.ga-notif-card")).toHaveCount(2);
  const busyGrid = main
    .locator('div[aria-busy="true"]')
    .filter({ has: page.locator("article.ga-notif-card") });
  await expect(busyGrid).toBeVisible();
  await expect(busyGrid).toHaveAttribute("aria-busy", "true");
  await expect(
    page.getByRole("status").filter({ hasText: "Updating…" }),
  ).toBeVisible();
  await expect(main.getByText("First loading item", { exact: true })).toBeVisible();
  gate1.release();
  await expect.poll(() => feedCalls(state).length).toBeGreaterThan(1);
  await expect(main.locator('div[aria-busy="true"]')).toHaveCount(0);
  await expect(page.getByText("Updating…", { exact: true })).toHaveCount(0);

  // Error keeps rows and offers an inline Retry that reloads the feed.
  failFeed = true;
  await main.getByRole("button", { name: "Refresh", exact: true }).click();
  const alert = page
    .getByRole("alert")
    .filter({ hasText: "Feed unavailable." });
  await expect(alert).toBeVisible();
  await expect(main.locator("article.ga-notif-card")).toHaveCount(2);
  const retry = main.getByRole("button", {
    name: "Try again",
    exact: true,
  });
  await expect(retry).toBeVisible();
  const beforeRetry = feedCalls(state).length;
  failFeed = false;
  await retry.click();
  await expect(alert).toHaveCount(0);
  await expect
    .poll(() => feedCalls(state).length)
    .toBeGreaterThan(beforeRetry);
  await expect(main.locator("article.ga-notif-card")).toHaveCount(2);
});

test("mark all as read shows pending state, offers complete undo across pages and prevents double submit", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "client" });
  let beforeAction = async () => {};
  const markAllGate = createGate();
  beforeAction = async (call) => {
    if (
      call.method === "PUT" &&
      call.path === "/notification/markAllAsRead" &&
      call.index === 0
    ) {
      await markAllGate.promise;
    }
  };
  const state = await installNotificationsMock(page, {
    items: [
      makeItem({ id: "notif_p1", title: "Page one item", createdAt: daysAgoIso(0) }),
      makeItem({ id: "notif_p2", title: "Page two item", createdAt: daysAgoIso(1) }),
      makeItem({ id: "notif_p3", title: "Page three item", createdAt: daysAgoIso(4) }),
    ],
    before: (call, mockState) => beforeAction(call, mockState),
  });

  await page.goto("/dashboard/notifications");
  const main = page.locator("main");
  await expect(main.locator("article.ga-notif-card")).toHaveCount(3);
  await expect(main.getByText("3 unread", { exact: true })).toBeVisible();

  const markAll = main.getByRole("button", {
    name: "Mark all as read",
    exact: true,
  });
  await markAll.click();
  const pendingMarkAll = main.getByRole("button", {
    name: "Marking all as read…",
    exact: true,
  });
  await expect(pendingMarkAll).toBeVisible();
  await expect(pendingMarkAll).toBeDisabled();
  await expect(pendingMarkAll).toHaveAttribute("aria-busy", "true");
  await pendingMarkAll.evaluate((el) => el.click());
  markAllGate.release();

  const undoButton = page.getByRole("button", {
    name: "Undo mark all as read",
  });
  await expect(undoButton).toBeVisible();
  const undoMessage = page
    .getByRole("status")
    .filter({ hasText: "All notifications marked as read." });
  await expect(undoMessage).toBeVisible();
  await expect(undoMessage.getByRole("button")).toHaveCount(0);
  await expect(main.getByText("0 unread", { exact: true })).toBeVisible();
  await expect(
    state.calls.filter(
      (call) => call.method === "PUT" && call.path === "/notification/markAllAsRead",
    ),
  ).toHaveLength(1);

  // Undo sends every server-returned id as unread and blocks double submits.
  const undoGate = createGate();
  beforeAction = async (call) => {
    if (
      call.method === "PUT" &&
      call.path === "/notification/updateRead" &&
      call.index === 0
    ) {
      await undoGate.promise;
    }
  };
  await undoButton.click();
  await expect(undoButton).toBeDisabled();
  await expect(undoButton).toHaveAttribute("aria-busy", "true");
  await undoButton.evaluate((el) => {
    el.click();
    el.click();
  });
  undoGate.release();

  await expect(undoButton).toHaveCount(0);
  await expect(
    page.getByText("All notifications marked as read.", { exact: true }),
  ).toHaveCount(0);
  const updateCalls = state.calls.filter(
    (call) => call.method === "PUT" && call.path === "/notification/updateRead",
  );
  expect(updateCalls).toHaveLength(1);
  expect(updateCalls[0].body).toEqual({
    notificationIds: ["notif_p1", "notif_p2", "notif_p3"],
    markAs: "unread",
  });
  const restored = page
    .getByRole("status")
    .filter({ hasText: "Unread notifications restored." });
  await expect(restored).toBeAttached();
  await expect(main.locator("article.ga-notif-card")).toHaveCount(3);
  await expect(main.getByText("3 unread", { exact: true })).toBeVisible();
  await expect(main.getByRole("button", { name: "Mark all as read" })).toBeEnabled();
});

test("mark all undo works from the Read tab with an active category filter", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "provider" });
  const state = await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "u1",
        title: "Unread one",
        category: "orders",
        tag: "new_order",
        link: "/dashboard/orders/ord_1",
      }),
      makeItem({
        id: "u2",
        title: "Unread two",
        category: "orders",
        tag: "new_order",
        link: "/dashboard/orders/ord_1",
        createdAt: daysAgoIso(1),
      }),
      makeItem({
        id: "r1",
        title: "Read one",
        category: "orders",
        tag: "order_completed",
        isRead: true,
        link: "/dashboard/orders/ord_1",
        createdAt: daysAgoIso(4),
      }),
    ],
  });

  await page.goto(
    "/dashboard/notifications?status=read&category=orders",
  );
  const main = page.locator("main");
  await expectNotificationUrl(page, { status: "read", category: "orders" });
  await expect(main.getByText("Read one", { exact: true })).toBeVisible();
  await expect(main.locator("article.ga-notif-card")).toHaveCount(1);
  await expect(main.getByText("2 unread", { exact: true })).toBeVisible();
  expect(latestFeedCall(state).params).toEqual(
    expect.objectContaining({
      isRead: "true",
      category: "orders",
      limit: "20",
      page: "1",
    }),
  );

  await main.getByRole("button", { name: "Mark all as read" }).click();
  await expect(
    page.getByRole("button", { name: "Undo mark all as read" }),
  ).toBeVisible();
  await expect(main.getByText("Read one", { exact: true })).toBeVisible();
  await expect(main.getByText("0 unread", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Undo mark all as read" }).click();
  await expect(
    page.getByRole("button", { name: "Undo mark all as read" }),
  ).toHaveCount(0);
  const updateCall = state.calls.find(
    (call) => call.method === "PUT" && call.path === "/notification/updateRead",
  );
  expect(updateCall.body).toEqual({
    notificationIds: ["u1", "u2"],
    markAs: "unread",
  });
  await expect(main.getByText("2 unread", { exact: true })).toBeVisible();
  await expect(main.locator("article.ga-notif-card")).toHaveCount(1);
  await expect(main.getByText("Read one", { exact: true })).toBeVisible();
  await expectNotificationUrl(page, { status: "read", category: "orders" });
});

for (const role of ["client", "admin"]) {
  test(`read/unread toggle works and failure stays announced for ${role}`, async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await installApiMocks(page, { role });
    let failUpdateRead = false;
    const state = await installNotificationsMock(page, {
      items: [
        makeItem({
          id: "n1",
          title: "Unread item",
          message: "Needs attention.",
          category: "orders",
          tag: "new_order",
          isRead: false,
          link: "/dashboard/orders/ord_1",
        }),
        makeItem({
          id: "n2",
          title: "Read item",
          message: "Already handled.",
          category: "finance",
          tag: "payout",
          isRead: true,
          link: "/dashboard/finance",
        }),
      ],
      respond: async (call, _state, fallback) => {
        if (
          failUpdateRead &&
          call.method === "PUT" &&
          call.path === "/notification/updateRead"
        ) {
          return { status: 500, body: { message: "Toggle failed." } };
        }
        return fallback();
      },
    });

    await page.goto("/dashboard/notifications");
    const main = page.locator("main");
    const cards = main.locator("article.ga-notif-card");
    await expect(cards).toHaveCount(1);
    const unreadCard = cards.filter({ hasText: "Unread item" });
    await expect(unreadCard).toBeVisible();
    await expect(main.getByText("Read item", { exact: true })).toHaveCount(0);

    // Mark read removes the row from the Unread view and announces status.
    await unreadCard.getByRole("button", { name: "Mark as read" }).click();
    await expect
      .poll(
        () =>
          state.calls.some(
            (call) =>
              call.method === "PUT" &&
              call.path === "/notification/updateRead" &&
              call.index === 0,
          ),
      )
      .toBe(true);
    let toggleCall = state.calls.find(
      (call) =>
        call.method === "PUT" &&
        call.path === "/notification/updateRead" &&
        call.index === 0,
    );
    expect(toggleCall.body).toEqual({
      notificationIds: ["n1"],
      markAs: "read",
    });
    await expect(cards).toHaveCount(0);
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Notification marked as read." }),
    ).toBeAttached();

    // Switch to All and mark the same row unread again.
    await page
      .locator(".ga-status-tabs")
      .getByRole("button", { name: "All", exact: true })
      .click();
    await expect(cards).toHaveCount(2);
    const row = cards.filter({ hasText: "Unread item" });
    await expect(row).not.toHaveClass(/is-unread/);
    await row.getByRole("button", { name: "Mark as unread" }).click();
    await expect
      .poll(
        () =>
          state.calls.filter(
            (call) =>
              call.method === "PUT" &&
              call.path === "/notification/updateRead",
          ).length,
      )
      .toBeGreaterThanOrEqual(2);
    toggleCall = state.calls.filter(
      (call) =>
        call.method === "PUT" && call.path === "/notification/updateRead",
    )[1];
    expect(toggleCall.body).toEqual({
      notificationIds: ["n1"],
      markAs: "unread",
    });
    await expect(row).toHaveClass(/is-unread/);
    await expect(
      row.getByRole("button", { name: "Mark as read" }),
    ).toBeVisible();
    await expect(main.getByText("1 unread", { exact: true })).toBeVisible();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Notification marked as unread." }),
    ).toBeAttached();

    // A failed toggle keeps the row state and shows role=alert.
    failUpdateRead = true;
    const readAgain = row.getByRole("button", { name: "Mark as read" });
    await readAgain.click();
    const alert = page.getByRole("alert").filter({ hasText: "Toggle failed." });
    await expect(alert).toBeVisible();
    await expect(row).toHaveClass(/is-unread/);
    await expect(
      row.getByRole("button", { name: "Mark as read" }),
    ).toBeEnabled();
    await expect(cards).toHaveCount(2);
    failUpdateRead = false;
  });
}

test("clicking an unread title link marks it read without blocking navigation", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "client" });
  const state = await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "n_link",
        title: "Order needs attention",
        message: "Open the order for details.",
        category: "orders",
        tag: "new_order",
        link: "/dashboard/orders/ord_1",
      }),
    ],
  });

  await page.goto("/dashboard/notifications");
  const link = page.getByRole("link", { name: "Order needs attention" });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
  await expect
    .poll(() =>
      state.calls.some(
        (call) =>
          call.method === "PUT" &&
          call.path === "/notification/updateRead" &&
          call.body?.markAs === "read" &&
          Array.isArray(call.body?.notificationIds) &&
          call.body.notificationIds.includes("n_link"),
      ),
    )
    .toBe(true);
});

const LOCALE_EXPECT = {
  en: {
    orderTitle: "Order completed",
    orderBody: "Order #ORD-42 for Visa Help is complete.",
    payoutTitle: "Payout updated",
    payoutBody: "Your withdrawal of",
    payoutStatus: "is paid.",
    reviewTitle: "Review window closing",
    reviewBody:
      "Your review window for order #ORD-42 for Visa Help ends",
    dateLocale: "en-GB",
  },
  de: {
    orderTitle: "Bestellung erledigt",
    orderBody: "Die Bestellung #ORD-42 für Visa Help ist abgeschlossen.",
    payoutTitle: "Auszahlung aktualisiert",
    payoutBody: "Deine Auszahlung von",
    payoutStatus: "ist bezahlt.",
    reviewTitle: "Bewertungsfenster endet bald",
    reviewBody:
      "Dein Bewertungsfenster für die Bestellung #ORD-42 für Visa Help endet am",
    dateLocale: "de-DE",
  },
  ar: {
    orderTitle: "تم إكمال الطلب",
    orderBody: "اكتمل الطلب #ORD-42 الخاص بـ Visa Help.",
    payoutTitle: "تم تحديث السحب",
    payoutBody: "طلب سحبك بمبلغ",
    payoutStatus: "أصبح مدفوع.",
    reviewTitle: "فترة المراجعة توشك على الانتهاء",
    reviewBody:
      "تنتهي فترة مراجعتك للطلب #ORD-42 الخاص بـ Visa Help في",
    dateLocale: "ar-DE",
  },
};

for (const lang of ["en", "de", "ar"]) {
  test(`localized templates and legacy warning fallback render in ${lang}`, async ({
    page,
  }) => {
    const expectCopy = LOCALE_EXPECT[lang];
    await page.setViewportSize(DESKTOP);
    await installApiMocks(page, { role: "client" });
    await page.addInitScript((language) => {
      try {
        window.localStorage.setItem("ga_language", language);
      } catch {
        // Storage may be unavailable.
      }
    }, lang);
    await installNotificationsMock(page, {
      items: [
        makeItem({
          id: "tpl_order",
          title: "Stored English order title",
          message: "Stored English order message",
          templateKey: "order.completed",
          params: { orderRef: "ORD-42", serviceTitle: "Visa Help" },
          category: "orders",
          tag: "order_accepted",
          createdAt: daysAgoIso(0),
          link: "/dashboard/orders/ORD-42",
        }),
        makeItem({
          id: "tpl_payout",
          title: "Stored English payout title",
          message: "Stored English payout message",
          templateKey: "payout.updated",
          params: { amount: 1120, currency: "eur", status: "paid" },
          category: "finance",
          tag: "payout",
          createdAt: daysAgoIso(0),
          link: "/dashboard/finance",
        }),
        makeItem({
          id: "tpl_review",
          title: "Stored English review title",
          message: "Stored English review message",
          templateKey: "order.review.closing",
          params: {
            orderRef: "ORD-42",
            serviceTitle: "Visa Help",
            date: "2026-12-20",
          },
          category: "orders",
          tag: "deadline",
          createdAt: daysAgoIso(1),
          link: "/dashboard/orders/ORD-42",
        }),
        makeItem({
          id: "legacy_row",
          title: "Order ORD-77 update",
          message:
            "Order ORD-77: Funds should arrive within 3–5 business days. Escrow was released. Your money will be available to checkout shortly.",
          metadata: { orderId: "ORD-77" },
          category: "orders",
          tag: "payout",
          createdAt: daysAgoIso(4),
          link: "/dashboard/orders/ORD-77",
        }),
      ],
    });

    await page.goto("/dashboard/notifications");
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      lang === "ar" ? "rtl" : "ltr",
    );
    const main = page.locator("main");
    const cards = main.locator("article.ga-notif-card");
    await expect(cards).toHaveCount(4);

    const orderLink = main.getByRole("link", { name: expectCopy.orderTitle });
    await expect(orderLink).toBeVisible();
    const orderCard = orderLink.locator("xpath=ancestor::article");
    const orderText = normalizedText(await orderCard.innerText());
    expect(orderText).toContain(expectCopy.orderBody);
    expect(orderText).toContain("#ORD-42");
    expect(orderText).toContain("Visa Help");
    expect(orderText).not.toContain("Stored English");
    expect(orderText).not.toMatch(/[{}]/);

    const payoutLink = main.getByRole("link", { name: expectCopy.payoutTitle });
    await expect(payoutLink).toBeVisible();
    const payoutCard = payoutLink.locator("xpath=ancestor::article");
    const payoutText = normalizedText(await payoutCard.innerText());
    expect(payoutText).toContain(expectCopy.payoutBody);
    expect(payoutText).toContain(expectCopy.payoutStatus);
    expect(payoutText).toContain(
      normalizedText(
        new Intl.NumberFormat("de-DE", {
          style: "currency",
          currency: "EUR",
        }).format(1120),
      ),
    );
    expect(payoutText).not.toContain("Stored English");
    expect(payoutText).not.toMatch(/[{}]/);

    const reviewLink = main.getByRole("link", { name: expectCopy.reviewTitle });
    await expect(reviewLink).toBeVisible();
    const reviewCard = reviewLink.locator("xpath=ancestor::article");
    const reviewText = normalizedText(await reviewCard.innerText());
    const expectedDate = new Intl.DateTimeFormat(expectCopy.dateLocale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(2026, 11, 20));
    expect(reviewText).toContain(expectCopy.reviewBody);
    expect(reviewText).toContain(normalizedText(expectedDate));
    expect(reviewText).not.toContain("Stored English");
    expect(reviewText).not.toMatch(/[{}]/);

    // Legacy row is sanitized: no banned terms, format order id as #ORD-77.
    const legacyLink = main.getByRole("link", {
      name: "Order #ORD-77 update",
    });
    await expect(legacyLink).toBeVisible();
    const legacyCard = legacyLink.locator("xpath=ancestor::article");
    const legacyText = normalizedText(await legacyCard.innerText());
    expect(legacyText).toMatch(/#ORD-77/g);
    expect((legacyText.match(/#ORD-77/g) || []).length).toBeGreaterThanOrEqual(2);
    expect(legacyText).toContain("Payouts are reviewed and transferred manually.");
    expect(legacyText).not.toMatch(BANNED_COPY);
    expect(legacyText).not.toMatch(NOTIF_BANNED_COPY);
    expect(legacyText).not.toMatch(/available to checkout shortly/i);
    expect(legacyText).not.toMatch(/3\s*[–—-]\s*5\s+business\s+days/i);
  });
}

test("provider notification page links to settings, does not fetch settings on feed load, and settings switches are 44px and keyboard togglable", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "provider" });
  let currentSettings = clone(mockSettings);
  const settingsGets = [];
  const settingsPuts = [];
  await page.route("**/api/settings/provider", async (route) => {
    const request = route.request();
    if (request.method() === "GET") {
      settingsGets.push(request.url());
      return jsonRoute(route, currentSettings);
    }
    if (request.method() === "PUT") {
      const payload = request.postDataJSON() || {};
      settingsPuts.push(payload);
      currentSettings = {
        ...currentSettings,
        ...payload,
        notificationPreferences: {
          ...currentSettings.notificationPreferences,
          ...(payload.notificationPreferences || {}),
        },
      };
      return jsonRoute(route, currentSettings);
    }
    return route.fallback();
  });
  await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "prov_1",
        title: "Provider order item",
        category: "orders",
        tag: "new_order",
        link: "/dashboard/orders/ord_1",
      }),
    ],
  });

  const firstSettingsResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/settings/provider") &&
      response.request().method() === "GET",
  );
  await page.goto("/dashboard");
  await firstSettingsResponse;
  await page.waitForTimeout(100);
  settingsGets.length = 0;

  // SPA navigation keeps the shell mounted; feed load must not request settings.
  await page
    .locator("#ga-portal-sidebar")
    .getByRole("link", { name: /notifications/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/dashboard\/notifications$/);
  const main = page.locator("main");
  await expect(main.locator("article.ga-notif-card")).toHaveCount(1);
  await page.waitForTimeout(150);
  expect(settingsGets).toHaveLength(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /preferences/i }),
  ).toHaveCount(0);
  await expect(page.getByText("Notification preferences", { exact: true })).toHaveCount(0);

  const allTabs = page.locator(".ga-status-tabs");
  await allTabs.getByRole("button", { name: "All", exact: true }).click();
  await expect(main.getByText("Provider order item", { exact: true })).toBeVisible();
  await page.waitForTimeout(150);
  expect(settingsGets).toHaveLength(0);

  const settingsLink = page.getByRole("link", {
    name: "Notification settings",
    exact: true,
  });
  await expect(settingsLink).toBeVisible();
  await settingsLink.click();
  await expect(page).toHaveURL(
    /\/dashboard\/settings\?section=notifications$/,
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const switches = page.getByRole("switch");
  await expect(switches).toHaveCount(6);
  const switchesBox = await switches.evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return {
        label: node.getAttribute("aria-label") || "",
        width: rect.width,
        height: rect.height,
      };
    }),
  );
  for (const box of switchesBox) {
    expect(box.label).toBeTruthy();
    expect(box.width, `${box.label} width`).toBeGreaterThanOrEqual(43.5);
    expect(box.height, `${box.label} height`).toBeGreaterThanOrEqual(43.5);
  }
  const settingsBody = await main.innerText();
  expect(settingsBody).toContain(
    "These settings apply to everyone on your provider account.",
  );
  expect(settingsBody).toContain(
    "Turning a type off stops new notifications and emails of that type. Existing alerts stay in your feed.",
  );
  expect(settingsBody).toContain(
    "Changes are saved automatically for your whole provider account.",
  );
  expect(settingsBody).toContain("When a dispute is opened or updated.");
  expect(settingsBody).toContain(
    "When a withdrawal is approved, paid or rejected.",
  );
  expect(settingsBody).toContain(
    "When a verification is approved, declined or needs more information.",
  );
  expect(settingsBody).toContain("Verification updates");
  expect(settingsBody).toContain("When your profile earns a quality badge.");
  expect(settingsBody).not.toMatch(/scheduled/i);
  expect(settingsBody).not.toMatch(/document expiry/i);
  expect(settingsBody).not.toMatch(/whatsapp/i);
  expect(settingsBody).not.toMatch(NOTIF_BANNED_COPY);

  // Keyboard Space toggles a switch and persists the full preference object.
  const disputeSwitch = page.getByRole("switch", {
    name: "Toggle Dispute alerts",
  });
  await disputeSwitch.focus();
  await expect(disputeSwitch).toBeFocused();
  await expect(disputeSwitch).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Space");
  await expect(disputeSwitch).toHaveAttribute("aria-checked", "false");
  await expect.poll(() => settingsPuts.length).toBe(1);
  const payload = settingsPuts[0];
  expect(payload.notificationPreferences).toEqual(
    expect.objectContaining({ disputeAlerts: false }),
  );
  expect(Object.keys(payload.notificationPreferences).sort()).toEqual(
    [
      "clientMessages",
      "disputeAlerts",
      "orderUpdates",
      "payoutNotifications",
      "performanceReports",
      "verificationReminders",
    ].sort(),
  );
});

test("provider rep can open Notification settings from the notification page", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "provider_rep" });
  await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "rep_1",
        title: "Team order update",
        category: "orders",
        tag: "order_accepted",
        link: "/dashboard/orders/ord_1",
      }),
    ],
  });
  await page.goto("/dashboard/notifications");
  await expect(page.locator("article.ga-notif-card")).toHaveCount(1);
  await expect(
    page.locator("main").getByText(
      "Read state and notification settings apply to your whole team.",
      { exact: true },
    ),
  ).toBeVisible();
  const settingsLink = page.getByRole("link", {
    name: "Notification settings",
    exact: true,
  });
  await expect(settingsLink).toBeVisible();
  await settingsLink.click();
  await expect(page).toHaveURL(
    /\/dashboard\/settings\?section=notifications$/,
  );
  await expect(page.getByRole("switch")).toHaveCount(6);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

const matrixItems = () => [
  makeItem({
    id: "matrix_unread",
    title: "Stored matrix title",
    message: "Stored matrix message",
    templateKey: "order.completed",
    params: { orderRef: "ORD-42", serviceTitle: "Visa Help" },
    category: "orders",
    tag: "order_accepted",
    isUrgent: true,
    createdAt: daysAgoIso(0),
    link: "/dashboard/orders/ord_1",
    chips: [
      { label: "#ORD-42", mono: true },
      { label: "Visa Help" },
    ],
    actions: [
      {
        id: "leaveReview",
        label: "Leave a review",
        link: "/service/srv_1",
        tone: "primary",
      },
    ],
    details: [
      { label: "Order", value: "#ORD-42" },
      { label: "Provider", value: "Pia Provider" },
    ],
  }),
  makeItem({
    id: "matrix_read",
    title: "Stored payout title",
    message: "Stored payout message",
    templateKey: "payout.updated",
    params: { amount: 1120, currency: "eur", status: "paid" },
    category: "finance",
    tag: "payout",
    isRead: true,
    createdAt: daysAgoIso(1),
    link: "/dashboard/finance",
  }),
];

const matrixHeadings = {
  en: /notifications/i,
  de: /benachrichtigungen/i,
  ar: /الإشعارات/,
};

for (const lang of ["en", "de", "ar"]) {
  test(`responsive, RTL, theme and accessibility matrix for notifications (${lang})`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize(DESKTOP);
    await installApiMocks(page, {
      role: "provider",
      settings: { language: lang },
    });
    await page.addInitScript((language) => {
      try {
        window.localStorage.setItem("ga_language", language);
      } catch {
        // Storage may be unavailable.
      }
    }, lang);
    await installNotificationsMock(page, { items: matrixItems() });

    await auditProviderPage(page, "/dashboard/notifications", {
      heading: matrixHeadings[lang],
      enforceWidth: true,
    });
    if (lang === "en") {
      await page
        .locator(".ga-status-tabs")
        .getByRole("button", { name: "All", exact: true })
        .click();
    } else {
      await page
        .locator(".ga-status-tabs")
        .getByRole("button", {
          name: lang === "de" ? "Alle" : "الكل",
          exact: true,
        })
        .click();
    }
    await expect(page.locator("article.ga-notif-card")).toHaveCount(2);

    const checkViewport = async (viewport) => {
      await page.setViewportSize(viewport);
      if (viewport.width < 640) {
        await expect(
          page.locator(".ga-status-tabs-select select"),
        ).toBeVisible();
      } else {
        await expect(page.locator(".ga-status-tabs .ga-tab").first()).toBeVisible();
      }
      await assertNotificationSurface(page, lang);
    };

    for (const viewport of VIEWPORTS) {
      await checkViewport(viewport);
    }

    // Dark theme persists across reload and is audited at every viewport.
    await page.setViewportSize(DESKTOP);
    await page.evaluate(() => localStorage.setItem("ga_theme", "dark"));
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    expect(
      await page.evaluate(() => localStorage.getItem("ga_theme")),
    ).toBe("dark");
    await expect(page.locator("article.ga-notif-card")).toHaveCount(2);
    const darkBackground = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    expect(darkBackground).not.toBe("rgb(220, 230, 215)");
    for (const viewport of VIEWPORTS) {
      await checkViewport(viewport);
    }
  });
}

test("notification payload metadata and raw JSON are never rendered in the feed", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "client" });
  await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "raw_1",
        title: "Stored title",
        message: "Stored message",
        templateKey: "order.completed",
        params: { orderRef: "ORD-42", serviceTitle: "Visa Help" },
        metadata: {
          orderId: "ORD-42",
          debugSecret: "never-render-me",
          nested: { secret: "nested-secret" },
        },
        link: "/dashboard/orders/ORD-42",
      }),
      makeItem({
        id: "raw_2",
        title: "Fallback title",
        message: "Fallback body from legacy row.",
        templateKey: "unknown.event",
        metadata: { debugSecret: "never-render-me" },
        createdAt: daysAgoIso(1),
        link: "/dashboard/finance",
      }),
    ],
  });

  await page.goto("/dashboard/notifications");
  const main = page.locator("main");
  await expect(main.locator("article.ga-notif-card")).toHaveCount(2);
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toContain("never-render-me");
  expect(bodyText).not.toContain("nested-secret");
  expect(bodyText).not.toMatch(/templateKey|templateParams/);
  expect(bodyText).not.toMatch(/"\s*:\s*[{[\]"]/);
  expect(bodyText).not.toMatch(/[{}]/);
  await expect(
    main.getByRole("link", { name: "Order completed" }),
  ).toBeVisible();
  expect(normalizedText(await main.innerText())).toContain("Fallback title");
  expect(normalizedText(await main.innerText())).toContain(
    "Fallback body from legacy row.",
  );
});

test("cross-tab mark all read syncs another tab's bell and feed through BroadcastChannel", async ({
  page,
  context,
}) => {
  test.slow();
  await page.setViewportSize(DESKTOP);
  const store = createSharedNotificationStore([
    makeItem({
      id: "shared_1",
      title: "Team order update",
      message: "An order update is waiting.",
      category: "orders",
      tag: "new_order",
      link: "/dashboard/orders/ord_1",
    }),
  ]);
  await installApiMocks(page, { role: "provider" });
  await attachSharedNotificationRoutes(page, store, "page1");

  let dashboardTab;
  let notificationsTab;
  try {
    dashboardTab = await context.newPage();
    await dashboardTab.setViewportSize(DESKTOP);
    await installApiMocks(dashboardTab, { role: "provider" });
    await attachSharedNotificationRoutes(dashboardTab, store, "dashboardTab");
    await dashboardTab.goto("/dashboard");
    const bell = dashboardTab
      .getByRole("button", { name: /open notifications/i })
      .first();
    await expect(bell).toBeVisible();
    await expect(bell).toContainText("1");
    await expect(bell).not.toHaveText("");

    notificationsTab = await context.newPage();
    await notificationsTab.setViewportSize(DESKTOP);
    await installApiMocks(notificationsTab, { role: "provider" });
    await attachSharedNotificationRoutes(
      notificationsTab,
      store,
      "notificationsTab",
    );
    await notificationsTab.goto("/dashboard/notifications");
    await expect(
      notificationsTab.locator("article.ga-notif-card"),
    ).toHaveCount(1);
    await expect(
      notificationsTab.locator("main").getByText("1 unread", { exact: true }),
    ).toBeVisible();

    await page.goto("/dashboard/notifications");
    const main = page.locator("main");
    await expect(main.locator("article.ga-notif-card")).toHaveCount(1);
    await expect(main.getByText("1 unread", { exact: true })).toBeVisible();

    const countNotificationsTabGets = () =>
      store.calls.filter(
        (call) =>
          call.label === "notificationsTab" &&
          call.method === "GET" &&
          call.path === "/notification",
      ).length;
    const getsBefore = countNotificationsTabGets();

    await main
      .getByRole("button", { name: "Mark all as read", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Undo mark all as read" }),
    ).toBeVisible();
    await expect(main.getByText("0 unread", { exact: true })).toBeVisible();

    // The dashboard tab's bell label comes from profile unread, updated over BroadcastChannel.
    await expect(bell).not.toContainText("1");
    await expect
      .poll(async () => (await bell.innerText()).trim())
      .toBe("");

    // The notifications tab refetches on syncVersion and shows caught-up state.
    await expect.poll(countNotificationsTabGets).toBeGreaterThan(getsBefore);
    await expect(
      notificationsTab.locator("article.ga-notif-card"),
    ).toHaveCount(0);
    const tabMain = notificationsTab.locator("main");
    await expect(
      tabMain.getByText("You're all caught up", { exact: true }),
    ).toBeVisible();
    await expect(tabMain.getByText("0 unread", { exact: true })).toBeVisible();
    const latestTabCall = store.calls
      .filter(
        (call) =>
          call.label === "notificationsTab" &&
          call.method === "GET" &&
          call.path === "/notification",
      )
      .at(-1);
    expect(latestTabCall.params).toEqual(
      expect.objectContaining({ isRead: "false", page: "1" }),
    );
  } finally {
    if (dashboardTab) await dashboardTab.close().catch(() => {});
    if (notificationsTab) await notificationsTab.close().catch(() => {});
  }
});

test("live BroadcastChannel notification shows an accessible refresh cue, updates the bell and clears on refresh", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "client" });
  const state = await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "live_base_1",
        title: "Existing order update",
        message: "Existing order body.",
        category: "orders",
        tag: "new_order",
        createdAt: daysAgoIso(0),
        link: "/dashboard/orders/ord_1",
      }),
      makeItem({
        id: "live_base_2",
        title: "Existing finance update",
        message: "Existing finance body.",
        category: "finance",
        tag: "payout",
        createdAt: daysAgoIso(1),
        link: "/dashboard/finance",
      }),
    ],
  });

  await page.goto("/dashboard/notifications");
  const main = page.locator("main");
  await expect(main.locator("article.ga-notif-card")).toHaveCount(2);
  await expect(
    page.getByRole("link", { name: "Notifications, 2 unread" }),
  ).toBeVisible();
  await expect(main.getByText("2 unread", { exact: true })).toBeVisible();

  await page.evaluate(() => {
    const ch = new BroadcastChannel("ga-notifications");
    ch.postMessage({
      type: "notification",
      payload: {
        id: "live_1",
        title: "Live alert",
        message: "Live notification body",
        type: "info",
        category: "system",
        tag: "system",
        isRead: false,
        createdAt: new Date().toISOString(),
        link: "/dashboard",
      },
    });
    ch.close();
  });

  const liveCue = page
    .getByRole("status")
    .filter({ hasText: "New notification received" });
  await expect(liveCue).toBeVisible();
  const cueRefresh = page.getByRole("button", {
    name: "New notifications — Refresh",
    exact: true,
  });
  await expect(cueRefresh).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Notifications, 3 unread" }),
  ).toBeVisible();
  const cueBodyText = await page.locator("body").innerText();
  expect(cueBodyText).not.toContain('"payload"');
  expect(cueBodyText).not.toContain('"type"');
  expect(cueBodyText).not.toContain("live_1");
  expect(cueBodyText).not.toMatch(/\{\s*"/);

  state.items.unshift(
    makeItem({
      id: "live_1",
      title: "Live alert",
      message: "Live notification body",
      type: "info",
      category: "system",
      tag: "system",
      isRead: false,
      createdAt: new Date().toISOString(),
      link: "/dashboard",
    }),
  );
  const feedBefore = feedCalls(state).length;
  await cueRefresh.click();
  await expect.poll(() => feedCalls(state).length).toBeGreaterThan(feedBefore);
  await expect(
    page.getByText("New notification received", { exact: true }),
  ).toHaveCount(0);
  await expect(cueRefresh).toHaveCount(0);
  await expect(main.locator("article.ga-notif-card")).toHaveCount(3);
  await expect(
    main.getByRole("link", { name: "Live alert" }),
  ).toBeVisible();
  await expect(
    main.getByText("Live notification body", { exact: true }),
  ).toBeVisible();
  await expect(main.getByText("3 unread", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Notifications, 3 unread" }),
  ).toBeVisible();
});

const DISPUTE_VERIFICATION_EXPECT = {
  en: {
    disputeTitle: "Dispute updated",
    disputeBody: "Dispute #DSP-7 for order #ORD-42 is now in review.",
    verificationTitle: "Verification updated",
    verificationBody:
      "Verification status: More information needed. Upload a clearer photo.",
  },
  de: {
    disputeTitle: "Streitfall aktualisiert",
    disputeBody:
      "Der Streitfall #DSP-7 zur Bestellung #ORD-42 ist jetzt in Prüfung.",
    verificationTitle: "Verifizierung aktualisiert",
    verificationBody:
      "Verifizierungsstatus: Weitere Informationen erforderlich. Upload a clearer photo.",
  },
  ar: {
    disputeTitle: "تم تحديث النزاع",
    disputeBody: "النزاع #DSP-7 للطلب #ORD-42 أصبح الآن قيد المراجعة.",
    verificationTitle: "تم تحديث التحقق",
    verificationBody:
      "حالة التحقق: معلومات إضافية مطلوبة. Upload a clearer photo.",
  },
};

for (const lang of ["en", "de", "ar"]) {
  test(`dispute and verification templates localize status labels in ${lang}`, async ({
    page,
  }) => {
    const expectCopy = DISPUTE_VERIFICATION_EXPECT[lang];
    await page.setViewportSize(DESKTOP);
    await installApiMocks(page, { role: "client" });
    await page.addInitScript((language) => {
      try {
        window.localStorage.setItem("ga_language", language);
      } catch {
        // Storage may be unavailable.
      }
    }, lang);
    await installNotificationsMock(page, {
      items: [
        makeItem({
          id: "tpl_dispute",
          title: "Stored dispute title",
          message: "Stored dispute message",
          templateKey: "dispute.updated",
          params: {
            disputeRef: "DSP-7",
            orderRef: "ORD-42",
            status: "in_review",
          },
          category: "orders",
          tag: "dispute_updated",
          createdAt: daysAgoIso(0),
          link: "/dashboard/disputes",
        }),
        makeItem({
          id: "tpl_verification",
          title: "Stored verification title",
          message: "Stored verification message",
          templateKey: "verification.updated",
          params: { status: "more_info", note: "Upload a clearer photo." },
          category: "verification",
          tag: "verification",
          createdAt: daysAgoIso(1),
          link: "/dashboard/verification",
        }),
      ],
    });

    await page.goto("/dashboard/notifications");
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    const main = page.locator("main");
    await expect(main.locator("article.ga-notif-card")).toHaveCount(2);

    const disputeLink = main.getByRole("link", {
      name: expectCopy.disputeTitle,
    });
    await expect(disputeLink).toBeVisible();
    const disputeText = normalizedText(
      await disputeLink.locator("xpath=ancestor::article").innerText(),
    );
    expect(disputeText).toContain(expectCopy.disputeBody);
    expect(disputeText).not.toContain("Stored dispute");
    expect(disputeText).not.toContain("in_review");
    expect(disputeText).not.toMatch(/[{}]/);

    const verificationLink = main.getByRole("link", {
      name: expectCopy.verificationTitle,
    });
    await expect(verificationLink).toBeVisible();
    const verificationText = normalizedText(
      await verificationLink.locator("xpath=ancestor::article").innerText(),
    );
    expect(verificationText).toContain(expectCopy.verificationBody);
    expect(verificationText).not.toContain("Stored verification");
    expect(verificationText).not.toContain("more_info");
    expect(verificationText).not.toMatch(/[{}]/);
  });
}

test("templates with missing required params fall back to sanitized stored legacy text", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await installApiMocks(page, { role: "client" });
  await installNotificationsMock(page, {
    items: [
      makeItem({
        id: "tpl_missing",
        title: "Order ORD-99 update",
        message:
          "Order ORD-99: Escrow is released. Your money will be available to checkout shortly.",
        templateKey: "order.completed",
        params: { orderRef: "ORD-99" },
        category: "orders",
        tag: "order_accepted",
        createdAt: daysAgoIso(0),
        link: "/dashboard/orders/ORD-99",
        metadata: { orderId: "ORD-99" },
      }),
    ],
  });

  await page.goto("/dashboard/notifications");
  const main = page.locator("main");
  await expect(main.locator("article.ga-notif-card")).toHaveCount(1);
  const link = main.getByRole("link", { name: "Order #ORD-99 update" });
  await expect(link).toBeVisible();
  const cardText = normalizedText(
    await link.locator("xpath=ancestor::article").innerText(),
  );
  expect(cardText).toContain(
    "Your earnings are available in your provider balance after the review window.",
  );
  expect(cardText).toContain("payment is released");
  expect(cardText).not.toContain("Order completed");
  expect(cardText).not.toMatch(/is complete\./);
  expect(cardText).not.toContain("{");
  expect(cardText).not.toMatch(BANNED_COPY);
  expect(cardText).not.toMatch(NOTIF_BANNED_COPY);
});
