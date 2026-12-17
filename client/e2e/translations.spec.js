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
  "/dashboard/finance",
  "/dashboard/verification",
  "/dashboard/report",
  "/timeline/tl_1",
];

const PROVIDER_ROUTES = [
  "/dashboard",
  "/dashboard/getting-started",
  "/dashboard/orders",
  "/dashboard/orders/ord_1",
  "/dashboard/services",
  "/dashboard/services/srv_1",
  "/dashboard/services/new",
  "/dashboard/services/srv_timeline/timelines/tl_1",
  "/dashboard/services/srv_timeline/timelines",
  "/dashboard/finance",
  "/dashboard/settings",
  "/dashboard/verification",
  "/dashboard/disputes",
  "/dashboard/messages",
  "/dashboard/profile",
  "/dashboard/guide",
  "/dashboard/events",
  "/dashboard/event-library",
  "/dashboard/team",
  "/dashboard/notifications",
  "/dashboard/report",
];

const ADMIN_ROUTES = [
  "/dashboard",
  "/dashboard/services",
  "/dashboard/orders",
  "/dashboard/users",
  "/dashboard/finance",
  "/dashboard/withdrawals",
  "/dashboard/disputes",
  "/dashboard/service-providers",
  "/dashboard/service-providers/new",
  "/dashboard/service-providers/verification",
  "/dashboard/events",
  "/dashboard/calls",
  "/dashboard/notifications",
  "/dashboard/support-reports",
  "/dashboard/changelog",
  "/dashboard/profile",
  "/dashboard/report",
];

const SUPER_ADMIN_ROUTES = [
  "/dashboard",
  "/dashboard/analytics",
  "/dashboard/documentation",
  "/dashboard/notifications",
  "/dashboard/support-reports",
  "/dashboard/users",
  "/dashboard/users/create",
  "/dashboard/service-providers",
  "/dashboard/service-providers/new",
  "/dashboard/services",
  "/dashboard/orders",
  "/dashboard/events",
  "/dashboard/calls",
  "/dashboard/finance",
  "/dashboard/withdrawals",
  "/dashboard/disputes",
  "/dashboard/changelog",
  "/dashboard/profile",
  "/dashboard/report",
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
      // Each test walks a long route list under two browser projects.
      test.slow();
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
      // Each test walks a long route list under two browser projects.
      test.slow();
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
      // Each test walks a long route list under two browser projects.
      test.slow();
      await page.setViewportSize({ width: 320, height: 800 });
      for (const route of PROVIDER_ROUTES) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await expectTranslatedShell(page, language);
        if (route === "/dashboard") {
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
      // Each test walks a long route list under two browser projects.
      test.slow();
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

  test.describe(`translated super admin dashboard (${language})`, () => {
    test.beforeEach(async ({ page }) => {
      await setLanguage(page, language);
      await installApiMocks(page, { role: "super_admin" });
    });

    test(`super admin routes have no raw keys and fit 320px (${language})`, async ({
      page,
    }) => {
      test.slow();
      await page.setViewportSize({ width: 320, height: 800 });
      for (const route of SUPER_ADMIN_ROUTES) {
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
