import { test, expect } from "@playwright/test";
import { installApiMocks, providerOrderDetail } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const hoursFromNow = (hours) =>
  new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

const orderRow = (orderId, status, extra = {}) => ({
  orderId,
  serviceId: "srv_1",
  serviceTitle: `${orderId} service`,
  serviceType: "oneTime",
  relatedId: "var_1",
  amount: 49,
  currency: "eur",
  status,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  dueAt: hoursFromNow(48),
  client: { id: "u1", name: "Carla Client", email: "carla@example.com" },
  dispute: null,
  ...extra,
});

const deadlineRows = () => [
  orderRow("ord_active", "active", { dueAt: hoursFromNow(12) }),
  orderRow("ord_pending", "pending_acceptance", {
    dueAt: hoursFromNow(48),
    acceptanceDeadline: hoursFromNow(48),
  }),
  orderRow("ord_delivered", "pending_completion", {
    reviewEndsAt: hoursFromNow(24),
  }),
  orderRow("ord_completed", "completed"),
  orderRow("ord_cancelled", "cancelled"),
  orderRow("ord_refunded", "refunded"),
];

const deadlineViews = {
  all: 6,
  needsAction: 1,
  inProgress: 2,
  completed: 1,
  closed: 2,
};

const routeDeadlineOrders = async (page) => {
  const rows = deadlineRows();
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, {
      data: rows,
      meta: {
        page: 1,
        totalPages: 1,
        total: rows.length,
        views: deadlineViews,
      },
    }),
  );
};

const ACTIVE_DISPUTE_STATUSES = new Set(["open", "in_review"]);
const hasActiveDispute = (row) =>
  Boolean(
    row?.dispute &&
      ACTIVE_DISPUTE_STATUSES.has(String(row.dispute.status || "")),
  );
const viewMatches = (row, view) => {
  switch (view) {
    case "needs_action":
      return (
        row.status === "pending_acceptance" ||
        (["pending_acceptance", "active"].includes(row.status) &&
          row.cancellationRequestedBy === "client") ||
        hasActiveDispute(row)
      );
    case "in_progress":
      return ["active", "pending_completion"].includes(row.status);
    case "completed":
      return row.status === "completed";
    case "closed":
      return ["cancelled", "refunded"].includes(row.status);
    default:
      return true;
  }
};
const computeProviderViews = (rows) => ({
  all: rows.length,
  needsAction: rows.filter((row) => viewMatches(row, "needs_action")).length,
  inProgress: rows.filter((row) => viewMatches(row, "in_progress")).length,
  completed: rows.filter((row) => viewMatches(row, "completed")).length,
  closed: rows.filter((row) => viewMatches(row, "closed")).length,
});

