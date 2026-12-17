import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
const clickProviderHome = async (page) => {
  await expect(page.locator("main h1").first()).toBeVisible();
  const menu = page.getByRole("button", { name: /open navigation menu/i });
  if (await menu.isVisible().catch(() => false)) await menu.click();
  const home = page.locator('#ga-portal-sidebar a[href="/"]').first();
  await expect(home).toBeVisible();
  await home.click();
};


test("route change resets scroll, focuses main, updates title and announces the page", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });

  await page.goto("/dashboard/profile");
  await expect(page).toHaveURL(/\/dashboard\/profile$/);
  await expect(page.locator("main")).toBeVisible();
  await expect(page).toHaveTitle(/Profile · Germany Assist/);

  // Initial load must not steal focus into the main landmark.
  expect(
    await page.evaluate(() => document.activeElement?.tagName || ""),
  ).not.toBe("MAIN");

  await page.evaluate(() => window.scrollTo(0, 400));
  await clickProviderHome(page);
  await page.waitForURL((url) => url.pathname === "/");

  await expect(page.locator("main")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.tagName || ""))
    .toBe("MAIN");
  await expect(page.locator("main")).toBeFocused();

  // The home route keeps the localized meta title.
  await expect(page).toHaveTitle(/Germany Assist/);
  expect(await page.title()).not.toMatch(/^Profile/);

  const announcer = page.locator("[data-route-announcer]");
  await expect(announcer).toHaveAttribute("aria-live", "polite");
  await expect(announcer).toHaveAttribute("aria-atomic", "true");
  await expect(announcer).toContainText(/Navigated to Home/i);

  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("analytics consent banner is a compact bottom-right card with 44px controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await installApiMocks(page, { role: "client", consent: "undecided" });
  await page.goto("/");

  const banner = page.getByRole("region", { name: /analytics storage/i });
  await expect(banner).toBeVisible();

  const box = await banner.boundingBox();
  expect(box).not.toBeNull();
  expect(box.width).toBeLessThanOrEqual(450);
  expect(box.x).toBeGreaterThanOrEqual(900);
  expect(box.x + box.width).toBeLessThanOrEqual(1440);
  expect(box.y + box.height).toBeLessThanOrEqual(900);

  const accept = banner.getByRole("button", { name: /accept analytics/i });
  const decline = banner.getByRole("button", { name: /^decline$/i });
  const close = banner.getByRole("button", { name: /^close$/i });

  for (const button of [accept, decline, close]) {
    await expect(button).toBeVisible();
    const buttonBox = await button.boundingBox();
    expect(buttonBox).not.toBeNull();
    expect(buttonBox.height).toBeGreaterThanOrEqual(44);
  }

  const closeBox = await close.boundingBox();
  expect(closeBox.width).toBeGreaterThanOrEqual(44);
});

test("analytics consent banner fits small screens with 12px insets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installApiMocks(page, { role: "client", consent: "undecided" });
  await page.goto("/");

  const banner = page.getByRole("region", { name: /analytics storage/i });
  await expect(banner).toBeVisible();

  const box = await banner.boundingBox();
  expect(box).not.toBeNull();
  expect(box.x).toBeGreaterThanOrEqual(10);
  expect(box.x).toBeLessThanOrEqual(14);
  const rightGap = 390 - (box.x + box.width);
  expect(rightGap).toBeGreaterThanOrEqual(10);
  expect(rightGap).toBeLessThanOrEqual(14);
  const bottomGap = 844 - (box.y + box.height);
  expect(bottomGap).toBeGreaterThanOrEqual(8);
  expect(bottomGap).toBeLessThanOrEqual(24);

  const accept = banner.getByRole("button", { name: /accept analytics/i });
  const acceptBox = await accept.boundingBox();
  expect(acceptBox).not.toBeNull();
  expect(acceptBox.height).toBeGreaterThanOrEqual(44);
});
