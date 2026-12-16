import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
});

const intersects = (a, b) =>
  Boolean(
    a &&
      b &&
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y,
  );

async function setLanguage(page, lang) {
  await page.evaluate((code) => {
    localStorage.setItem("ga_language", code);
  }, lang);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((resolve) => setTimeout(resolve, 1500))])).catch(() => {});
  await page.waitForTimeout(250);
}

test("first-visit consent banner leaves hero CTAs unobscured in EN, DE and AR", async ({
  page,
}) => {
  for (const lang of ["en", "de", "ar"]) {
    for (const { width, height } of [
      { width: 320, height: 780 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize({ width, height });
      if (lang === "en") {
        await page.goto("/");
        await page.waitForLoadState("networkidle");
      } else {
        await setLanguage(page, lang);
      }
      await page.evaluate(() => Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((resolve) => setTimeout(resolve, 1500))])).catch(() => {});
      await page.waitForTimeout(250);

      const info = await page.evaluate(() => {
        const visible = (el) => {
          if (!el) return false;
          const style = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return (
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            rect.width > 0 &&
            rect.height > 0
          );
        };
        const rect = (el) => (el ? el.getBoundingClientRect().toJSON() : null);
        const banner = document.querySelector(
          '[aria-labelledby="analytics-consent-title"]',
        );
        const primary = [...document.querySelectorAll("main a.btn-primary")].find(
          visible,
        );
        const signup = [
          ...document.querySelectorAll('main a[href="/signup"]'),
        ].find(visible);
        const plan = [
          ...document.querySelectorAll("main section"),
        ][0]?.querySelector(".shadow-soft");
        const hit = (el) => {
          if (!el) return false;
          const r = el.getBoundingClientRect();
          const top = document.elementFromPoint(
            r.x + r.width / 2,
            r.y + r.height / 2,
          );
          return Boolean(top && (top === el || el.contains(top)));
        };
        const buttons = banner
          ? [...banner.querySelectorAll("button")]
              .filter(visible)
              .map((button) => {
                const r = button.getBoundingClientRect();
                return {
                  label: button.getAttribute("aria-label") || button.textContent.trim(),
                  width: r.width,
                  height: r.height,
                };
              })
          : [];
        return {
          banner: rect(banner),
          primary: rect(primary),
          signup: rect(signup),
          plan: rect(plan),
          primaryHit: hit(primary),
          signupHit: hit(signup),
          buttons,
        };
      });

      expect(info.banner, `${lang} ${width}px banner`).not.toBeNull();
      expect(
        intersects(info.banner, info.primary),
        `${lang} ${width}px banner must not cover primary CTA`,
      ).toBe(false);
      expect(
        intersects(info.banner, info.signup),
        `${lang} ${width}px banner must not cover signup link`,
      ).toBe(false);
      expect(info.primaryHit, `${lang} ${width}px primary CTA tappable`).toBe(
        true,
      );
      expect(info.signupHit, `${lang} ${width}px signup link tappable`).toBe(
        true,
      );
      for (const button of info.buttons) {
        expect(button.height).toBeGreaterThanOrEqual(43.5);
        expect(button.width).toBeGreaterThanOrEqual(43.5);
      }
      if (width === 1440) {
        expect(
          intersects(info.banner, info.plan),
          `${lang} 1440px banner must not cover the plan card`,
        ).toBe(false);
      }
    }
  }
});

test("declining analytics persists across reloads", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const banner = page.locator('[aria-labelledby="analytics-consent-title"]');
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: /decline/i }).click();
  await expect(banner).toHaveCount(0);

  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("ga:analytics:consent:v1")),
  );
  expect(stored.analytics).toBe(false);

  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(
    page.locator('[aria-labelledby="analytics-consent-title"]'),
  ).toHaveCount(0);
});

test("accepting analytics persists across reloads", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const banner = page.locator('[aria-labelledby="analytics-consent-title"]');
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: /accept analytics/i }).click();
  await expect(banner).toHaveCount(0);

  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("ga:analytics:consent:v1")),
  );
  expect(stored.analytics).toBe(true);

  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(
    page.locator('[aria-labelledby="analytics-consent-title"]'),
  ).toHaveCount(0);
});

test("closing the consent banner dismisses it without enabling analytics", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const banner = page.locator('[aria-labelledby="analytics-consent-title"]');
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: /^close$/i }).click();
  await expect(banner).toHaveCount(0);

  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("ga:analytics:consent:v1")),
  );
  expect(stored.analytics).toBe(false);
});

test("consent banner appears on other public routes without breaking layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/services");
  await page.waitForLoadState("networkidle");

  await expect(
    page.locator('[aria-labelledby="analytics-consent-title"]'),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});
