import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "client" });
});

test("client orders group by urgency and show provider, next action and wallet metrics", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboard/orders");

  await expect(
    page.getByRole("heading", { name: "Your orders", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("5 orders", { exact: true })).toBeVisible();
  await expect(page.getByText(/priority first/i)).toHaveCount(0);
  await expect(page.getByText(/awaiting your confirmation/i)).toHaveCount(0);

  // Topbar metrics are labelled for customers and include every open order.
  await expect(page.getByText("Account credit")).toBeVisible();
  await expect(page.getByText("Open orders")).toBeVisible();
  await expect(page.getByText("Total spent")).toBeVisible();
  await expect(page.getByText(/15,00\s*€/).first()).toBeVisible();
  await expect(page.getByText(/333,00\s*€/).first()).toBeVisible();
  await expect(
    page.getByText("Open orders").locator("..").getByText("3", { exact: true }),
  ).toBeVisible();

  const attention = page.getByRole("region", {
    name: /needs attention/i,
  });
  await expect(attention).toBeVisible();

  const pendingRow = attention
    .getByRole("listitem")
    .filter({ hasText: "Visa consultation" });
  await expect(
    pendingRow.getByText("Awaiting confirmation", { exact: true }),
  ).toBeVisible();
  await expect(pendingRow.getByText("Pia Provider")).toBeVisible();
  await expect(pendingRow.getByText("Basic", { exact: true })).toBeVisible();
  await expect(pendingRow.getByText(/confirm or dispute by/i)).toBeVisible();
  await expect(pendingRow.getByText(/due soon/i)).toBeVisible();
  await expect(
    pendingRow.getByRole("link", { name: /review & confirm/i }),
  ).toHaveAttribute("href", "/dashboard/orders/ord_pending");

  const disputedRow = attention
    .getByRole("listitem")
    .filter({ hasText: "Contract review" });
  await expect(
    disputedRow.getByText("Disputed", { exact: true }),
  ).toBeVisible();
  await expect(disputedRow.getByText(/dispute status:/i)).toBeVisible();
  await expect(disputedRow.getByText(/in review/i)).toBeVisible();
  await expect(
    disputedRow.getByRole("link", { name: /view dispute/i }),
  ).toHaveAttribute("href", "/dashboard/disputes?order=ord_disputed");
  await expect(
    disputedRow.getByRole("link", { name: /^order details:/i }),
  ).toHaveAttribute("href", "/dashboard/orders/ord_disputed");

  const inProgress = page.getByRole("region", { name: /^in progress$/i });
  const relocationRow = inProgress
    .getByRole("listitem")
    .filter({ hasText: "Relocation package" });
  await expect(relocationRow.getByText("In progress")).toBeVisible();
  await expect(relocationRow.getByText("Pia Provider")).toBeVisible();
  await expect(relocationRow.getByText(/expected delivery by/i)).toBeVisible();
  await expect(
    relocationRow.getByRole("link", { name: /view details/i }),
  ).toHaveAttribute("href", "/dashboard/orders/ord_1");
  await expect(
    relocationRow.getByRole("link", { name: /message provider/i }),
  ).toHaveAttribute("href", "/dashboard/messages?order=ord_1");
  await expect(
    relocationRow.getByRole("link", { name: /order details/i }),
  ).toHaveCount(0);

  const closed = page.getByRole("region", { name: /completed & closed/i });
  await expect(closed).toBeVisible();

  const completedRow = closed
    .getByRole("listitem")
    .filter({ hasText: "Tax return help" });
  await expect(
    completedRow.getByText("Completed", { exact: true }),
  ).toBeVisible();
  await expect(completedRow).not.toContainText(/expected delivery by/i);
  await expect(completedRow).not.toContainText(/complete by/i);
  await expect(
    completedRow.getByRole("link", { name: /book again/i }),
  ).toHaveAttribute("href", "/service/srv_1");
  await expect(
    completedRow.getByRole("link", { name: /view details/i }),
  ).toHaveAttribute("href", "/dashboard/orders/ord_completed");
  await expect(
    completedRow.getByRole("link", { name: /message provider/i }),
  ).toHaveAttribute("href", "/dashboard/messages?order=ord_completed");

  const resolvedRow = closed
    .getByRole("listitem")
    .filter({ hasText: "Career coaching" });
  await expect(resolvedRow.getByText("Refunded")).toBeVisible();
  await expect(
    resolvedRow.getByText(/dispute resolved:\s*in your favour/i),
  ).toBeVisible();
  await expect(resolvedRow.getByText(/dispute status:/i)).toHaveCount(0);
  await expect(
    resolvedRow.getByRole("link", { name: /view dispute/i }),
  ).toHaveCount(0);
  await expect(
    resolvedRow.getByRole("link", { name: /view details/i }),
  ).toHaveAttribute("href", "/dashboard/orders/ord_resolved");
  await expect(
    resolvedRow.getByRole("link", { name: /message provider/i }),
  ).toHaveAttribute("href", "/dashboard/messages?order=ord_resolved");
  await expect(
    resolvedRow.getByRole("link", { name: /book again/i }),
  ).toHaveAttribute("href", "/service/srv_1");

  // Single-page lists render no empty pagination card and no sort footnote.
  await expect(
    page.getByRole("navigation", { name: /orders pagination/i }),
  ).toHaveCount(0);
  await expect(
    page.getByText(/orders are sorted newest first/i),
  ).toHaveCount(0);
  await expect(page.getByText(/^one-time$/i)).toHaveCount(0);

  const linkNames = await page
    .getByRole("main")
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("aria-label") || link.innerText.trim()),
    );
  expect(new Set(linkNames).size).toBe(linkNames.length);
});

