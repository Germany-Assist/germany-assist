import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";
const clickProviderHome = async (page) => {
  await expect(page.locator("main h1").first()).toBeVisible();
  const menu = page.getByRole("button", { name: /open navigation menu/i });
  if (await menu.isVisible().catch(() => false)) await menu.click();
  const home = page.locator('#ga-portal-sidebar a[href="/"]').first();
  await expect(home).toBeVisible();
  await home.click();
};


const accountTrigger = (page) =>
  page.locator('button[aria-haspopup="menu"]').first();

const DASHBOARD_ROLES = [
  { actor: "client", role: "client" },
  { actor: "admin", role: "admin" },
  { actor: "super_admin", role: "super_admin" },
  { actor: "service_provider_root", role: "provider" },
  { actor: "service_provider_rep", role: "provider_rep" },
];

async function openAccountMenu(page) {
  const trigger = page.getByRole("button", { name: /open account menu/i });
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
  await trigger.click();
  const menu = page.getByRole("menu", { name: /account menu/i });
  await expect(menu).toBeVisible();
  return menu;
}

async function expectAccountMenuItems(menu) {
  const profileItem = menu.getByRole("menuitem", { name: /^profile$/i });
  const dashboardItem = menu.getByRole("menuitem", { name: /^dashboard$/i });
  const homeItem = menu.getByRole("menuitem", { name: /^home$/i });
  const signOutItem = menu.getByRole("menuitem", { name: /^sign out$/i });

  await expect(menu.getByRole("menuitem")).toHaveCount(4);
  await expect(profileItem).toBeVisible();
  await expect(profileItem).toHaveAttribute("href", "/dashboard/profile");
  await expect(dashboardItem).toBeVisible();
  await expect(dashboardItem).toHaveAttribute("href", "/dashboard");
  await expect(homeItem).toBeVisible();
  await expect(homeItem).toHaveAttribute("href", "/");
  await expect(signOutItem).toBeVisible();
  return { profileItem, dashboardItem, homeItem, signOutItem };
}

test.describe("public account menu", () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page, { role: "client" });
  });

  test("signed-in client sees explicit account menu with expected actions", async ({
    page,
  }) => {
    await page.goto("/");

    const trigger = accountTrigger(page);
    await expect(trigger).toHaveAccessibleName(/open account menu/i);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(
      page.getByRole("link", { name: /^back to (profile|dashboard)$/i }),
    ).toHaveCount(0);

    const menu = await openAccountMenu(page);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    const profileItem = menu.getByRole("menuitem", { name: /^profile$/i });
    const dashboardItem = menu.getByRole("menuitem", {
      name: /^dashboard$/i,
    });
    const homeItem = menu.getByRole("menuitem", { name: /^home$/i });
    const signOutItem = menu.getByRole("menuitem", { name: /^sign out$/i });

    await expect(profileItem).toBeVisible();
    await expect(profileItem).toHaveAttribute("href", "/dashboard/profile");
    await expect(dashboardItem).toBeVisible();
    await expect(dashboardItem).toHaveAttribute("href", "/dashboard");
    await expect(homeItem).toBeVisible();
    await expect(homeItem).toHaveAttribute("href", "/");
    await expect(signOutItem).toBeVisible();
    await expect(profileItem).toBeFocused();
  });

  test("Escape closes the menu and returns focus to the trigger", async ({
    page,
  }) => {
    await page.goto("/");

    const menu = await openAccountMenu(page);
    await expect(menu).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(accountTrigger(page)).toBeFocused();
    await expect(accountTrigger(page)).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  test("keyboard arrows, Home and End move through menu items", async ({
    page,
  }) => {
    await page.goto("/");

    const menu = await openAccountMenu(page);
    const items = menu.getByRole("menuitem");
    await expect(items).toHaveCount(4);
    await expect(items.nth(0)).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(items.nth(3)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(items.nth(0)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(items.nth(3)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(items.nth(0)).toBeFocused();
  });

  test("clicking Profile navigates to /dashboard/profile", async ({ page }) => {
    await page.goto("/");

    const menu = await openAccountMenu(page);
    await menu.getByRole("menuitem", { name: /^profile$/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/profile$/);
  });

  test("outside click closes the menu", async ({ page }) => {
    await page.goto("/");

    const menu = await openAccountMenu(page);
    await expect(menu).toBeVisible();

    const viewport = page.viewportSize();
    await page.mouse.click(8, Math.round((viewport?.height || 720) * 0.75));
    await expect(menu).toBeHidden();
    await expect(accountTrigger(page)).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  test("account menu fits a 320px viewport without horizontal scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/");

    const menu = await openAccountMenu(page);
    await expect(menu).toBeVisible();
    await expectNoHorizontalScroll(page);

    const box = await menu.boundingBox();
    expect(box).not.toBeNull();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  });

  test("Sign out clears the session and returns to home", async ({ page }) => {
    await page.goto("/");

    const menu = await openAccountMenu(page);
    await menu.getByRole("menuitem", { name: /^sign out$/i }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.locator('button[aria-haspopup="menu"]'),
    ).toHaveCount(0);
  });
});

test.describe("provider account menu", () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page, { role: "provider" });
  });

  test("provider account menu opens the provider profile", async ({
    page,
  }) => {
    await page.goto("/");

    const menu = await openAccountMenu(page);
    const profileItem = menu.getByRole("menuitem", { name: /^profile$/i });
    await expect(profileItem).toHaveAttribute("href", "/dashboard/profile");

    await profileItem.click();
    await expect(page).toHaveURL(/\/dashboard\/profile$/);
    await expect(
      page.getByRole("heading", { name: /my profile/i }),
    ).toBeVisible();
  });
});

