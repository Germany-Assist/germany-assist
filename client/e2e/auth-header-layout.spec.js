import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

/**
 * Auth header layout guard.
 *
 * Regression origin: the signup/signin header action link ("Already have an
 * account? Sign in" / "New here? Create account") separated its question text
 * from the bold action text with a trailing {" "} inside a span. Inside the
 * inline-flex link the span is blockified as a flex item, so the trailing
 * whitespace collapsed and the two text runs touched (read as an overlap) in
 * every language at every width >= sm. The separation must come from flex
 * `gap` on the link, and this spec keeps that true on every auth route.
 */

const ROUTES = [
  "/signup",
  "/signin",
  "/signup/client",
  "/signup/freelancer",
  "/signup/company",
];
const WIDTHS = [320, 390, 640, 768, 1024, 1280];
const LANGS = ["en", "de", "ar"];

async function setLanguage(page, lang) {
  await page.addInitScript((code) => {
    try {
      window.localStorage.setItem("ga_language", code);
    } catch {
      // storage unavailable; the default language remains
    }
  }, lang);
}

/**
 * Measures the visual gap between the question span and the bold action text
 * inside the header's account link, plus the link's accessible name.
 * Returns null gap when the question span is hidden (below sm).
 */
async function measureHeaderActionLink(page) {
  return page.evaluate(() => {
    const header = document.querySelector("header");
    if (!header) return { error: "no header" };
    const link = [...header.querySelectorAll("a")].find((a) =>
      a.querySelector("b"),
    );
    if (!link) return { error: "no action link" };
    const span = link.querySelector("span");
    const bold = link.querySelector("b");
    const rtl =
      getComputedStyle(document.documentElement).direction === "rtl";
    const spanVisible = Boolean(span && span.getClientRects().length > 0);
    let gap = null;
    if (spanVisible) {
      const sr = span.getBoundingClientRect();
      const br = bold.getBoundingClientRect();
      gap = rtl ? sr.left - br.right : br.left - sr.right;
    }
    // accessible name from the aria snapshot is computed by the browser;
    // approximate it here from the rendered text runs in DOM order.
    const name = [span, bold]
      .filter((el) => el && el.getClientRects().length > 0)
      .map((el) => (el.textContent || "").trim())
      .filter(Boolean)
      .join(" ");
    return {
      gap: gap === null ? null : Math.round(gap * 100) / 100,
      spanVisible,
      name,
      href: link.getAttribute("href"),
    };
  });
}

/** Pairwise geometric overlap between visible interactive controls in the header. */
async function findHeaderControlOverlaps(page) {
  return page.evaluate(() => {
    const header = document.querySelector("header");
    if (!header) return [{ error: "no header" }];
    const visible = (el) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return (
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0
      );
    };
    const controls = [...header.querySelectorAll("a, button, select")].filter(
      (el) => visible(el) && !el.closest("svg"),
    );
    const overlaps = [];
    for (let i = 0; i < controls.length; i += 1) {
      for (let j = i + 1; j < controls.length; j += 1) {
        const a = controls[i].getBoundingClientRect();
        const b = controls[j].getBoundingClientRect();
        const intersect =
          a.left < b.right - 0.5 &&
          a.right > b.left + 0.5 &&
          a.top < b.bottom - 0.5 &&
          a.bottom > b.top + 0.5;
        if (intersect) {
          overlaps.push({
            a: (controls[i].getAttribute("aria-label") || controls[i].textContent || "").trim().slice(0, 40),
            b: (controls[j].getAttribute("aria-label") || controls[j].textContent || "").trim().slice(0, 40),
          });
        }
      }
    }
    return overlaps;
  });
}

test.describe("auth header layout", () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page, { role: "guest" });
  });

  for (const lang of LANGS) {
    for (const width of WIDTHS) {
      test(`${lang} ${width}px: auth headers keep text separation and no control overlap`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await setLanguage(page, lang);

        for (const route of ROUTES) {
          await page.goto(route);
          await expect(page.locator("header")).toBeVisible();

          const link = await measureHeaderActionLink(page);
          expect(link.error, `${route}: header action link missing`).toBeUndefined();

          if (link.spanVisible) {
            // A real word space is ~3px at text-sm; anything <= 1px means the
            // separating whitespace collapsed (the original overlap bug).
            expect(
              link.gap,
              `${lang} ${width}px ${route}: question text and action text touch (gap ${link.gap}px)`,
            ).toBeGreaterThanOrEqual(3);
            // The accessible name must keep the space between the two runs.
            expect(
              link.name,
              `${lang} ${width}px ${route}: accessible name lost the separating space`,
            ).toMatch(/\S \S/);
          }

          const overlaps = await findHeaderControlOverlaps(page);
          expect(
            overlaps,
            `${lang} ${width}px ${route}: header controls overlap: ${JSON.stringify(overlaps)}`,
          ).toEqual([]);

          await expectNoHorizontalScroll(page);
        }
      });
    }
  }

  test("header action link keeps its accessible name with a separating space", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    for (const [route, pattern] of [
      ["/signup", /already have an account\? sign in/i],
      ["/signin", /new here\? create account/i],
    ]) {
      await page.goto(route);
      await expect(page.locator("header")).toBeVisible();
      const snapshot = await page.locator("header").ariaSnapshot();
      expect(
        snapshot,
        `${route}: header action link accessible name`,
      ).toMatch(pattern);
    }
  });
});