test("client order filters sync to the URL and clear search and status together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboard/orders");
  await expect(page.getByText("5 orders", { exact: true })).toBeVisible();

  const statusSelect = page.getByLabel(/^status$/i);
  await expect(statusSelect.locator('option[value="pending_acceptance"]')).toHaveText(
    "Pending acceptance",
  );
  await expect(statusSelect.locator('option[value="active"]')).toHaveText(
    "In progress",
  );
  await expect(statusSelect.locator('option[value="pending_completion"]')).toHaveText(
    "Awaiting confirmation",
  );
  await expect(statusSelect.locator('option[value="completed"]')).toHaveText(
    "Completed",
  );
  await expect(statusSelect.locator('option[value="cancelled"]')).toHaveText(
    "Cancelled",
  );
  await expect(statusSelect.locator('option[value="refunded"]')).toHaveText(
    "Refunded",
  );

  const disputedRequest = page.waitForRequest(
    (request) =>
      request.url().includes("/order/client/getAll") &&
      request.url().includes("onlyDisputed=true"),
  );
  await page.getByRole("button", { name: /active dispute/i }).click();
  await disputedRequest;
  await expect(page).toHaveURL(/[?&]disputed=true/);
  await expect(
    page.getByRole("button", { name: /active dispute/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("1 matching order", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^contract review$/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^relocation package$/i }),
  ).toHaveCount(0);

  await page.reload();
  await expect(page).toHaveURL(/[?&]disputed=true/);
  await expect(
    page.getByText("1 matching order", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /active dispute/i }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page).not.toHaveURL(/disputed/);
  await expect(page.getByText("5 orders", { exact: true })).toBeVisible();

  await page.getByLabel(/search orders/i).fill("visa");
  await expect(page).toHaveURL(/[?&]q=visa/);
  await expect(
    page.getByText("1 matching order", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^visa consultation$/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /clear filters/i }),
  ).toBeVisible();

  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page).not.toHaveURL(/[?&]q=/);
  await expect(page.getByLabel(/search orders/i)).toHaveValue("");
  await expect(page.getByText("5 orders", { exact: true })).toBeVisible();

  await page.getByLabel(/^status$/i).selectOption("completed");
  await expect(page).toHaveURL(/[?&]status=completed/);
  await expect(
    page.getByText("1 matching order", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: /needs attention/i }),
  ).toHaveCount(0);

  await page.getByLabel(/service type/i).selectOption("timeline");
  await expect(page).toHaveURL(/[?&]status=completed/);
  await expect(page).toHaveURL(/[?&]type=timeline/);
  await expect(
    page.getByRole("heading", { name: /no orders match these filters/i }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /clear search and filters/i })
    .click();
  await expect(page).not.toHaveURL(/[?&](status|type)=/);
  await expect(page.getByText("5 orders", { exact: true })).toBeVisible();

  await page.goto("/dashboard/orders?page=99");
  await expect(page).toHaveURL(/\/dashboard\/orders$/);
  await expect(page.getByText("5 orders", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^relocation package$/i }),
  ).toBeVisible();
});

test("client orders collapse filters on small screens and keep orders above the fold", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/dashboard/orders");

  await expect(
    page.getByRole("heading", { name: "Your orders", level: 1 }),
  ).toBeVisible();
  await expect(page.locator("#client-orders-filters")).toBeHidden();

  const filtersButton = page.getByRole("button", { name: /^filters/i });
  await expect(filtersButton).toBeVisible();
  await expect(filtersButton).toHaveAttribute("aria-expanded", "false");
  const filterHeight = await filtersButton.evaluate(
    (element) => element.getBoundingClientRect().height,
  );
  expect(filterHeight).toBeGreaterThanOrEqual(44);

  // On small screens Refresh sits beside Filters in the summary row.
  const refreshButton = page.getByRole("button", { name: /refresh/i });
  await expect(refreshButton).toBeVisible();
  const refreshBox = await refreshButton.boundingBox();
  const filtersBox = await filtersButton.boundingBox();
  expect(refreshBox).not.toBeNull();
  expect(filtersBox).not.toBeNull();
  expect(refreshBox.width).toBeGreaterThanOrEqual(44);
  expect(refreshBox.height).toBeGreaterThanOrEqual(44);
  expect(Math.abs(refreshBox.y - filtersBox.y)).toBeLessThanOrEqual(12);

  const firstTitle = page.getByRole("link", {
    name: /^visa consultation$/i,
  });
  await expect(firstTitle).toBeVisible();
  const titleBox = await firstTitle.boundingBox();
  expect(titleBox).not.toBeNull();
  expect(titleBox.y).toBeLessThan(600);
  const titleHeight = await firstTitle.evaluate(
    (element) => element.getBoundingClientRect().height,
  );
  expect(titleHeight).toBeGreaterThanOrEqual(44);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await filtersButton.click();
  await expect(filtersButton).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#client-orders-filters")).toBeVisible();
  await expect(page.getByLabel(/search orders/i)).toBeVisible();
  await page.getByLabel(/search orders/i).fill("visa");
  await expect(
    page.getByText("1 matching order", { exact: true }),
  ).toBeVisible();
  await expect(
    filtersButton,
  ).toContainText("Filters · 1");
});

