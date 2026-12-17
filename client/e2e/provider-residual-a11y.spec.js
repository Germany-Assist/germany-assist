import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

test("residual provider routes pass the type, target, overflow and copy audit", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "/dashboard/disputes",
    "/dashboard/team",
    "/dashboard/profile",
    "/dashboard/guide",
    "/dashboard/messages",
    "/dashboard/services/new",
  ]) {
    await auditProviderPage(page, path);
  }
});

test("provider guide navigation has 44px TOC targets and admin docs stay reachable", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/guide");
  await expect(page.getByRole("heading", { level: 1, name: /provider operations/i })).toBeVisible();
  const tocLink = page.locator('nav[aria-label="Guide sections"] a').first();
  await expect(tocLink).toBeVisible();
  const box = await tocLink.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  const topbarTitle = (await page.locator("header .tb-title").innerText()).trim();
  expect(topbarTitle).not.toMatch(/provider operations/i);
  await expect(page.locator("header .tb-title")).toBeVisible();
});


test("Arabic dashboard tooltip stays inside a 390px viewport", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.addInitScript(() => localStorage.setItem("ga_language", "ar"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.locator(".ga-action-tip__trigger").click();
  const tooltip = page.locator("#ga-action-needed-tip");
  await expect(tooltip).toBeVisible();
  const box = await tooltip.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
});
