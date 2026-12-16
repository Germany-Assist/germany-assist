import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import {
  CONTRAST_FLOORS,
  DARK_FROZEN_TOKENS,
  LIGHT_TOKENS,
  auditLightMode,
  contrastRatio,
  expectLightModeContract,
  parseChannels,
} from "./support/lightMode.js";

const dismissConsentScript = () => {
  try {
    localStorage.setItem(
      "ga:analytics:consent:v1",
      JSON.stringify({ analytics: false, marketing: false, version: "1" }),
    );
  } catch {
    // Storage may be unavailable; consent banner stays visible otherwise.
  }
};

const waitForReady = async (page) => {
  await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
  await page
    .evaluate(() =>
      Promise.race([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]),
    )
    .catch(() => {});
  await page.waitForTimeout(150);
};

const viewportsFor = (testInfo) =>
  testInfo.project.name.includes("mobile")
    ? [{ width: 390, height: 844 }]
    : [
        { width: 1440, height: 900 },
        { width: 390, height: 844 },
      ];

test.describe("light-mode tokens and pre-paint", () => {
  test("light tokens, contrast floors and dark freeze", async ({ page }) => {
    await installApiMocks(page, { role: "guest" });
    await page.addInitScript(dismissConsentScript);
    await page.goto("/");
    await waitForReady(page);

    const report = await auditLightMode(page);
    for (const [token, value] of Object.entries(LIGHT_TOKENS)) {
      expect(report.tokens[token], `--${token}`).toBe(value);
    }
    expect(report.metaThemeColor).toBe("#DCE6D7");
    expect(report.body.bg).toBe("rgb(220, 230, 215)");

    const paper = parseChannels(report.tokens.paper);
    const white = parseChannels(report.tokens.white);
    const subtle = parseChannels(report.tokens["paper-subtle"]);
    const line = parseChannels(report.tokens["paper-line"]);
    const ink300 = parseChannels(report.tokens["ink-300"]);
    expect(contrastRatio(white, paper)).toBeGreaterThanOrEqual(
      CONTRAST_FLOORS.whiteVsPaper,
    );
    expect(contrastRatio(subtle, paper)).toBeGreaterThanOrEqual(
      CONTRAST_FLOORS.subtleVsPaper,
    );
    expect(contrastRatio(line, paper)).toBeGreaterThanOrEqual(
      CONTRAST_FLOORS.lineVsPaper,
    );
    expect(contrastRatio(line, white)).toBeGreaterThanOrEqual(
      CONTRAST_FLOORS.lineVsWhite,
    );
    expect(contrastRatio(ink300, paper)).toBeGreaterThanOrEqual(
      CONTRAST_FLOORS.controlVsPaper,
    );
    expect(contrastRatio(ink300, white)).toBeGreaterThanOrEqual(
      CONTRAST_FLOORS.controlVsWhite,
    );
    expect(contrastRatio(ink300, subtle)).toBeGreaterThanOrEqual(
      CONTRAST_FLOORS.controlVsSubtle,
    );

    await page.evaluate(() => localStorage.setItem("ga_theme", "dark"));
    await page.reload();
    await waitForReady(page);
    const darkReport = await auditLightMode(page);
    for (const [token, value] of Object.entries(DARK_FROZEN_TOKENS)) {
      expect(darkReport.tokens[token], `dark --${token}`).toBe(value);
    }
    expect(darkReport.metaThemeColor).toBe("#000000");
  });
});

test.describe("public light-mode surfaces", () => {
  const routes = [
    "/",
    "/services",
    "/service/srv_1",
    "/events",
    "/about",
    "/paths",
    "/legal/terms",
    "/signin",
  ];

  test("public pages pass contrast, border and typography floors", async ({
    page,
  }, testInfo) => {
    test.slow();
    await page.addInitScript(dismissConsentScript);
    await installApiMocks(page, { role: "guest" });

    for (const viewport of viewportsFor(testInfo)) {
      await page.setViewportSize(viewport);
      for (const route of routes) {
        await page.goto(route);
        await waitForReady(page);
        await expect(page.locator("h1").first()).toBeVisible();
        await expectLightModeContract(page, {
          monoShareMax: 0.1,
          requireSerifH1: route !== "/signin" ? true : false,
        });
      }
    }
  });

  test("public accents and surface roles are present", async ({ page }) => {
    await page.addInitScript(dismissConsentScript);
    await installApiMocks(page, { role: "guest" });
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of ["/", "/services", "/events", "/paths"]) {
      await page.goto(route);
      await waitForReady(page);
      const counts = await page.evaluate(() => {
        const bg = (selector) => {
          const els = [...document.querySelectorAll(selector)].filter((el) => {
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return rect.width > 1 && rect.height > 1 && style.display !== "none";
          });
          return els.length;
        };
        return {
          warmSoft: bg(".bg-accent-warm-soft"),
          warmText: bg(".text-accent-warm"),
          coolSoft: bg(".bg-accent-soft"),
          coolText: bg(".text-accent"),
        };
      });
      expect(
        counts.warmSoft + counts.warmText,
        `${route} needs a warm ochre accent moment`,
      ).toBeGreaterThan(0);
      if (route !== "/events") {
        expect(
          counts.coolSoft + counts.coolText,
          `${route} needs a river-blue accent moment`,
        ).toBeGreaterThan(0);
      }
    }
  });
});