test.describe("dashboard account menu consistency", () => {
  for (const { actor, role } of DASHBOARD_ROLES) {
    test(`${actor} sees the same account menu on the public header and in the dashboard top bar`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await installApiMocks(page, { role });

      for (const path of ["/", "/dashboard"]) {
        await page.goto(path);
        await expect(page.locator("main h1").first()).toBeVisible();

        const trigger = page.locator('header button[aria-haspopup="menu"]');
        await expect(trigger).toHaveCount(1);
        await expect(trigger).toHaveAccessibleName(/open account menu/i);
        await expect(trigger).toHaveAttribute("aria-expanded", "false");

        await trigger.click();
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        const menu = page.getByRole("menu", { name: /account menu/i });
        await expect(menu).toBeVisible();
        const { profileItem } = await expectAccountMenuItems(menu);
        await expect(profileItem).toBeFocused();

        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
        await expect(trigger).toBeFocused();
      }
    });
  }

  test("dashboard account menu navigates to profile, dashboard and home", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });

    await page.goto("/dashboard");
    let menu = await openAccountMenu(page);
    await menu.getByRole("menuitem", { name: /^profile$/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/profile$/);

    await page.goto("/dashboard");
    menu = await openAccountMenu(page);
    await menu.getByRole("menuitem", { name: /^home$/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("main h1").first()).toBeVisible();

    await page.goto("/dashboard");
    menu = await openAccountMenu(page);
    await menu.getByRole("menuitem", { name: /^dashboard$/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("dashboard account menu signs out", async ({ page }) => {
    await installApiMocks(page, { role: "provider_rep" });
    await page.goto("/dashboard");
    await expect(page.locator("main h1").first()).toBeVisible();

    const menu = await openAccountMenu(page);
    await menu.getByRole("menuitem", { name: /^sign out$/i }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.locator('button[aria-haspopup="menu"]'),
    ).toHaveCount(0);
  });

  for (const role of ["provider", "client"]) {
    test(`${role} dashboard account menu fits 320px without horizontal scroll`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 720 });
      await installApiMocks(page, { role });
      await page.goto("/dashboard");
      await expect(page.locator("main h1").first()).toBeVisible();

      const trigger = page.locator('header button[aria-haspopup="menu"]');
      await expect(trigger).toBeVisible();
      await trigger.click();
      const menu = page.getByRole("menu", { name: /account menu/i });
      await expect(menu).toBeVisible();
      await expectNoHorizontalScroll(page);

      const box = await menu.boundingBox();
      expect(box).not.toBeNull();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    });
  }
});

test.describe("contextual return link on home", () => {
  // The portal Home links are owned by the dashboard-shell change and expose
  // the accessible name "Home" while passing state.from = current path.
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page, { role: "provider" });
  });

  test("portal Home from profile shows Back to profile and returns", async ({
    page,
  }) => {
    await page.goto("/dashboard/profile");
    await expect(
      page.getByRole("heading", { name: /my profile/i }),
    ).toBeVisible();

    await clickProviderHome(page);

    await expect(page).toHaveURL(/\/$/);
    const backLink = page.getByRole("link", { name: /back to profile/i });
    await expect(backLink).toBeVisible();
    await expect(backLink).toHaveAttribute("href", "/dashboard/profile");
    await expectNoHorizontalScroll(page);

    await backLink.click();
    await expect(page).toHaveURL(/\/dashboard\/profile$/);
  });

  test("portal Home from dashboard shows Back to dashboard", async ({
    page,
  }) => {
    await page.goto("/dashboard");

    await clickProviderHome(page);

    await expect(page).toHaveURL(/\/$/);
    const backLink = page.getByRole("link", { name: /back to dashboard/i });
    await expect(backLink).toBeVisible();
    await expect(backLink).toHaveAttribute("href", "/dashboard");

    await backLink.click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
