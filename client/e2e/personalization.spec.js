import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";
const clickProviderHome = async (page) => {
  await expect(page.locator("main h1").first()).toBeVisible();
  const menu = page.getByRole("button", { name: /open navigation menu/i });
  if (await menu.isVisible().catch(() => false)) await menu.click();
  const home = page.locator('#ga-portal-sidebar a[href="/"]').first();
  await expect(home).toBeVisible();
  await home.click();
};


const visibleLanguageSelect = (page) =>
  page.locator('select[name="language"]:visible').first();

async function selectLanguage(page, code) {
  const viewport = page.viewportSize();
  if (viewport && viewport.width < 1024) {
    const trigger = page.locator('button[aria-controls="mobile-navigation"]');
    if ((await trigger.getAttribute("aria-expanded")) !== "true") {
      await trigger.click();
    }
  }
  const select = visibleLanguageSelect(page);
  await select.waitFor({ state: "visible" });
  await select.selectOption(code);
}

test.describe("signed-in experience", () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page, { role: "client" });
  });

  test("home is personalised for a signed-in client", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: /your current services/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /open relocation package order/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /open visa consultation order/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: /recommended services/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^all$/i }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.locator('header a[href="/paths"]').first(),
    ).toContainText("Relocation Plans");

    // The old dashboard-style home panels are gone.
    await expect(page.getByText(/good (morning|afternoon|evening), carla/i)).toHaveCount(
      0,
    );
    await expect(page.getByText(/^next steps$/i)).toHaveCount(0);
    await expect(page.getByText(/^quick links$/i)).toHaveCount(0);
    await expect(page.getByText(/^recent orders$/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: /open dashboard/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /get started free/i })).toHaveCount(
      0,
    );
  });

  test("signed-in home fits a 320px screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: /your current services/i }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("dashboard has a Home link back to the signed-in home", async ({ page }) => {
    await page.goto("/dashboard");

    const homeLink = page.locator('header a[href="/"]').first();
    await expect(homeLink).toBeVisible();
    await homeLink.click();

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /your current services/i }),
    ).toBeVisible();
  });
});

test.describe("provider dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page, { role: "provider" });
  });

  test("provider portal has a Home link back to the signed-in home", async ({ page }) => {
    await page.goto("/dashboard");

    await clickProviderHome(page);

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /pia/i }),
    ).toBeVisible();
  });

  test("provider Home from profile opens home with a contextual back link", async ({
    page,
  }) => {
    await page.goto("/dashboard/profile");

    await clickProviderHome(page);

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /pia/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /back to profile/i }),
    ).toBeVisible();
  });

  test("provider home shows only provider work and marks pending chats", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: /pia/i }),
    ).toBeVisible();
    await expect(page.getByText(/^unread messages$/i).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: /new message from carla client/i }).first(),
    ).toBeVisible();

    // The public catalogue and guest marketing nav are not for a provider.
    await expect(
      page.getByRole("heading", { name: /recommended services/i }),
    ).toHaveCount(0);
    const header = page.locator("header").first();
    await expect(header.locator('a[href="/about"]')).toHaveCount(0);
    await expect(header.locator('a[href="/jobs"]')).toHaveCount(0);
    await expect(header.locator('a[href="/paths"]')).toHaveCount(0);
    await expect(
      page.locator('footer a[href="/paths"]'),
    ).toHaveCount(0);
    expect(
      await header.locator('a[href="/dashboard"]').count(),
    ).toBeGreaterThan(0);

    await page.getByRole("link", { name: /open messages/i }).first().click();
    await expect(page).toHaveURL(/\/dashboard\/messages/);
  });
});

test.describe("language and theme consistency", () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page, { role: "guest" });
  });

  test("language can be switched to German and Arabic anywhere", async ({
    page,
  }) => {
    await page.goto("/");

    await selectLanguage(page, "de");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(visibleLanguageSelect(page)).toHaveValue("de");

    await selectLanguage(page, "ar");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(visibleLanguageSelect(page)).toHaveValue("ar");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await selectLanguage(page, "ar");
    await expect(visibleLanguageSelect(page)).toHaveValue("ar");
    await expectNoHorizontalScroll(page);

    await selectLanguage(page, "en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("theme preference is authoritative and survives navigation", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    await page.addInitScript(() => {
      // The old light-only build used this key; it must not override ga_theme.
      window.localStorage.setItem("theme", "dark");
    });

    await page.goto("/services");
    await expect(page.locator("html")).not.toHaveClass(/(^|\s)dark(\s|$)/);
    await expect(
      page.getByRole("button", { name: /switch to dark mode/i }).first(),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      ),
    ).toBe("rgb(220, 230, 215)");

    await page
      .getByRole("button", { name: /switch to dark mode/i })
      .first()
      .click();
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    expect(
      await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      ),
    ).toBe("rgb(0, 0, 0)");

    await page.goto("/dashboard");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    expect(
      await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      ),
    ).toBe("rgb(0, 0, 0)");
  });
});
