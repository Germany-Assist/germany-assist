import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
});

async function setLanguage(page, lang, path = "/") {
  await page.goto(path);
  await page.evaluate((code) => {
    localStorage.setItem("ga_language", code);
  }, lang);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((resolve) => setTimeout(resolve, 1500))])).catch(() => {});
}

test("guest desktop header nav never overlaps controls from 1024 to 1440 in EN, DE and AR", async ({
  page,
}) => {
  for (const lang of ["en", "de", "ar"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setLanguage(page, lang);

    for (const width of [1024, 1180, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(120);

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
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return {
            x: r.x,
            y: r.y,
            width: r.width,
            height: r.height,
            right: r.right,
            bottom: r.bottom,
          };
        };
        const header = document.querySelector("header");
        const inner = header.querySelector(":scope > div");
        const nav = inner.querySelector("nav");
        const controls = inner.lastElementChild;
        const navLinks = [...nav.querySelectorAll("a")].filter(visible);
        const controlEls = [
          ...controls.querySelectorAll("a, button, select"),
        ].filter(visible);
        return {
          navVisible: navLinks.length > 0,
          navLinks: navLinks.map((el) => ({
            text: el.textContent.trim(),
            rect: rect(el),
          })),
          controls: controlEls.map((el) => ({
            label: (
              el.getAttribute("aria-label") ||
              el.textContent ||
              ""
            ).trim(),
            rect: rect(el),
          })),
          menuVisible: visible(
            header.querySelector('button[aria-controls="mobile-navigation"]'),
          ),
          overflow:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        };
      });

      expect(info.overflow).toBeLessThanOrEqual(1);

      if (width >= 1280) {
        expect(info.navVisible).toBe(true);
        expect(info.menuVisible).toBe(false);
        for (const link of info.navLinks) {
          expect(link.rect.height).toBeGreaterThanOrEqual(43.5);
          for (const control of info.controls) {
            const a = link.rect;
            const b = control.rect;
            const overlaps =
              a.x < b.right - 0.5 &&
              a.right > b.x + 0.5 &&
              a.y < b.bottom - 0.5 &&
              a.bottom > b.y + 0.5;
            expect(
              overlaps,
              `${lang} ${width}px: "${link.text}" overlaps "${control.label}"`,
            ).toBe(false);
          }
        }
      } else {
        expect(info.navVisible).toBe(false);
        expect(info.menuVisible).toBe(true);
      }
    }
  }
});

test("guest header and footer controls meet the 44px hit-area floor", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ga:analytics:consent:v1",
      JSON.stringify({ analytics: false, marketing: false, version: "1" }),
    );
  });

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const targets = await page.evaluate(() => {
      const visible = (el) => {
        if (el.classList.contains("sr-only")) return false;
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          rect.width > 1 &&
          rect.height > 1
        );
      };
      return [
        ...document.querySelectorAll(
          "header a, header button, header select, footer a, footer button",
        ),
      ]
        .filter(visible)
        .map((el) => {
          const rect = el.getBoundingClientRect();
          return {
            label: (
              el.getAttribute("aria-label") ||
              el.textContent ||
              ""
            ).trim(),
            tag: el.tagName,
            width: rect.width,
            height: rect.height,
          };
        });
    });

    expect(targets.length).toBeGreaterThan(4);
    for (const target of targets) {
      expect(
        target.height,
        `${target.label || target.tag} height at ${width}px`,
      ).toBeGreaterThanOrEqual(43.5);
    }

    const headerLogo = await page
      .locator('header a[aria-label]')
      .first()
      .boundingBox();
    expect(headerLogo.width).toBeGreaterThanOrEqual(44);
    expect(headerLogo.height).toBeGreaterThanOrEqual(44);
    const themeToggle = await page
      .locator('[data-theme-toggle="true"]')
      .first()
      .boundingBox();
    expect(themeToggle.width).toBeGreaterThanOrEqual(44);
    expect(themeToggle.height).toBeGreaterThanOrEqual(44);
    await expectNoHorizontalScroll(page);
  }
});

test("skip link and mobile header stay reachable at 320px with a quiet signup link", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await expectNoHorizontalScroll(page);

  const signup = page.locator('header a[href="/signup"]');
  await expect(signup).toBeVisible();
  await expect(signup).not.toHaveClass(/btn-primary/);
  const signupBox = await signup.boundingBox();
  expect(signupBox.height).toBeGreaterThanOrEqual(44);

  const menuButton = page.getByRole("button", {
    name: /open navigation menu/i,
  });
  await expect(menuButton).toBeVisible();
  const menuBox = await menuButton.boundingBox();
  expect(menuBox.width).toBeGreaterThanOrEqual(44);
  expect(menuBox.height).toBeGreaterThanOrEqual(44);

  await page.keyboard.press("Tab");
  const skipLink = await page.evaluate(() => {
    const active = document.activeElement;
    const rect = active.getBoundingClientRect();
    const style = getComputedStyle(active);
    return {
      text: (active.textContent || "").trim(),
      height: rect.height,
      width: rect.width,
      visible:
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.width > 1 &&
        rect.height > 1,
    };
  });
  expect(skipLink.visible).toBe(true);
  expect(skipLink.text).toMatch(/skip to main content/i);
  expect(skipLink.height).toBeGreaterThanOrEqual(43.5);
});
