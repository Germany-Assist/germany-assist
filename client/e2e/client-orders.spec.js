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
  await expect(page.getByText("5 orders · Priority first")).toBeVisible();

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
    pendingRow.getByText("Awaiting your confirmation"),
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
  await expect(disputedRow.getByText("In progress")).toBeVisible();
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
  await expect(page.getByText("5 orders · Priority first")).toBeVisible();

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
  await expect(page.getByText("1 matching order · Priority first")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^contract review$/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^relocation package$/i }),
  ).toHaveCount(0);

  await page.reload();
  await expect(page).toHaveURL(/[?&]disputed=true/);
  await expect(page.getByText("1 matching order · Priority first")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /active dispute/i }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page).not.toHaveURL(/disputed/);
  await expect(page.getByText("5 orders · Priority first")).toBeVisible();

  await page.getByLabel(/search orders/i).fill("visa");
  await expect(page).toHaveURL(/[?&]q=visa/);
  await expect(page.getByText("1 matching order · Priority first")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^visa consultation$/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /clear filters/i }),
  ).toBeVisible();

  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page).not.toHaveURL(/[?&]q=/);
  await expect(page.getByLabel(/search orders/i)).toHaveValue("");
  await expect(page.getByText("5 orders · Priority first")).toBeVisible();

  await page.getByLabel(/^status$/i).selectOption("completed");
  await expect(page).toHaveURL(/[?&]status=completed/);
  await expect(page.getByText("1 matching order · Priority first")).toBeVisible();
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
  await expect(page.getByText("5 orders · Priority first")).toBeVisible();

  await page.goto("/dashboard/orders?page=99");
  await expect(page).toHaveURL(/\/dashboard\/orders$/);
  await expect(page.getByText("5 orders · Priority first")).toBeVisible();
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
  await expect(page.getByText("1 matching order · Priority first")).toBeVisible();
  await expect(
    filtersButton,
  ).toContainText("Filters · 1");
});
