import fs from "node:fs";
import { test, expect } from "@playwright/test";
import { installApiMocks, providerOrderDetail } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const pastIso = () => new Date(Date.now() - 60 * 60 * 1000).toISOString();
const futureIso = () => new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

const orderRow = (orderId, status, overrides = {}) => ({
  orderId,
  serviceId: "srv_1",
  serviceTitle: `${orderId} service`,
  serviceType: "oneTime",
  relatedId: "var_1",
  amount: 49,
  currency: "eur",
  status,
  createdAt: "2026-11-30T10:00:00.000Z",
  updatedAt: "2026-11-30T10:00:00.000Z",
  client: { id: "usr_2", name: "Carla Client", email: "client@example.com" },
  dispute: null,
  ...overrides,
});

test("provider order views sync with the URL, support back/forward and show server counts", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const rows = [
    orderRow("ord_active", "active", { serviceTitle: "Active Service" }),
    orderRow("ord_pending", "pending_acceptance", {
      serviceTitle: "Pending Service",
      acceptanceDeadline: futureIso(),
    }),
    orderRow("ord_delivered", "pending_completion", {
      serviceTitle: "Delivered Service",
    }),
    orderRow("ord_disputed", "active", {
      serviceTitle: "Disputed Service",
      dispute: { id: "dsp_1", status: "open" },
    }),
    orderRow("ord_cancelled", "cancelled", {
      serviceTitle: "Cancelled Service",
    }),
  ];
  const views = {
    all: 5,
    needsAction: 2,
    inProgress: 2,
    completed: 0,
    closed: 1,
  };
  const requests = [];
  const isActiveDispute = (row) =>
    row.dispute && ["open", "in_review"].includes(row.dispute.status);
  const matchesView = (row, view) => {
    if (view === "needs_action") {
      return (
        row.status === "pending_acceptance" ||
        (["pending_acceptance", "active"].includes(row.status) &&
          row.cancellationRequestedBy === "client") ||
        isActiveDispute(row)
      );
    }
    if (view === "in_progress") {
      return ["active", "pending_completion"].includes(row.status);
    }
    if (view === "completed") return row.status === "completed";
    if (view === "closed") return ["cancelled", "refunded"].includes(row.status);
    return true;
  };

  await page.route("**/api/order/serviceProvider/getAll**", (route) => {
    const url = new URL(route.request().url());
    const view = url.searchParams.get("view") || "all";
    const status = url.searchParams.get("status") || "";
    const onlyDisputed = url.searchParams.get("onlyDisputed") === "true";
    requests.push({ view, status, onlyDisputed });
    let list = rows.filter((row) => matchesView(row, view));
    if (onlyDisputed) list = list.filter(isActiveDispute);
    if (status) list = list.filter((row) => row.status === status);
    return json(route, {
      data: list,
      meta: {
        page: 1,
        limit: 15,
        total: list.length,
        totalPages: 1,
        views,
        counts: {},
      },
    });
  });

  await page.goto("/dashboard/orders");
  await expect(page.getByRole("button", { name: /^all \(5\)$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^all \(5\)$/i })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("button", { name: /^needs action \(2\)$/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^in progress \(2\)$/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^completed \(0\)$/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^closed \(1\)$/i }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^disputed/i })).toHaveCount(0);

  await page.getByRole("button", { name: /^needs action \(2\)$/i }).click();
  await expect(page).toHaveURL(/[?&]view=needs_action/);
  await expect(
    page.getByRole("button", { name: /^needs action \(2\)$/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Pending Service").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Disputed Service").filter({ visible: true }).first(),
  ).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(/[?&]view=needs_action/);
  await expect(
    page.getByRole("button", { name: /^needs action \(2\)$/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Pending Service").filter({ visible: true }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: /^closed \(1\)$/i }).click();
  await expect(page).toHaveURL(/[?&]view=closed/);
  await expect(
    page.getByText("Cancelled Service").filter({ visible: true }).first(),
  ).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/[?&]view=needs_action/);
  await expect(
    page.getByRole("button", { name: /^needs action \(2\)$/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Pending Service").filter({ visible: true }).first(),
  ).toBeVisible();

  await page.goto("/dashboard/orders?status=disputed");
  await expect(
    page.getByRole("button", { name: /^needs action \(2\)$/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Disputed Service").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Pending Service").filter({ visible: true }).first(),
  ).toHaveCount(0);
  await expect.poll(() => requests.some((item) => item.onlyDisputed)).toBe(true);
});

test("expired acceptance deadlines hide accept and decline on list and detail", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const expired = orderRow("ord_expired", "pending_acceptance", {
    serviceTitle: "Expired Visa Order",
    acceptanceDeadline: pastIso(),
  });
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, {
      data: [expired],
      meta: {
        page: 1,
        totalPages: 1,
        total: 1,
        counts: {
          all: 1,
          active: 0,
          pending: 1,
          delivered: 0,
          completed: 0,
          disputed: 0,
          cancelled: 0,
          refunded: 0,
        },
      },
    }),
  );
  await page.route("**/api/order/provider/ord_expired", (route) =>
    json(route, {
      ...providerOrderDetail,
      id: "ord_expired",
      orderId: "ord_expired",
      serviceTitle: "Expired Visa Order",
      status: "pending_acceptance",
      acceptanceDeadline: pastIso(),
    }),
  );

  await page.goto("/dashboard/orders");
  await expect(
    page.getByText("Expired Visa Order").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /accept order/i }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^decline$/i })).toHaveCount(0);
  await expect(
    page.getByText(/acceptance window expired/i).filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page
      .getByText(/this order can no longer be accepted or declined/i)
      .filter({ visible: true })
      .first(),
  ).toBeVisible();

  await page.goto("/dashboard/orders/ord_expired");
  await expect(
    page.getByRole("heading", { name: /order #ord_expired/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /accept order/i }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^decline$/i })).toHaveCount(0);
  await expect(
    page.getByText(/this order can no longer be accepted or declined/i).first(),
  ).toBeVisible();
});

test("pending orders show countdown and actions; providers can cancel their own active order", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const active = orderRow("ord_active", "active", {
    serviceTitle: "Active Order",
  });
  const future = orderRow("ord_future", "pending_acceptance", {
    serviceTitle: "Future Pending Order",
    acceptanceDeadline: futureIso(),
  });
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, {
      data: [active, future],
      meta: {
        page: 1,
        totalPages: 1,
        total: 2,
        counts: {
          all: 2,
          active: 1,
          pending: 1,
          delivered: 0,
          completed: 0,
          disputed: 0,
          cancelled: 0,
          refunded: 0,
        },
      },
    }),
  );
  let cancelPayload = null;
  await page.route("**/api/order/provider/ord_active/cancel", (route) => {
    cancelPayload = route.request().postDataJSON();
    return json(route, { success: true });
  });

  await page.goto("/dashboard/orders");
  await expect(
    page.getByText(/accept within/i).filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /accept order/i }).filter({ visible: true }).first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /more actions #ord_future/i })
    .filter({ visible: true })
    .first()
    .click();
  await expect(
    page.getByRole("menuitem", { name: /^decline$/i }).filter({ visible: true }).first(),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await page
    .getByRole("button", { name: /more actions #ord_active/i })
    .filter({ visible: true })
    .first()
    .click();
  await page
    .getByRole("menuitem", { name: /^cancel order$/i })
    .filter({ visible: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: /cancel this order\?/i });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/reason \(required\)/i).fill("Schedule changed");
  await dialog.getByRole("button", { name: /cancel order and refund/i }).click();
  await expect.poll(() => cancelPayload?.reason).toBe("Schedule changed");
  await expect(page.getByText(/order cancelled and client refunded/i).first()).toBeVisible();

  await page.goto("/dashboard/orders/ord_1");
  await expect(
    page.getByRole("heading", { name: /order #ord_1/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: /more actions #ord_1/i }).click();
  await page.getByRole("menuitem", { name: /^cancel order$/i }).click();
  const detailDialog = page.getByRole("dialog", { name: /cancel this order\?/i });
  await expect(detailDialog).toBeVisible();
  await detailDialog.getByRole("button", { name: /keep order/i }).click();
  await expect(detailDialog).toHaveCount(0);
});

test("finance transaction filters reset paging, respect CSV export and show honest empty state", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const transactions = [
    {
      id: "tx_a",
      service: { title: "Alpha Service" },
      client: { name: "Carla Client" },
      orderId: "ord_a",
      date: "2026-03-15T10:00:00.000Z",
      gross: 100,
      net: 90,
      status: "paid",
    },
    {
      id: "tx_b",
      service: { title: '=HYPERLINK("http://evil","click")' },
      client: { name: "Bad Client" },
      orderId: "ord_b",
      date: "2026-04-02T10:00:00.000Z",
      gross: 50,
      net: 45,
      status: "pending",
    },
    {
      id: "tx_c",
      service: { title: "Failed Service" },
      client: { name: "Other Client" },
      orderId: "ord_c",
      date: "2026-02-01T10:00:00.000Z",
      gross: 25,
      net: 22.5,
      status: "failed",
    },
  ];
  const requests = [];
  await page.route("**/api/payouts/provider/transactions**", (route) => {
    const url = new URL(route.request().url());
    const status = url.searchParams.get("status") || "";
    const from = url.searchParams.get("from") || "";
    const to = url.searchParams.get("to") || "";
    const pageNumber = Number(url.searchParams.get("page") || 1);
    const limit = Number(url.searchParams.get("limit") || 50);
    requests.push({ page: pageNumber, limit, status, from, to });
    let rows = transactions.filter((row) => {
      const day = row.date.slice(0, 10);
      if (status && row.status !== status) return false;
      if (from && day < from) return false;
      if (to && day > to) return false;
      return true;
    });
    const totalPages =
      limit >= 100 ? Math.max(Math.ceil(rows.length / limit), 1) : Math.max(Math.ceil(rows.length / 2), 1);
    return json(route, {
      data: rows,
      meta: { page: pageNumber, limit, total: rows.length, totalPages },
    });
  });

  await page.goto("/dashboard/finance");
  await expect(
    page.getByText("Alpha Service").filter({ visible: true }).first(),
  ).toBeVisible();
  const filterBar = page.getByRole("search", { name: /filter transactions/i });
  await expect(filterBar).toBeVisible();

  await page.getByRole("button", { name: /^next$/i }).click();
  await expect.poll(() => requests.some((item) => item.page === 2)).toBe(true);

  await filterBar.getByLabel(/^status$/i).selectOption("paid");
  await expect
    .poll(() =>
      requests.some(
        (item) =>
          item.status === "paid" && item.page === 1 && item.limit === 50,
      ),
    )
    .toBe(true);
  await expect(
    page.getByText("Alpha Service").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Bad Client").filter({ visible: true }),
  ).toHaveCount(0);

  await filterBar.getByLabel(/^from$/i).fill("2026-03-01");
  await filterBar.getByLabel(/^to$/i).fill("2026-03-31");
  await expect
    .poll(() =>
      requests.some(
        (item) =>
          item.status === "paid" &&
          item.from === "2026-03-01" &&
          item.to === "2026-03-31" &&
          item.page === 1,
      ),
    )
    .toBe(true);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /export csv/i }).click();
  const download = await downloadPromise;
  const filteredCsv = fs.readFileSync(await download.path(), "utf8");
  expect(filteredCsv).toContain("Alpha Service");
  expect(filteredCsv).not.toContain("Bad Client");
  expect(filteredCsv).not.toContain("Failed Service");
  await expect
    .poll(() =>
      requests.some(
        (item) =>
          item.limit === 100 &&
          item.status === "paid" &&
          item.from === "2026-03-01" &&
          item.to === "2026-03-31",
      ),
    )
    .toBe(true);

  await filterBar.getByLabel(/^status$/i).selectOption("failed");
  await expect(
    page.getByText(/no transactions match these filters/i).first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /clear filters/i })
    .filter({ visible: true })
    .first()
    .click();
  await expect
    .poll(() =>
      requests.some(
        (item) => !item.status && !item.from && !item.to && item.page === 1,
      ),
    )
    .toBe(true);
  await expect(
    page.getByText("Bad Client").filter({ visible: true }).first(),
  ).toBeVisible();

  await filterBar.getByLabel(/^status$/i).selectOption("pending");
  await expect
    .poll(() =>
      requests.some(
        (item) => item.status === "pending" && item.limit === 50 && item.page === 1,
      ),
    )
    .toBe(true);
  await expect(
    page.getByText("Bad Client").filter({ visible: true }).first(),
  ).toBeVisible();
  const secondDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /export csv/i }).click();
  const secondDownload = await secondDownloadPromise;
  const escapedCsv = fs.readFileSync(await secondDownload.path(), "utf8");
  expect(escapedCsv).toContain('"\'=HYPERLINK(""http://evil"",""click"")"');
  expect(escapedCsv).not.toMatch(/,"?=/);
});

