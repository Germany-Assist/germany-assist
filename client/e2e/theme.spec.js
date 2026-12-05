import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
});

test("light/dark switch persists across reloads and routes", async ({ page }) => {
  await page.goto("/");

  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);

  const toDark = page
    .getByRole("button", { name: /switch to dark mode/i })
    .first();
  await expect(toDark).toBeVisible();
  await toDark.click();

  await expect(html).toHaveClass(/dark/);
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("button", { name: /switch to light mode/i }).first(),
  ).toBeVisible();

  const darkBackground = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  expect(darkBackground).not.toBe("rgb(255, 255, 255)");

  await page.reload();
  await expect(html).toHaveClass(/dark/);
  expect(await page.evaluate(() => localStorage.getItem("ga_theme"))).toBe(
    "dark",
  );

  await page.goto("/services");
  await expect(html).toHaveClass(/dark/);

  await page
    .getByRole("button", { name: /switch to light mode/i })
    .first()
    .click();
  await expect(html).not.toHaveClass(/dark/);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    ),
  ).toBe("rgb(255, 255, 255)");
  expect(await page.evaluate(() => localStorage.getItem("ga_theme"))).toBe(
    "light",
  );
});

test.describe("system preference", () => {
  test.use({ colorScheme: "dark" });

  test("follows the operating system when no choice is stored", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.removeItem("ga_theme");
      } catch {
        // Storage can be unavailable.
      }
    });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});