test.describe("dashboard light-mode surfaces", () => {
  test("client, provider and admin dashboards pass the light-mode contract", async ({
    browser,
  }, testInfo) => {
    test.slow();
    const cases = [
      { role: "client", path: "/dashboard" },
      { role: "provider", path: "/dashboard" },
      { role: "provider", path: "/dashboard/finance" },
      { role: "provider", path: "/dashboard/orders" },
      { role: "admin", path: "/dashboard" },
    ];
    for (const viewport of viewportsFor(testInfo)) {
      for (const item of cases) {
        const context = await browser.newContext({ viewport });
        const page = await context.newPage();
        await installApiMocks(page, { role: item.role });
        await page.addInitScript(dismissConsentScript);
        await page.goto(item.path);
        await waitForReady(page);
        await expectLightModeContract(page, {
          monoShareMax: 0.08,
          requireSerifH1: false,
        });
        await context.close();
      }
    }
  });

  test("provider portal uses chalk cards on a paper-subtle canvas", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider" });
    await page.addInitScript(dismissConsentScript);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard");
    await waitForReady(page);
    const surfaces = await page.evaluate(() => {
      const card = document.querySelector(".ga-card");
      const cardBg = card ? getComputedStyle(card).backgroundColor : null;
      const canvas = document.querySelector(".ga-portal-shell main");
      const canvasBg = canvas ? getComputedStyle(canvas).backgroundColor : null;
      return { cardBg, canvasBg };
    });
    expect(surfaces.cardBg).toBe("rgb(251, 252, 246)");
    expect(surfaces.canvasBg).toBe("rgb(203, 218, 200)");
  });
});

test.describe("dark mode non-regression", () => {
  test("dark palette values stay frozen", async ({ page }) => {
    await installApiMocks(page, { role: "guest" });
    await page.addInitScript(() => {
      localStorage.setItem("ga_theme", "dark");
    });
    for (const route of ["/", "/services"]) {
      await page.goto(route);
      await waitForReady(page);
      const report = await auditLightMode(page);
      for (const [token, value] of Object.entries(DARK_FROZEN_TOKENS)) {
        expect(report.tokens[token], `dark --${token} on ${route}`).toBe(value);
      }
      expect(report.body.bg).toBe("rgb(0, 0, 0)");
      expect(report.typography.smallText).toEqual([]);
      expect(report.typography.serifBelowFloor).toEqual([]);
    }
  });
});

test.describe("light mode RTL and German", () => {
  test("Arabic pages do not overflow and keep token contrast", async ({
    page,
  }, testInfo) => {
    test.slow();
    await page.addInitScript(dismissConsentScript);
    await installApiMocks(page, { role: "guest" });
    await page.addInitScript(() => localStorage.setItem("ga_language", "ar"));
    for (const viewport of viewportsFor(testInfo)) {
      await page.setViewportSize(viewport);
      for (const route of ["/", "/services"]) {
        await page.goto(route);
        await waitForReady(page);
        await expectLightModeContract(page, {
          monoShareMax: 0.1,
          requireSerifH1: false,
        });
      }
    }
  });

  test("German home keeps the hero CTA inside 1440x900 and 320px width", async ({
    page,
  }) => {
    await page.addInitScript(dismissConsentScript);
    await page.addInitScript(() => localStorage.setItem("ga_language", "de"));
    await installApiMocks(page, { role: "guest" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForReady(page);
    const cta = page.locator('a[href="/services"]').first();
    await expect(cta).toBeVisible();
    const box = await cta.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(900);
    await page.setViewportSize({ width: 320, height: 780 });
    await page.reload();
    await waitForReady(page);
    const overflow = await page.evaluate(
      () =>
        Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth,
        ) - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
