import { test, expect } from "@playwright/test";
import { installApiMocks, financeSummary } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

const json = (route, body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

test("dashboard shows the full action-needed queue and removes duplicate panels", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/payouts/provider/summary", (route) => json(route, { ...financeSummary, openDisputes: 2 }));
  const orders = Array.from({ length: 7 }, (_, i) => ({
    orderId: `ord_${i}`,
    serviceId: "srv_1",
    serviceTitle: `Action order ${i} with a long descriptive title`,
    serviceType: "oneTime",
    relatedId: "var_1",
    amount: 49,
    currency: "eur",
    status: i === 0 ? "pending_acceptance" : "active",
    acceptanceDeadline: "2027-01-01T10:00:00.000Z",
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    client: { id: "u1", name: "Carla Client", email: "carla@example.com" },
    dispute: null,
  }));
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, { data: orders, meta: { page: 1, totalPages: 1, total: orders.length } }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard", { heading: /welcome back, pia/i });
  for (let i = 0; i < 7; i += 1) {
    await expect(page.getByText(`Action order ${i} with a long descriptive title`)).toBeVisible();
  }
  await expect(page.getByText(/orders needing attention: 7/i)).toBeVisible();
  const eventsCard = page.locator(".ga-card").filter({ has: page.getByRole("heading", { name: /^events$/i }) });
  await expect(eventsCard.getByText(/disputes under review/i)).toHaveCount(0);
  await expect(page.getByText(/open disputes under review: 2/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: /quick actions/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /your listings/i })).toHaveCount(0);
});
