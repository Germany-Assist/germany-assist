import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

test("services list and workspace agree on page names and shared controls", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/services", { heading: /my services/i });
  await expect(page.locator("h1")).toHaveText(/my services/i);
  await expect(page.locator(".tb-title")).toHaveText(/my services/i);
  await expect(page.getByRole("search", { name: /filter services/i })).toBeVisible();
  await page.goto("/dashboard/services/srv_1");
  await expect(page.locator("h1")).toBeVisible();
  const h1 = (await page.locator("h1").innerText()).trim();
  await expect(page.locator(".tb-title")).toHaveText(h1);
  await auditProviderPage(page, "/dashboard/services/srv_1");
});
