import { test, expect } from "@playwright/test";
import { installApiMocks, financeSummary, settings } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

test("disabled withdrawal explains the minimum locally and links rules", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/payouts/provider/summary", (route) =>
    json(route, { ...financeSummary, available: 34.34, escrow: 0 }),
  );
  await page.route("**/api/settings/provider", (route) =>
    route.request().method() === "GET"
      ? json(route, {
          ...settings,
          payoutMethod: {
            bank: "Test Bank",
            iban: "DE89370400440532013000",
            holder: "Pia Provider",
          },
        })
      : route.fallback(),
  );
  await page.goto("/dashboard/finance");
  const withdraw = page.getByRole("button", { name: /withdraw funds/i });
  await expect(withdraw).toBeDisabled();
  await expect(withdraw).toHaveAttribute("aria-describedby", "withdraw-disabled-reason");
  const reason = page.locator("#withdraw-disabled-reason");
  await expect(reason).toContainText(/minimum withdrawal €50/i);
  await expect(reason).toContainText(/15,66\s*€/);
  await expect(reason.getByRole("link", { name: /withdrawal rules/i })).toBeVisible();
});

test("finance mobile breakdown stacks without clipping and keeps no wallet wall", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/settings/provider", (route) =>
    route.request().method() === "GET"
      ? json(route, { ...settings, payoutMethod: { bank: "Test Bank", iban: "DE89370400440532013000", holder: "Pia Provider" } })
      : route.fallback(),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await auditProviderPage(page, "/dashboard/finance", { heading: /finance/i });
  await expect(page.getByRole("heading", { name: /earnings & payouts/i })).toHaveCount(0);
  await expect(page.getByText(/^Orders by state$/i)).toBeVisible();
  await expect(page.getByText("Net to you").first()).toBeVisible();
  await page.goto("/dashboard/finance");
  await expect(page.locator(".ga-grid-4").first().locator(".ga-card")).toHaveCount(4);
});