const installProviderOrdersRoute = async (page, rows) => {
  const requests = [];
  await page.route("**/api/order/serviceProvider/getAll**", (route) => {
    const url = new URL(route.request().url());
    const view = url.searchParams.get("view") || "all";
    const status = url.searchParams.get("status") || "";
    const onlyDisputed = url.searchParams.get("onlyDisputed") === "true";
    const search = (url.searchParams.get("search") || "").toLowerCase();
    const type = url.searchParams.get("type") || "";
    const sort = url.searchParams.get("sort") || "newest";
    const pageNumber = Math.max(1, Number(url.searchParams.get("page") || 1));
    const limit = Math.max(1, Number(url.searchParams.get("limit") || 15));
    requests.push({
      view,
      status,
      onlyDisputed,
      search,
      type,
      sort,
      page: pageNumber,
      limit,
    });
    const base = rows.filter((row) => {
      if (type && row.serviceType !== type) return false;
      if (search) {
        const haystack = [
          row.orderId,
          row.serviceTitle,
          row.client?.name,
          row.client?.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });
    let list = base.filter((row) => viewMatches(row, view));
    if (onlyDisputed) list = list.filter(hasActiveDispute);
    if (status) list = list.filter((row) => row.status === status);
    const sorted = [...list];
    sorted.sort((a, b) => {
      const idOrder = String(a.orderId).localeCompare(String(b.orderId));
      if (sort === "oldest") {
        return (
          new Date(a.createdAt || 0) - new Date(b.createdAt || 0) || idOrder
        );
      }
      if (sort === "amount_desc") {
        return Number(b.amount || 0) - Number(a.amount || 0) || idOrder;
      }
      if (sort === "amount_asc") {
        return Number(a.amount || 0) - Number(b.amount || 0) || idOrder;
      }
      return (
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0) || idOrder
      );
    });
    const total = sorted.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const pageRows = sorted.slice(
      (pageNumber - 1) * limit,
      pageNumber * limit,
    );
    return json(route, {
      data: pageRows,
      meta: {
        page: pageNumber,
        limit,
        total,
        totalPages,
        views: computeProviderViews(base),
        counts: {},
      },
    });
  });
  return requests;
};

const expectNoOverflow = async (page) => {
  const overflow = await page.evaluate(
    () =>
      Math.max(
        document.documentElement.scrollWidth,
        document.body.scrollWidth,
      ) - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
};

test("orders show Complete by only for active orders on desktop", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await routeDeadlineOrders(page);
  await page.goto("/dashboard/orders");

  const rowFor = (id) => page.locator(`tbody tr[data-order-id="${id}"]`);
  await expect(rowFor("ord_active")).toContainText(/complete by/i);
  await expect(rowFor("ord_active")).toContainText(/due soon/i);
  await expect(rowFor("ord_pending")).toContainText(/accept by/i);
  await expect(rowFor("ord_pending")).not.toContainText(/complete by/i);
  await expect(rowFor("ord_delivered")).toContainText(/review ends/i);
  await expect(rowFor("ord_delivered")).not.toContainText(/complete by/i);
  await expect(rowFor("ord_completed")).not.toContainText(/complete by/i);
  await expect(rowFor("ord_cancelled")).not.toContainText(/complete by/i);
  await expect(rowFor("ord_refunded")).not.toContainText(/complete by/i);

  await expect(
    rowFor("ord_active").getByRole("link", { name: /^#ord_active$/i }),
  ).toHaveCount(0);
  const linkBox = await rowFor("ord_active")
    .getByRole("link", { name: /details #ord_active/i })
    .boundingBox();
  expect(linkBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);
});

test("orders mobile cards keep deadline rules, 44px actions and fit 320px", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await routeDeadlineOrders(page);
  await page.goto("/dashboard/orders");

  await expect(page.locator("table:visible")).toHaveCount(0);
  const cardFor = (id) => page.locator(`[data-order-id="${id}"]:visible`);
  await expect(cardFor("ord_active")).toContainText(/complete by/i);
  await expect(cardFor("ord_active")).toContainText(/due soon/i);
  await expect(cardFor("ord_pending")).not.toContainText(/complete by/i);
  await expect(cardFor("ord_delivered")).toContainText(/review ends/i);
  await expect(cardFor("ord_delivered")).not.toContainText(/complete by/i);
  await expect(cardFor("ord_completed")).not.toContainText(/complete by/i);
  await expect(cardFor("ord_cancelled")).not.toContainText(/complete by/i);
  await expect(cardFor("ord_refunded")).not.toContainText(/complete by/i);
  await expectNoOverflow(page);

  await expect(
    cardFor("ord_active").getByRole("link", { name: /^#ord_active$/i }),
  ).toHaveCount(0);
  const linkBox = await cardFor("ord_active")
    .getByRole("link", { name: /details #ord_active/i })
    .boundingBox();
  expect(linkBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);
  const moreBox = await cardFor("ord_active")
    .getByRole("button", { name: /more actions #ord_active/i })
    .boundingBox();
  expect(moreBox?.width ?? 0).toBeGreaterThanOrEqual(43.5);
  expect(moreBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);

  await page.setViewportSize({ width: 320, height: 720 });
  await expect(cardFor("ord_active")).toBeVisible();
  await expectNoOverflow(page);
});

test("provider views, legacy status links and filter state use the URL and server parameters", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const rows = [
    orderRow("ord_pending", "pending_acceptance", {
      serviceTitle: "Pending Visa",
      acceptanceDeadline: hoursFromNow(48),
      dueAt: hoursFromNow(48),
      createdAt: "2026-12-01T10:00:00.000Z",
      amount: 30,
    }),
    orderRow("ord_active", "active", {
      serviceTitle: "Active Package",
      dueAt: hoursFromNow(48),
      createdAt: "2026-12-02T10:00:00.000Z",
      amount: 90,
    }),
    orderRow("ord_delivered", "pending_completion", {
      serviceTitle: "Delivered Review",
      reviewEndsAt: hoursFromNow(24),
      createdAt: "2026-12-03T10:00:00.000Z",
      amount: 50,
    }),
    orderRow("ord_completed", "completed", {
      serviceTitle: "Completed Job",
      dueAt: hoursFromNow(48),
      createdAt: "2026-12-04T10:00:00.000Z",
      amount: 70,
    }),
    orderRow("ord_cancelled", "cancelled", {
      serviceTitle: "Cancelled Job",
      createdAt: "2026-12-05T10:00:00.000Z",
      amount: 20,
    }),
    orderRow("ord_disputed", "active", {
      serviceTitle: "Disputed Job",
      dueAt: hoursFromNow(48),
      createdAt: "2026-12-06T10:00:00.000Z",
      amount: 110,
      dispute: { id: "dsp_1", status: "open" },
    }),
    orderRow("ord_resolved", "completed", {
      serviceTitle: "Resolved Job",
      createdAt: "2026-12-07T10:00:00.000Z",
      amount: 60,
      dispute: { id: "dsp_2", status: "resolved", resolution: "provider_won" },
    }),
    orderRow("ord_timeline", "active", {
      serviceTitle: "Timeline Cohort",
      serviceType: "timeline",
      serviceId: "srv_timeline",
      relatedId: "tl_1",
      dueAt: hoursFromNow(48),
      createdAt: "2026-12-08T10:00:00.000Z",
      amount: 40,
    }),
  ];
  const requests = await installProviderOrdersRoute(page, rows);
  const rowFor = (id) => page.locator(`tbody tr[data-order-id="${id}"]`);
  const tab = (name) => page.getByRole("button", { name });

  await page.goto("/dashboard/orders");
  await expect(tab(/^all \(8\)$/i)).toHaveAttribute("aria-pressed", "true");
  await expect(tab(/^needs action \(2\)$/i)).toBeVisible();
  await expect(tab(/^in progress \(4\)$/i)).toBeVisible();
  await expect(tab(/^completed \(2\)$/i)).toBeVisible();
  await expect(tab(/^closed \(1\)$/i)).toBeVisible();
  await expect(rowFor("ord_cancelled")).toBeVisible();

  await tab(/^needs action \(2\)$/i).click();
  await expect(page).toHaveURL(/[?&]view=needs_action/);
  await expect(tab(/^needs action \(2\)$/i)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(rowFor("ord_pending")).toBeVisible();
  await expect(rowFor("ord_disputed")).toBeVisible();
  await expect(
    rowFor("ord_disputed").getByText("Disputed", { exact: true }),
  ).toBeVisible();
  await expect(rowFor("ord_completed")).toHaveCount(0);
  await expect
    .poll(() => requests.some((item) => item.view === "needs_action"))
    .toBe(true);

  await tab(/^in progress \(4\)$/i).click();
  await expect(page).toHaveURL(/[?&]view=in_progress/);
  await expect(rowFor("ord_active")).toBeVisible();
  await expect(rowFor("ord_timeline")).toBeVisible();
  await expect(rowFor("ord_completed")).toHaveCount(0);
  await rowFor("ord_timeline")
    .getByRole("button", { name: /more actions #ord_timeline/i })
    .click();
  await expect(page.getByRole("menuitem", { name: /^message client$/i })).toHaveAttribute(
    "href",
    "/dashboard/messages?order=ord_timeline",
  );
  await expect(page.getByRole("menuitem", { name: /^open timeline$/i })).toHaveAttribute(
    "href",
    "/dashboard/services/srv_timeline/timelines/tl_1",
  );
  await page.keyboard.press("Escape");

  await tab(/^completed \(2\)$/i).click();
  await expect(page).toHaveURL(/[?&]view=completed/);
  await expect(rowFor("ord_resolved")).toContainText(
    /dispute resolved · provider won/i,
  );
  await expect(
    rowFor("ord_resolved").getByText("Completed", { exact: true }),
  ).toBeVisible();
  await expect(rowFor("ord_resolved")).not.toContainText(/disputed/i);

  await tab(/^closed \(1\)$/i).click();
  await expect(page).toHaveURL(/[?&]view=closed/);
  await expect(rowFor("ord_cancelled")).toBeVisible();
  await expect(rowFor("ord_active")).toHaveCount(0);

  await tab(/^all \(8\)$/i).click();
  await expect(page).not.toHaveURL(/[?&]view=/);
  await expect(tab(/^all \(8\)$/i)).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("combobox", { name: /sort orders/i })
    .selectOption("amount_desc");
  await expect(page).toHaveURL(/[?&]sort=amount_desc/);
  await expect
    .poll(() =>
      requests.some((item) => item.sort === "amount_desc" && item.view === "all"),
    )
    .toBe(true);
  await expect
    .poll(() =>
      page.locator("tbody tr").first().getAttribute("data-order-id"),
    )
    .toBe("ord_disputed");

  const searchInput = page.getByPlaceholder(/search client, service or order/i);
  await searchInput.fill("pending");
  await expect(page).toHaveURL(/[?&]q=pending/);
  await expect
    .poll(() => requests.some((item) => item.search === "pending"))
    .toBe(true);
  await expect(rowFor("ord_pending")).toBeVisible();
  await expect(rowFor("ord_active")).toHaveCount(0);
  await searchInput.fill("");
  await expect(page).not.toHaveURL(/[?&]q=/);

  await page
    .getByRole("combobox", { name: /service type/i })
    .selectOption("timeline");
  await expect(page).toHaveURL(/[?&]type=timeline/);
  await expect
    .poll(() => requests.some((item) => item.type === "timeline"))
    .toBe(true);
  await expect(rowFor("ord_timeline")).toBeVisible();
  await expect(rowFor("ord_active")).toHaveCount(0);

  await page.goto("/dashboard/orders?status=pending_acceptance");
  await expect(tab(/^needs action \(/i)).toHaveAttribute("aria-pressed", "true");
  const statusChip = page.getByRole("button", {
    name: /status: pending acceptance/i,
  });
  await expect(statusChip).toBeVisible();
  await expect
    .poll(() =>
      requests.some(
        (item) =>
          item.status === "pending_acceptance" &&
          item.view === "needs_action",
      ),
    )
    .toBe(true);
  await expect(rowFor("ord_pending")).toBeVisible();
  await expect(rowFor("ord_active")).toHaveCount(0);
  await statusChip.click();
  await expect(page).not.toHaveURL(/[?&]status=/);
  await expect(page).toHaveURL(/[?&]view=needs_action/);
  await expect(statusChip).toHaveCount(0);
  await expect(rowFor("ord_disputed")).toBeVisible();
  await expect
    .poll(() =>
      requests.some(
        (item) => item.view === "needs_action" && !item.status && !item.onlyDisputed,
      ),
    )
    .toBe(true);

  await page.goto("/dashboard/orders?status=disputed");
  await expect(tab(/^needs action \(2\)$/i)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect
    .poll(() =>
      requests.some(
        (item) => item.onlyDisputed && item.view === "needs_action",
      ),
    )
    .toBe(true);
  await expect(rowFor("ord_disputed")).toBeVisible();
  await expect(rowFor("ord_pending")).toHaveCount(0);

  await page.goto("/dashboard/orders?status=not_a_status");
  await expect(tab(/^all \(8\)$/i)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /status:/i })).toHaveCount(0);
  await expect(rowFor("ord_cancelled")).toBeVisible();
});

test("orders pagination lives in the URL and resets on filter changes", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const rows = Array.from({ length: 16 }, (_, index) =>
    orderRow(`ord_${String(index + 1).padStart(2, "0")}`, "completed", {
      serviceTitle: `Bulk Service ${index + 1}`,
      amount: 10 + index,
      createdAt: new Date(Date.UTC(2026, 11, 1, index)).toISOString(),
    }),
  );
  const requests = await installProviderOrdersRoute(page, rows);

  await page.goto("/dashboard/orders");
  await expect(page.getByText(/page 1 of 2/i)).toBeVisible();
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect(page).toHaveURL(/[?&]page=2/);
  await expect
    .poll(() =>
      requests.some((item) => item.page === 2 && item.view === "all"),
    )
    .toBe(true);
  await expect(page.locator("tbody tr").first()).toHaveAttribute(
    "data-order-id",
    "ord_01",
  );

  await page
    .getByRole("combobox", { name: /sort orders/i })
    .selectOption("amount_desc");
  await expect(page).not.toHaveURL(/[?&]page=2/);
  await expect
    .poll(() =>
      requests.some((item) => item.sort === "amount_desc" && item.page === 1),
    )
    .toBe(true);
  await expect(page.getByText(/page 1 of 2/i)).toBeVisible();
});

test("orders show retry on load error instead of empty and keep stale rows on refresh errors", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  let mode = "error";
  const rows = [
    orderRow("ord_only", "completed", { serviceTitle: "Only Order" }),
  ];
  await page.route("**/api/order/serviceProvider/getAll**", (route) => {
    if (mode === "error") {
      return json(route, { message: "Orders service unavailable" }, 500);
    }
    if (mode === "empty") {
      return json(route, {
        data: [],
        meta: {
          page: 1,
          totalPages: 1,
          total: 0,
          views: { all: 0, needsAction: 0, inProgress: 0, completed: 0, closed: 0 },
          counts: {},
        },
      });
    }
    return json(route, {
      data: rows,
      meta: {
        page: 1,
        totalPages: 1,
        total: 1,
        views: { all: 1, needsAction: 0, inProgress: 0, completed: 1, closed: 0 },
        counts: {},
      },
    });
  });

  await page.goto("/dashboard/orders");
  await expect(page.getByRole("alert")).toContainText(
    /orders service unavailable/i,
  );
  await expect(page.getByRole("button", { name: /try again/i })).toBeVisible();
  await expect(page.getByText(/no orders in this view/i)).toHaveCount(0);

  mode = "rows";
  await page.getByRole("button", { name: /try again/i }).click();
  const onlyRow = page.locator('tbody tr[data-order-id="ord_only"]');
  await expect(onlyRow).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);

  mode = "error";
  await page.getByRole("button", { name: /^refresh$/i }).click();
  await expect(page.getByRole("alert")).toContainText(
    /orders service unavailable/i,
  );
  await expect(onlyRow).toBeVisible();
  await expect(page.getByText(/no orders in this view/i)).toHaveCount(0);

  mode = "empty";
  await page.getByRole("button", { name: /^refresh$/i }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(/no orders in this view/i)).toBeVisible();
  await expect(page.getByText(/when a client places an order/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /^clear filters$/i })).toHaveCount(0);

  await page.getByRole("button", { name: /^needs action \(0\)$/i }).click();
  await expect(page.getByText(/no orders match these filters/i)).toBeVisible();
  const clear = page.getByRole("button", { name: /^clear filters$/i });
  await expect(clear).toBeVisible();
  await clear.click();
  await expect(page).not.toHaveURL(/[?&]view=/);
  await expect(page.getByRole("button", { name: /^all \(0\)$/i })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("orders initially render skeleton rows and refetch keeps rows with busy status", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  let releaseFirst;
  let releaseSecond;
  const firstGate = new Promise((resolve) => {
    releaseFirst = resolve;
  });
  const secondGate = new Promise((resolve) => {
    releaseSecond = resolve;
  });
  let calls = 0;
  await page.route("**/api/order/serviceProvider/getAll**", async (route) => {
    calls += 1;
    if (calls === 1) await firstGate;
    else await secondGate;
    return json(route, {
      data: [
        orderRow("ord_one", "active", {
          serviceTitle: "Gated Order",
          dueAt: hoursFromNow(48),
        }),
      ],
      meta: {
        page: 1,
        totalPages: 1,
        total: 1,
        views: { all: 1, needsAction: 0, inProgress: 1, completed: 0, closed: 0 },
        counts: {},
      },
    });
  });

  await page.goto("/dashboard/orders");
  const liveStatus = page.locator('.sr-only[role="status"]');
  await expect(liveStatus).toContainText(/loading orders/i);
  await expect(page.locator("table tbody tr")).toHaveCount(5);
  await expect(page.locator("tbody tr[data-order-id]")).toHaveCount(0);
  releaseFirst();

  const row = page.locator('tbody tr[data-order-id="ord_one"]');
  await expect(row).toBeVisible();
  await expect(page.locator("tbody tr[data-order-id]")).toHaveCount(1);

  await page.getByRole("button", { name: /^refresh$/i }).click();
  await expect
    .poll(() => calls)
    .toBeGreaterThanOrEqual(2);
  await expect(page.getByRole("button", { name: /refreshing/i })).toBeVisible();
  await expect(liveStatus).toContainText(/updating orders/i);
  await expect(row).toBeVisible();
  await expect(page.locator('div[aria-busy="true"]')).toBeVisible();
  releaseSecond();
  await expect(page.getByRole("button", { name: /^refresh$/i })).toBeVisible();
  await expect(page.locator('div[aria-busy="true"]')).toHaveCount(0);
  await expect(row).toBeVisible();
});

test("order detail puts Deliver order in the header and Cancel order in a danger overflow menu", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/order/provider/ord_1", (route) =>
    json(route, {
      ...providerOrderDetail,
      status: "active",
      cancellationRequestedBy: null,
    }),
  );
  let cancelPayload = null;
  await page.route("**/api/order/provider/ord_1/cancel", (route) => {
    cancelPayload = route.request().postDataJSON();
    return json(route, { success: true });
  });

  await page.goto("/dashboard/orders/ord_1");

  const deliver = page.getByRole("button", { name: /deliver order/i });
  await expect(deliver).toHaveCount(1);
  await expect(deliver).toBeVisible();
  const summary = page.getByRole("heading", { name: /order summary/i });
  const [deliverBox, summaryBox] = await Promise.all([
    deliver.boundingBox(),
    summary.boundingBox(),
  ]);
  expect(deliverBox?.y ?? Infinity).toBeLessThan(summaryBox?.y ?? Infinity);
  await expect(page.getByText(/delivery status:/i)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /^cancel order$/i }),
  ).toHaveCount(0);

  await page
    .getByRole("button", { name: /more actions #ord_1/i })
    .click();
  const cancelItem = page.getByRole("menuitem", {
    name: /^cancel order$/i,
  });
  await expect(cancelItem).toBeVisible();
  const isDangerColor = await cancelItem.evaluate((el) => {
    const probe = document.createElement("span");
    probe.style.color = "rgb(var(--c-red-700))";
    el.parentElement.appendChild(probe);
    const expected = getComputedStyle(probe).color;
    probe.remove();
    return getComputedStyle(el).color === expected;
  });
  expect(isDangerColor).toBe(true);

  await cancelItem.click();
  const dialog = page.getByRole("dialog", {
    name: /cancel this order\?/i,
  });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: /cancel order and refund/i })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(/add a short reason/i);
  expect(cancelPayload).toBeNull();
  await dialog.getByLabel(/reason \(required\)/i).fill("Schedule changed");
  await dialog
    .getByRole("button", { name: /cancel order and refund/i })
    .click();
  await expect.poll(() => cancelPayload?.reason).toBe("Schedule changed");
});

test("pending acceptance keeps Accept in the header and moves Decline into the overflow menu", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/order/provider/ord_1", (route) =>
    json(route, {
      ...providerOrderDetail,
      status: "pending_acceptance",
      acceptanceDeadline: hoursFromNow(48),
      dueAt: hoursFromNow(48),
    }),
  );
  let declinePayload = null;
  await page.route("**/api/order/provider/ord_1/decline", (route) => {
    declinePayload = route.request().postDataJSON();
    return json(route, { success: true });
  });
  let accepted = false;
  await page.route("**/api/order/provider/ord_1/accept", (route) => {
    accepted = true;
    return json(route, { success: true });
  });

  await page.goto("/dashboard/orders/ord_1");

  const accept = page.getByRole("button", { name: /^accept order$/i });
  await expect(accept).toHaveCount(1);
  await expect(accept).toBeVisible();
  const summary = page.getByRole("heading", { name: /order summary/i });
  const [acceptBox, summaryBox] = await Promise.all([
    accept.boundingBox(),
    summary.boundingBox(),
  ]);
  expect(acceptBox?.y ?? Infinity).toBeLessThan(summaryBox?.y ?? Infinity);
  await expect(page.getByText(/complete by/i)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /^decline$/i }),
  ).toHaveCount(0);

  await page
    .getByRole("button", { name: /more actions #ord_1/i })
    .click();
  await expect(
    page.getByRole("menuitem", { name: /^decline$/i }),
  ).toBeVisible();
  await page.getByRole("menuitem", { name: /^decline$/i }).click();
  const dialog = page.getByRole("dialog", {
    name: /decline this order\?/i,
  });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /decline and refund/i }).click();
  await expect(dialog.getByRole("alert")).toContainText(/add a short reason/i);
  expect(declinePayload).toBeNull();
  await dialog.getByLabel(/^reason/i).fill("Outside my availability");
  await dialog.getByRole("button", { name: /decline and refund/i }).click();
  await expect.poll(() => declinePayload?.reason).toBe(
    "Outside my availability",
  );

  await accept.click();
  await expect.poll(() => accepted).toBe(true);
});

test("disputes localise the order status, hide missing clients and keep 44px actions", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const baseDispute = {
    id: "dsp_1",
    orderId: "ord_1",
    orderStatus: "pending_completion",
    reason: "not_delivered",
    description: "The service has not been delivered yet.",
    status: "open",
    resolution: null,
    createdAt: "2026-11-30T10:00:00.000Z",
    updatedAt: "2026-11-30T10:00:00.000Z",
    providerResponse: null,
    client: {
      id: "usr_2",
      name: "Carla Client",
      email: "client@example.com",
    },
    serviceTitle: "Relocation package",
    orderAmount: 49,
    currency: "eur",
  };
  const disputes = [
    baseDispute,
    {
      ...baseDispute,
      id: "dsp_2",
      orderId: "ord_2",
      orderStatus: "active",
      client: null,
      serviceTitle: "Visa consultation",
      orderAmount: 89,
    },
  ];
  await page.route("**/api/dispute**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "GET" && url.pathname === "/api/dispute") {
      return json(route, {
        data: disputes,
        meta: {
          page: 1,
          totalPages: 1,
          total: disputes.length,
          counts: { all: 2, open: 2, in_review: 0, resolved: 0, cancelled: 0 },
        },
      });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/disputes");

  const firstCard = page.locator(".ga-card").filter({ hasText: "#ord_1" });
  const secondCard = page.locator(".ga-card").filter({ hasText: "#ord_2" });
  await expect(firstCard.getByText("Awaiting confirmation", { exact: true })).toBeVisible();
  await expect(firstCard.getByText(/^Client:/i)).toBeVisible();
  await expect(secondCard.getByText("In progress", { exact: true })).toBeVisible();
  await expect(secondCard.getByText(/^Client:/i)).toHaveCount(0);

  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toMatch(/pending[_ ]completion/i);
  expect(bodyText).not.toMatch(/not available from the dispute service yet/i);

  const orderLinkBox = await firstCard
    .getByRole("link", { name: /#ord_1/i })
    .boundingBox();
  expect(orderLinkBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);
  const orderButtonBox = await firstCard
    .getByRole("link", { name: /^order$/i })
    .boundingBox();
  expect(orderButtonBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);
  const respondBox = await firstCard
    .getByRole("button", { name: /^respond$/i })
    .boundingBox();
  expect(respondBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);
});

test("provider order surfaces stay inside 320px in light and dark mode", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 320, height: 720 });
  const surfaces = [
    ["/dashboard/orders", /orders/i],
    ["/dashboard/orders/ord_1", /order #ord_1/i],
    ["/dashboard/disputes", /disputes/i],
  ];
  for (const theme of ["light", "dark"]) {
    await page.addInitScript((value) => {
      try {
        window.localStorage.setItem("ga_theme", value);
      } catch {
        // Storage can be unavailable.
      }
    }, theme);
    for (const [path, heading] of surfaces) {
      await page.goto(path);
      if (theme === "dark") {
        await expect(page.locator("html")).toHaveClass(/dark/);
      } else {
        await expect(page.locator("html")).not.toHaveClass(/dark/);
      }
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.locator("h1").first()).toContainText(heading);
      await expect(page.locator("h1")).toHaveCount(1);
      await expectNoOverflow(page);
    }
  }
});
