import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

async function assertNoOverflow(page, path, role) {
  await installApiMocks(page, { role });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(path);
  await page.waitForLoadState("domcontentloaded");
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(500);
  await expect(page.locator("body")).toBeVisible();
  await expectNoHorizontalScroll(page);
}

test("guest public pages do not scroll sideways at 320px", async ({ page }) => {
  await assertNoOverflow(page, "/", "guest");
  await assertNoOverflow(page, "/services", "guest");
  await assertNoOverflow(page, "/signin", "guest");
  await assertNoOverflow(page, "/signup", "guest");
  await assertNoOverflow(page, "/forgot-password", "guest");
  await assertNoOverflow(page, "/legal/terms", "guest");
  await assertNoOverflow(page, "/service/srv_1", "guest");
});

test("client dashboard does not scroll sideways at 320px", async ({ page }) => {
  await assertNoOverflow(page, "/dashboard", "client");
  await assertNoOverflow(page, "/dashboard/orders", "client");
});

test("provider portal does not scroll sideways at 320px", async ({ page }) => {
  await assertNoOverflow(page, "/dashboard", "provider");
  await assertNoOverflow(page, "/dashboard/finance", "provider");
  await assertNoOverflow(page, "/dashboard/services/srv_1", "provider");
});
