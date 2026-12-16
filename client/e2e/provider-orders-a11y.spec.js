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

test("orders show one primary action and keep decline/cancel in the overflow menu", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const rows = [
    row("ord_pending", "pending_acceptance", { acceptanceDeadline: "2027-01-01T10:00:00.000Z" }),
    row("ord_active", "active"),
    row("ord_done", "completed"),
  ];
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, {
      data: rows,
      meta: { page: 1, totalPages: 1, total: rows.length, counts: { all: 3, active: 1, pending: 1, delivered: 0, completed: 1, disputed: 0, cancelled: 0, refunded: 0 } },
    }),
  );
  await page.goto("/dashboard/orders");
  const rowFor = (id) => page.locator("tbody tr").filter({ hasText: `${id} service` });
  await expect(rowFor("ord_pending").getByRole("button", { name: /^accept order$/i })).toBeVisible();
  await expect(rowFor("ord_pending").getByRole("button", { name: /^decline$/i })).toHaveCount(0);
  await rowFor("ord_pending").getByRole("button", { name: /more actions #ord_pending/i }).click();
  await expect(page.getByRole("menuitem", { name: /^decline$/i })).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(rowFor("ord_active").getByRole("button", { name: /^deliver$/i })).toBeVisible();
  await expect(rowFor("ord_active").getByRole("button", { name: /^cancel order$/i })).toHaveCount(0);
  await rowFor("ord_active").getByRole("button", { name: /more actions #ord_active/i }).click();
  await page.getByRole("menuitem", { name: /^cancel order$/i }).click();
  await expect(page.getByRole("dialog", { name: /cancel this order\?/i })).toBeVisible();
});

test("orders mobile page keeps cards, sorting and filters inside 390px", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await auditProviderPage(page, "/dashboard/orders", { heading: /^orders$/i });
  const sort = page.getByRole("combobox", { name: /sort orders/i });
  await expect(sort).toBeVisible();
  await expect(page.getByPlaceholder(/search client, service or order/i)).toBeVisible();
  await expect(page.locator("table:visible")).toHaveCount(0);
});
