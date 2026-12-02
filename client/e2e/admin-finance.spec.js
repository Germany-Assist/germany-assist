import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "admin" });
});

test("admin approves a provider withdrawal", async ({ page }) => {
  await page.goto("/dashboard/withdrawals");

  await expect(
    page.getByRole("heading", { name: /^withdrawals$/i }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: /^approve$/i }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^approve$/i }).click();
  await expect(page.getByText(/withdrawal approved/i)).toBeVisible();
});

test("admin resolves a dispute and sees the refund reference", async ({ page }) => {
  await page.goto("/dashboard/disputes");

  await expect(
    page.getByRole("heading", { name: /^disputes$/i }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: /^resolve$/i }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /confirm resolution/i }).click();
  await expect(page.getByText(/refund re_test_123 created/i)).toBeVisible();
});
