import { test, expect } from "@playwright/test";
import { installApiMocks, providerProfile, providerRepProfile } from "./support/mocks.js";

const json = (route, body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

test("desktop shell has one instance of each chrome control and real initials", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const lena = { ...providerProfile, firstName: "Lena", lastName: "Schneider", name: "" };
  await page.route("**/api/auth/profile**", (route) => json(route, lena));
  await page.goto("/dashboard");
  await expect(page.locator("h1")).toBeVisible();

  await expect(page.locator("#ga-portal-sidebar [data-theme-toggle='true']")).toHaveCount(1);
  await expect(page.locator("header [data-theme-toggle='true']")).toHaveCount(0);
  await expect(page.locator("#ga-portal-sidebar select[aria-label='Language']")).toHaveCount(1);
  await expect(page.locator("header select[aria-label='Language']")).toHaveCount(0);
  await expect(page.locator("header").getByRole("link", { name: /^home$/i })).toHaveCount(0);
  await expect(page.locator("#ga-portal-sidebar").getByRole("link", { name: /^home$/i })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /open notifications/i })).toHaveCount(1);
  await expect(page.locator("#ga-portal-sidebar").getByRole("link", { name: /help & guide/i })).toBeVisible();
  await expect(page.locator("#ga-portal-sidebar").getByRole("button", { name: /log out/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /open account menu/i })).toContainText("LS");
});

test("provider representative initials come from first and last name", async ({ page }) => {
  await installApiMocks(page, { role: "provider_rep" });
  await page.route("**/api/auth/profile**", (route) => json(route, providerRepProfile));
  await page.goto("/dashboard");
  await expect(page.getByRole("button", { name: /open account menu/i })).toContainText("JR");
});

test("closed mobile drawer is inert and opening traps focus, Escape restores it", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await expect(page.locator("h1")).toBeVisible();

  const sidebar = page.locator("#ga-portal-sidebar");
  await expect(sidebar).toHaveAttribute("aria-hidden", "true");
  expect(await sidebar.evaluate((el) => el.inert)).toBe(true);

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const insideClosed = await page.evaluate(() => {
    const aside = document.querySelector("#ga-portal-sidebar");
    return Boolean(aside?.contains(document.activeElement));
  });
  expect(insideClosed).toBe(false);

  const trigger = page.getByRole("button", { name: /open navigation menu/i });
  await trigger.click();
  await expect(sidebar).toHaveAttribute("aria-hidden", /false|^$/).catch(async () => {
    await expect(sidebar).not.toHaveAttribute("aria-hidden", "true");
  });
  const close = page.locator("#ga-portal-sidebar").getByRole("button", { name: /close navigation menu/i });
  await expect(close).toBeFocused();
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press("Tab");
    expect(await sidebar.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});
