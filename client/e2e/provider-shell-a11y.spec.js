import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  providerProfile,
  providerRepProfile,
} from "./support/mocks.js";
import { expectActiveNavVisible } from "./support/providerAudit.js";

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

test("topbar shows workspace identity instead of duplicating the page heading", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const lena = { ...providerProfile, firstName: "Lena", lastName: "Schneider", name: "" };
  await page.route("**/api/auth/profile**", (route) => json(route, lena));

  for (const path of ["/dashboard", "/dashboard/orders", "/dashboard/settings"]) {
    await page.goto(path);
    const heading = page.locator("h1").first();
    await expect(heading).toBeVisible();
    const headingText = (await heading.innerText()).trim();
    const identity = page.locator("header .tb-title");
    await expect(identity).toHaveText("Pia Provider");
    expect(headingText).not.toBe("Pia Provider");
    await expect(identity).not.toHaveText(headingText);
  }
});

test("topbar identity falls back to the profile display name when the provider name is empty", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  const fallbackProfile = {
    ...providerProfile,
    firstName: "Lena",
    lastName: "Schneider",
    name: "",
    providerAccess: {
      ...providerProfile.providerAccess,
      provider: { ...providerProfile.providerAccess.provider, name: "" },
    },
  };
  await page.route("**/api/auth/profile**", (route) => json(route, fallbackProfile));
  await page.goto("/dashboard/orders");
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.locator("header .tb-title")).toBeVisible();
  await expect(page.locator("header .tb-title")).toHaveText("Lena Schneider");
});

test("provider topbar keeps the shared account menu unchanged", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard");
  const trigger = page.getByRole("button", { name: /open account menu/i });
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
  await trigger.click();
  const menu = page.getByRole("menu", { name: /account menu/i });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem")).toHaveCount(4);
  await expect(menu.getByRole("menuitem", { name: /^profile$/i })).toHaveAttribute("href", "/dashboard/profile");
  await expect(menu.getByRole("menuitem", { name: /^dashboard$/i })).toHaveAttribute("href", "/dashboard");
  await expect(menu.getByRole("menuitem", { name: /^home$/i })).toHaveAttribute("href", "/");
  await expect(menu.getByRole("menuitem", { name: /^sign out$/i })).toBeVisible();
});

test("active sidebar row stays fully visible at 1440x900 and 1280x720", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
  ]) {
    await page.setViewportSize(viewport);
    for (const path of ["/dashboard/verification", "/dashboard/settings"]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expectActiveNavVisible(page);
    }

    const nav = page.locator("#ga-portal-sidebar nav");
    await expect(nav).not.toHaveClass(/no-scrollbar/);

    // The guide row lives only in the sidebar footer, never duplicated in the nav.
    await page.goto("/dashboard/guide");
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("#ga-portal-sidebar nav a[href='/dashboard/guide']")).toHaveCount(0);
    const guideLinks = page.locator("#ga-portal-sidebar a[href='/dashboard/guide']");
    await expect(guideLinks).toHaveCount(1);
    const helpLink = guideLinks.first();
    await expect(helpLink).toBeVisible();
    await expect(helpLink).toHaveAttribute("aria-current", "page");
    const visibleInSidebar = await helpLink.evaluate((el) => {
      const aside = el.closest("aside");
      if (!aside) return false;
      const rect = el.getBoundingClientRect();
      const asideRect = aside.getBoundingClientRect();
      return (
        rect.top >= asideRect.top &&
        rect.bottom <= asideRect.bottom &&
        rect.height >= 43.5
      );
    });
    expect(visibleInSidebar).toBe(true);
  }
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
