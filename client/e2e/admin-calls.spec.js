import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "admin" });
});

test("admin can review calls and play a stored recording", async ({ page }) => {
  await page.goto("/dashboard/calls");

  await expect(
    page.getByRole("heading", { name: /^call recordings$/i }).first(),
  ).toBeVisible();
  await expect(page.getByText("Carla Client").first()).toBeVisible();
  await expect(page.getByText("Pia Provider").first()).toBeVisible();
  await expect(page.getByText("2:34").first()).toBeVisible();

  await page.getByRole("button", { name: /play/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("audio")).toBeVisible();
});

test("calls page is reachable from the admin sidebar and fits 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/dashboard/calls");

  await expect(
    page.getByRole("link", { name: /^calls$/i }).first(),
  ).toBeVisible();

  await page.setViewportSize({ width: 320, height: 760 });
  await expectNoHorizontalScroll(page);
});
