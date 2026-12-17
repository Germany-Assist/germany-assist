import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

const json = (route, body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
const row = (id, status, extra = {}) => ({
  orderId: id,
  serviceId: "srv_1",
  serviceTitle: `${id} service`,
  serviceType: "oneTime",
  relatedId: "var_1",
  amount: 49,
  currency: "eur",
  status,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  client: { id: "u1", name: "Carla Client", email: "carla@example.com" },
  dispute: null,
  ...extra,
});

test("orders show one primary action, three controls max and an accessible overflow menu", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const future = "2027-01-01T10:00:00.000Z";
  const rows = [
    row("ord_pending", "pending_acceptance", {
      acceptanceDeadline: future,
      dueAt: future,
    }),
    row("ord_active", "active", { dueAt: future }),
    row("ord_done", "completed", { dueAt: future }),
  ];
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, {
      data: rows,
      meta: {
        page: 1,
        totalPages: 1,
        total: rows.length,
        views: { all: 3, needsAction: 1, inProgress: 1, completed: 1, closed: 0 },
        counts: { all: 3, active: 1, pending: 1, delivered: 0, completed: 1, disputed: 0, cancelled: 0, refunded: 0 },
      },
    }),
  );
  await page.goto("/dashboard/orders");

  await expect(page.getByRole("button", { name: /^all \(3\)$/i })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /^needs action \(1\)$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^in progress \(1\)$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^completed \(1\)$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^closed \(0\)$/i })).toBeVisible();

  const rowFor = (id) => page.locator(`tbody tr[data-order-id="${id}"]`);
  const pending = rowFor("ord_pending");
  await expect(pending.getByRole("button", { name: /^accept order$/i })).toBeVisible();
  await expect(pending.getByRole("button", { name: /^decline$/i })).toHaveCount(0);
  await expect(pending).toContainText(/accept by/i);
  await expect(pending).not.toContainText(/complete by/i);
  await expect(pending.getByRole("link", { name: /^#ord_pending$/i })).toHaveCount(0);
  expect(await pending.locator("button, a[href]").count()).toBeLessThanOrEqual(3);
  const detailsLink = pending.getByRole("link", { name: /details #ord_pending/i });
  await expect(detailsLink).toHaveAttribute("href", "/dashboard/orders/ord_pending");
  const detailsBox = await detailsLink.boundingBox();
  expect(detailsBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);

  const pendingTrigger = pending.getByRole("button", { name: /more actions #ord_pending/i });
  const triggerBox = await pendingTrigger.boundingBox();
  expect(triggerBox?.width ?? 0).toBeGreaterThanOrEqual(43.5);
  expect(triggerBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);

  await pendingTrigger.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: /more actions/i });
  await expect(menu).toBeVisible();
  const declineItem = page.getByRole("menuitem", { name: /^decline$/i });
  const messageItem = page.getByRole("menuitem", { name: /^message client$/i });
  await expect(declineItem).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(messageItem).toBeFocused();
  await expect(messageItem).toHaveAttribute("href", "/dashboard/messages?order=ord_pending");
  await page.keyboard.press("Home");
  await expect(declineItem).toBeFocused();
  await page.keyboard.press("End");
  await expect(messageItem).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(declineItem).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(pendingTrigger).toBeFocused();

  await pendingTrigger.click();
  await expect(menu).toBeVisible();
  await page.getByRole("heading", { level: 1, name: /^orders$/i }).click();
  await expect(menu).toHaveCount(0);

  const active = rowFor("ord_active");
  await expect(active.getByRole("button", { name: /^deliver$/i })).toBeVisible();
  await expect(active).toContainText(/complete by/i);
  await expect(active.getByRole("button", { name: /^cancel order$/i })).toHaveCount(0);
  expect(await active.locator("button, a[href]").count()).toBeLessThanOrEqual(3);
  const activeTrigger = active.getByRole("button", { name: /more actions #ord_active/i });
  await activeTrigger.click();
  await page.getByRole("menuitem", { name: /^cancel order$/i }).click();
  const dialog = page.getByRole("dialog", { name: /cancel this order\?/i });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /keep order/i }).click();
  await expect(dialog).toHaveCount(0);
  await expect(activeTrigger).toBeFocused();

  const done = rowFor("ord_done");
  await expect(done).not.toContainText(/complete by/i);
  expect(await done.locator("button, a[href]").count()).toBeLessThanOrEqual(3);
});

test("orders table has caption, scoped headers, a labelled scroll region and numeric alignment", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/orders");

  const table = page.locator("table:visible");
  await expect(table).toHaveCount(1);
  await expect(table.locator("caption")).toHaveText(/orders/i);
  const headers = table.locator("thead th");
  await expect(headers).toHaveCount(7);
  for (let index = 0; index < 7; index += 1) {
    await expect(headers.nth(index)).toHaveAttribute("scope", "col");
  }
  const region = page.locator('[role="region"][aria-label="Orders"]');
  await expect(region).toBeVisible();
  await expect(region).toHaveAttribute("tabindex", "0");

  const amountHeader = table.getByRole("columnheader", { name: /amount/i });
  const headerAlign = await amountHeader.evaluate((el) => getComputedStyle(el).textAlign);
  expect(["end", "right"]).toContain(headerAlign);
  const amountCell = table.locator("tbody tr").first().locator("td").nth(4);
  const amountStyle = await amountCell.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      align: style.textAlign,
      numeric: style.fontVariantNumeric,
      size: parseFloat(style.fontSize),
    };
  });
  expect(["end", "right"]).toContain(amountStyle.align);
  expect(amountStyle.numeric).toContain("tabular-nums");
  expect(amountStyle.size).toBeGreaterThanOrEqual(12);

  const serviceCell = table.locator("tbody tr").first().locator("td").first();
  const serviceSize = await serviceCell
    .locator("div")
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(serviceSize).toBeGreaterThanOrEqual(13);
  expect(await table.locator("tbody tr").first().getByRole("link", { name: /^#ord_1$/i }).count()).toBe(0);
});

test("orders mobile page keeps cards, compact view select and 44px actions inside 390px", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await auditProviderPage(page, "/dashboard/orders", { heading: /^orders$/i });
  const viewSelect = page.getByRole("combobox", { name: /search orders|filter orders/i });
  await expect(viewSelect).toBeVisible();
  const viewOptions = await viewSelect.locator("option").evaluateAll((options) =>
    options.map((option) => option.value),
  );
  expect(viewOptions).toEqual(["all", "needs_action", "in_progress", "completed", "closed"]);
  await expect(page.locator(".ga-status-tabs")).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: /sort orders/i })).toBeVisible();
  await expect(page.getByRole("combobox", { name: /service type/i })).toBeVisible();
  await expect(page.getByPlaceholder(/search client, service or order/i)).toBeVisible();
  await expect(page.locator("table:visible")).toHaveCount(0);
  const activeCard = page.locator('[data-order-id="ord_1"]:visible');
  await expect(activeCard).toContainText(/complete by/i);
  await expect(
    page.locator('[data-order-id="ord_2"]:visible'),
  ).not.toContainText(/complete by/i);
  await expect(
    page.locator('[data-order-id="ord_3"]:visible'),
  ).not.toContainText(/complete by/i);
  await expect(activeCard.getByRole("link", { name: /^#ord_1$/i })).toHaveCount(0);
  expect(await activeCard.locator("button, a[href]").count()).toBeLessThanOrEqual(3);
  const detailsLink = activeCard.getByRole("link", { name: /details #ord_1/i });
  const detailsBox = await detailsLink.boundingBox();
  expect(detailsBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);
  const moreTrigger = activeCard.getByRole("button", { name: /more actions #ord_1/i });
  const moreBox = await moreTrigger.boundingBox();
  expect(moreBox?.width ?? 0).toBeGreaterThanOrEqual(43.5);
  expect(moreBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);

  await viewSelect.selectOption("closed");
  await expect(page).toHaveURL(/[?&]view=closed/);
});