test("client orders show global group totals across pages", async ({
  page,
}) => {
  const createdAt = new Date().toISOString();
  const futureDeadline = new Date(
    Date.now() + 5 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const reviewDeadline = new Date(
    Date.now() + 12 * 60 * 60 * 1000,
  ).toISOString();
  const baseOrder = {
    serviceId: "srv_1",
    serviceType: "oneTime",
    relatedId: "var_1",
    relatedLabel: "Basic",
    amount: 49,
    currency: "eur",
    createdAt,
    updatedAt: createdAt,
    dueAt: futureDeadline,
    client: null,
    provider: { name: "Pia Provider", image: null, isVerified: true },
    dispute: null,
  };
  const orders = [
    // 22 attention orders (pending completion) fill page 1 and spill to page 2.
    ...Array.from({ length: 22 }, (_, index) => ({
      ...baseOrder,
      orderId: `ord_att_${index + 1}`,
      serviceTitle: `Pending order ${index + 1}`,
      status: "pending_completion",
      reviewEndsAt: reviewDeadline,
    })),
    // 2 in-progress orders (no overdue/soon deadline).
    ...Array.from({ length: 2 }, (_, index) => ({
      ...baseOrder,
      orderId: `ord_prog_${index + 1}`,
      serviceTitle: `Active order ${index + 1}`,
      status: "active",
    })),
    // 1 closed order.
    {
      ...baseOrder,
      orderId: "ord_closed_1",
      serviceTitle: "Closed order 1",
      status: "completed",
    },
  ];

  await page.route("**/api/order/client/getAll**", async (route) => {
    const requestUrl = new URL(route.request().url());
    const pageNumber = Math.max(
      Number(requestUrl.searchParams.get("page")) || 1,
      1,
    );
    const limit = Math.max(
      Number(requestUrl.searchParams.get("limit")) || 20,
      1,
    );
    const totalPages = Math.ceil(orders.length / limit);
    const safePage = Math.min(pageNumber, totalPages);
    const start = (safePage - 1) * limit;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: orders.slice(start, start + limit),
        meta: {
          page: safePage,
          limit,
          total: orders.length,
          totalPages,
          groupCounts: { attention: 22, inProgress: 2, closed: 1 },
        },
      }),
    });
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboard/orders");

  await expect(page.getByText("25 orders", { exact: true })).toBeVisible();

  // Page 1 holds 20 attention rows, but the badge shows the global total (22).
  const attention = page.getByRole("region", { name: /needs attention/i });
  await expect(attention).toBeVisible();
  await expect(attention.getByRole("listitem")).toHaveCount(20);
  await expect(attention.locator("h2 + span")).toHaveText("22");
  await expect(
    page.getByRole("region", { name: /^in progress$/i }),
  ).toHaveCount(0);

  // Page 2 has 2 attention rows, 2 in-progress rows and 1 closed row, while
  // every group badge still reports the global filtered total.
  const pagination = page.getByRole("navigation", {
    name: /orders pagination/i,
  });
  await pagination.getByRole("button", { name: /next/i }).click();
  await expect(page).toHaveURL(/[?&]page=2/);
  await expect(
    page.getByRole("link", { name: /^pending order 21$/i }),
  ).toBeVisible();

  const page2Attention = page.getByRole("region", {
    name: /needs attention/i,
  });
  await expect(page2Attention.getByRole("listitem")).toHaveCount(2);
  await expect(page2Attention.locator("h2 + span")).toHaveText("22");

  const inProgress = page.getByRole("region", { name: /^in progress$/i });
  await expect(inProgress).toBeVisible();
  await expect(inProgress.getByRole("listitem")).toHaveCount(2);
  await expect(inProgress.locator("h2 + span")).toHaveText("2");

  const closed = page.getByRole("region", {
    name: /completed & closed/i,
  });
  await expect(closed).toBeVisible();
  await expect(closed.getByRole("listitem")).toHaveCount(1);
  await expect(closed.locator("h2 + span")).toHaveText("1");
});