test("withdrawals show payout reference and admin note on desktop and mobile", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/payouts/provider/withdrawals**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (
      request.method() === "GET" &&
      url.pathname === "/api/payouts/provider/withdrawals"
    ) {
      return json(route, {
        data: [
          {
            id: "wd_1",
            reference: "WD-2026-1",
            payoutReference: "BANK-TX-9001",
            adminNote: "Released in batch 42",
            destination: "Pia Provider · Test Bank · ••••1234",
            amount: 120,
            createdAt: "2026-11-30T10:00:00.000Z",
            status: "paid",
          },
        ],
        meta: { page: 1, totalPages: 1, total: 1, limit: 20 },
      });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/finance");
  if ((page.viewportSize()?.width ?? 1280) < 640) {
    await page
      .getByRole("combobox", { name: /transaction history/i })
      .selectOption("withdrawals");
  } else {
    await page.getByRole("button", { name: /^withdrawals/i }).click();
  }
  await expect(
    page.getByText("BANK-TX-9001").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Released in batch 42").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/payout reference/i).filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/admin note/i).filter({ visible: true }).first(),
  ).toBeVisible();
});

test("finance sections load independently and failed sections retry in place", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  let failSummary = true;
  let failSettings = true;
  await page.route("**/api/payouts/provider/summary", (route) =>
    failSummary
      ? json(route, { message: "Summary unavailable" }, 500)
      : route.fallback(),
  );
  await page.route("**/api/settings/provider", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return failSettings
      ? json(route, { message: "Settings unavailable" }, 500)
      : route.fallback();
  });

  await page.goto("/dashboard/finance");
  await expect(
    page.getByText("Relocation package").filter({ visible: true }).first(),
  ).toBeVisible();

  const summaryAlert = page
    .getByRole("alert")
    .filter({ hasText: /summary unavailable/i });
  await expect(summaryAlert.first()).toBeVisible();
  const settingsAlert = page
    .getByRole("alert")
    .filter({ hasText: /settings unavailable/i });
  await expect(settingsAlert.first()).toBeVisible();
  await expect(page.getByText(/no payout account is saved/i)).toHaveCount(0);

  failSummary = false;
  await summaryAlert
    .first()
    .getByRole("button", { name: /try again/i })
    .click();
  await expect(summaryAlert).toHaveCount(0);
  await expect(page.getByText(/1\.200,00\s*€/).first()).toBeVisible();

  failSettings = false;
  await settingsAlert
    .first()
    .getByRole("button", { name: /try again/i })
    .click();
  await expect(settingsAlert).toHaveCount(0);
  await expect(page.getByText(/no payout account is saved/i)).toBeVisible();
});

