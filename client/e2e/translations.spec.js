import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

const RAW_KEY =
  /\b(?:public|auth|client|provider|admin|service|route|home|common|nav|footer|legal)\.[a-zA-Z0-9_.-]+/;

async function setLanguage(page, code) {
  await page.addInitScript((language) => {
    window.localStorage.setItem("ga_language", language);
  }, code);
}

async function expectTranslatedShell(page, code) {
  await expect(page.locator("html")).toHaveAttribute("lang", code);
  await expect(page.locator("html")).toHaveAttribute(
    "dir",
    code === "ar" ? "rtl" : "ltr",
  );
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(RAW_KEY);
  await expectNoHorizontalScroll(page);
}

const GUEST_ROUTES = [
  "/",
  "/services",
  "/events",
  "/about",
  "/legal/terms",
  "/legal/privacy",
  "/legal/imprint",
  "/signin",
  "/signup/individual",
  "/forgot-password",
  "/this-route-does-not-exist",
];

const CLIENT_ROUTES = [
  "/dashboard",
  "/dashboard/orders",
  "/dashboard/orders/ord_1",
  "/dashboard/disputes",
  "/dashboard/messages",
  "/dashboard/favorite",
  "/dashboard/events",
  "/dashboard/profile",
  "/dashboard/notifications",
];

const PROVIDER_ROUTES = [
  "/updated-dashboard",
  "/updated-dashboard/orders",
  "/updated-dashboard/orders/ord_1",
  "/updated-dashboard/services",
  "/updated-dashboard/services/new",
  "/updated-dashboard/finance",
  "/updated-dashboard/settings",
  "/updated-dashboard/verification",
  "/updated-dashboard/disputes",
  "/updated-dashboard/messages",
  "/updated-dashboard/profile",
  "/updated-dashboard/guide",
  "/updated-dashboard/events",
  "/updated-dashboard/event-library",
  "/updated-dashboard/clients",
  "/updated-dashboard/notifications",
];

const ADMIN_ROUTES = [
  "/dashboard",
  "/dashboard/services",
  "/dashboard/orders",
  "/dashboard/users",
  "/dashboard/finance",
  "/dashboard/service-providers",
  "/dashboard/service-providers/verification",
  "/dashboard/events",
  "/dashboard/profile",
];

const EXPECTED_HEADINGS = {
  de: {
    guestHome: /finde die richtige fachkraft/i,
    clientHome: /(guten morgen|guten tag|guten abend), carla/i,
    providerHome: /willkommen zurück, pia/i,
    adminHome: /admin-übersicht/i,
  },
  ar: {
    guestHome: /اعثر على المختص المناسب/i,
    clientHome: /(صباح الخير|طاب يومك|مساء الخير)/i,
    providerHome: /مرحبًا بعودتك/i,
    adminHome: /نظرة عامة للإدارة/i,
  },
};

for (const language of ["de", "ar"]) {
  test.describe(`translated guest shell (${language})`, () => {
    test.beforeEach(async ({ page }) => {
      await setLanguage(page, language);
      await installApiMocks(page, { role: "guest" });
    });

    test(`guest routes have no raw keys and fit 320px (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      for (const route of GUEST_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await expectTranslatedShell(page, language);
        if (route === "/") {
          await expect(
            page.locator("main").getByRole("heading", { level: 1 }).first(),
          ).toContainText(EXPECTED_HEADINGS[language].guestHome);
        }
      }
    });
  });

  test.describe(`translated client dashboard (${language})`, () => {
    test.beforeEach(async ({ page }) => {
      await setLanguage(page, language);
      await installApiMocks(page, { role: "client" });
    });

    test(`client routes have no raw keys and fit 320px (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      for (const route of CLIENT_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await expectTranslatedShell(page, language);
        if (route === "/dashboard") {
          await expect(
            page.locator("main").getByRole("heading", { level: 1 }).first(),
          ).toContainText(EXPECTED_HEADINGS[language].clientHome);
        }
      }
    });
  });

  test.describe(`translated provider portal (${language})`, () => {
    test.beforeEach(async ({ page }) => {
      await setLanguage(page, language);
      await installApiMocks(page, { role: "provider" });
    });

    test(`provider routes have no raw keys and fit 320px (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      for (const route of PROVIDER_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await expectTranslatedShell(page, language);
        if (route === "/updated-dashboard") {
          await expect(
            page.locator("main").getByRole("heading", { level: 1 }).first(),
          ).toContainText(EXPECTED_HEADINGS[language].providerHome);
        }
      }
    });
  });

  test.describe(`translated admin dashboard (${language})`, () => {
    test.beforeEach(async ({ page }) => {
      await setLanguage(page, language);
      await installApiMocks(page, { role: "admin" });
    });

    test(`admin routes have no raw keys and fit 320px (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      for (const route of ADMIN_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await expectTranslatedShell(page, language);
        if (route === "/dashboard") {
          await expect(
            page.locator("main").getByRole("heading", { level: 1 }).first(),
          ).toContainText(EXPECTED_HEADINGS[language].adminHome);
        }
      }
    });
  });
}
