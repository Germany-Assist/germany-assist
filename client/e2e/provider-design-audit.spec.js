import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import {
  expectBannedCopyAbsent,
  expectNoHorizontalOverflow,
  expectOneH1,
  expectReadableText,
  expectTargetFloor,
} from "./support/providerAudit.js";

const ROUTES = [
  "/dashboard",
  "/dashboard/getting-started",
  "/dashboard/messages",
  "/dashboard/notifications",
  "/dashboard/orders",
  "/dashboard/orders/ord_1",
  "/dashboard/services",
  "/dashboard/services/srv_1",
  "/dashboard/services/new",
  "/dashboard/disputes",
  "/dashboard/events",
  "/dashboard/finance",
  "/dashboard/team",
  "/dashboard/profile",
  "/dashboard/verification",
  "/dashboard/settings",
  "/dashboard/guide",
];

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
]) {
  test(`provider portal audit passes all routes at ${viewport.name}`, async ({ page }) => {
    await installApiMocks(page, { role: "provider" });
    await page.setViewportSize(viewport);
    for (const path of ROUTES) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expectOneH1(page);
      await expectNoHorizontalOverflow(page);
      await expectReadableText(page);
      await expectTargetFloor(page);
      await expectBannedCopyAbsent(page);
    }
  });
}

test("provider portal fits 320px across primary routes", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 320, height: 720 });
  for (const path of [
    "/dashboard",
    "/dashboard/getting-started",
    "/dashboard/orders",
    "/dashboard/finance",
    "/dashboard/services",
    "/dashboard/events",
    "/dashboard/notifications",
    "/dashboard/settings",
    "/dashboard/verification",
    "/dashboard/guide",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});


test("Arabic RTL stays inside 320px across primary provider routes", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.addInitScript(() => localStorage.setItem("ga_language", "ar"));
  await page.setViewportSize({ width: 320, height: 720 });
  for (const path of [
    "/dashboard",
    "/dashboard/getting-started",
    "/dashboard/orders",
    "/dashboard/finance",
    "/dashboard/services",
    "/dashboard/events",
    "/dashboard/notifications",
    "/dashboard/settings",
    "/dashboard/verification",
    "/dashboard/guide",
  ]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});