test("finance shows commission, net pending earnings and the order breakdown by state", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/finance");

  await expect(
    page.getByRole("heading", { name: /orders by state/i }),
  ).toBeVisible();
  await expect(page.getByText(/commission 20%/i).first()).toBeVisible();
  await expect(page.getByText(/net after 20% germany assist fee/i).first()).toBeVisible();
  await expect(page.getByText(/pending earnings \(net\)/i).first()).toBeVisible();
  await expect(page.getByText(/disputed earnings/i).first()).toBeVisible();
  await expect(page.getByText(/total earnings/i).first()).toBeVisible();
  await expect(page.getByText(/other states/i)).toHaveCount(0);
  await expect(
    page.getByText(/cancelled and refunded orders are never paid out/i).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/pending states show projected net estimates/i).first(),
  ).toBeVisible();
  await expect(page.getByText(/orders: 2/i).first()).toBeVisible();
  await expect(page.getByText(/awaiting acceptance/i).first()).toBeVisible();
  await expect(page.getByText(/delivered — awaiting review/i).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /completed$/i }).first()).toHaveAttribute(
    "href",
    "/dashboard/orders?status=completed",
  );
  await expect(page.getByText(/net to you/i).first()).toBeVisible();

  const breakdown = page.getByRole("region", {
    name: /order breakdown by state/i,
  });
  for (const state of ["Cancelled", "Refunded"]) {
    const row = breakdown.locator("tr", {
      has: page.getByRole("link", { name: new RegExp(`^${state}$`, "i") }),
    });
    await expect(row.locator("td").last()).toHaveText("—");
    await expect(row).not.toContainText(/400,00/);
  }
  const pendingRow = breakdown.locator("tr", {
    has: page.getByRole("link", { name: /^in progress$/i }),
  });
  await expect(pendingRow.locator("td").last()).toContainText(/240,00\s*€/);
});

test("print receipt renders user data as text instead of HTML", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.context().addInitScript(() => {
    window.print = () => {};
  });
  await page.route("**/api/payouts/provider/transactions**", (route) =>
    json(route, {
      data: [
        {
          id: "tx_xss",
          service: { title: '<img src=x onerror="window.__receiptXss=1">' },
          client: { name: "<script>window.__receiptXss=2</script>" },
          orderId: "ord_xss",
          date: "2026-11-30T10:00:00.000Z",
          gross: 49,
          net: 44.1,
          status: "paid",
        },
      ],
      meta: { page: 1, totalPages: 1, total: 1, limit: 50 },
    }),
  );

  await page.goto("/dashboard/finance");
  await expect(
    page.getByText("<img src=x").filter({ visible: true }).first(),
  ).toBeVisible();
  const [popup] = await Promise.all([
    page.waitForEvent("popup"),
    page
      .getByRole("button", { name: /print receipt/i })
      .filter({ visible: true })
      .first()
      .click(),
  ]);
  await expect(popup.locator("h1")).toHaveText("Germany Assist");
  const body = await popup.locator("body").innerText();
  expect(body).toContain('<img src=x onerror="window.__receiptXss=1">');
  expect(body).toContain("<script>window.__receiptXss=2</script>");
  expect(await popup.locator("img").count()).toBe(0);
  expect(await popup.locator("script").count()).toBe(0);
  expect(await popup.evaluate(() => window.__receiptXss)).toBeUndefined();
});
