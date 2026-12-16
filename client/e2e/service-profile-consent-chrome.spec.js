import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

const CONSENT_KEY = "ga:analytics:consent:v1";
const BANNER_SELECTOR = '[aria-labelledby="analytics-consent-title"]';

const intersects = (a, b) =>
  Boolean(
    a &&
      b &&
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y,
  );

async function waitForPageSettled(page) {
  await page.waitForLoadState("networkidle");
  await page
    .evaluate(() =>
      Promise.race([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]),
    )
    .catch(() => {});
  await page.waitForTimeout(250);
}

async function measureChrome(page) {
  return page.evaluate(() => {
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

    // Locate the fixed bottom booking bar without relying on one exact class
    // order: prefer the fixed container that owns the primary booking action,
    // then fall back to the documented sticky bar classes.
    const fixedBottom = [
      ...document.querySelectorAll('div[class*="fixed"][class*="bottom-0"]'),
    ].filter(visible);
    let bar = null;
    for (const candidate of fixedBottom) {
      const hasBookNow = [...candidate.querySelectorAll("button, a")].some(
        (el) => /book now/i.test(el.textContent || ""),
      );
      if (hasBookNow) {
        bar = candidate;
        break;
      }
    }
    if (!bar) {
      bar =
        fixedBottom.find((el) => /lg:hidden/.test(el.className)) ||
        fixedBottom[0] ||
        null;
    }
    const bookNow = bar
      ? [...bar.querySelectorAll("button, a")].find((el) =>
          /book now/i.test(el.textContent || ""),
        ) || null
      : null;

    const hit = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(
        r.x + r.width / 2,
        r.y + r.height / 2,
      );
      return Boolean(top && (top === el || el.contains(top)));
    };

    const bannerButtons = banner
      ? [...banner.querySelectorAll("button")]
          .filter(visible)
          .map((button) => {
            const r = button.getBoundingClientRect();
            return {
              label:
                button.getAttribute("aria-label") ||
                button.textContent.trim(),
              width: r.width,
              height: r.height,
            };
          })
      : [];

    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      scrollWidth: document.documentElement.scrollWidth,
      banner: rect(banner),
      bar: rect(bar),
      bookNow: rect(bookNow),
      bookNowHit: hit(bookNow),
      bannerButtons,
    };
  });
}

for (const viewport of [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 900 },
]) {
  test(`service consent banner clears sticky booking bar at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    await page.setViewportSize(viewport);
    await page.goto("/service/srv_1");
    await waitForPageSettled(page);

    expect(
      await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY),
    ).toBeNull();

    const banner = page.locator(BANNER_SELECTOR);
    await expect(banner).toBeVisible();
    await expect(
      page
        .locator("div.fixed.inset-x-0.bottom-0")
        .getByRole("button", { name: /book now/i })
        .first(),
    ).toBeVisible();

    const info = await measureChrome(page);
    expect(info.banner, "consent banner").not.toBeNull();
    expect(info.bar, "sticky booking bar").not.toBeNull();
    expect(info.bookNow, "sticky Book now button").not.toBeNull();

    expect(
      intersects(info.banner, info.bar),
      "consent banner must not intersect the sticky booking bar",
    ).toBe(false);
    expect(
      intersects(info.banner, info.bookNow),
      "consent banner must not intersect Book now",
    ).toBe(false);

    expect(info.banner.top).toBeGreaterThanOrEqual(0);
    expect(info.banner.left).toBeGreaterThanOrEqual(0);
    expect(info.banner.right).toBeLessThanOrEqual(viewport.width + 0.5);
    expect(info.banner.bottom).toBeLessThanOrEqual(viewport.height + 0.5);
    expect(info.bar.top - info.banner.bottom).toBeGreaterThanOrEqual(8);
    expect(info.bar.bottom).toBeLessThanOrEqual(viewport.height + 0.5);

    // Accept, Decline and Close all meet the 44px target floor.
    expect(info.bannerButtons.length).toBeGreaterThanOrEqual(3);
    for (const button of info.bannerButtons) {
      expect(button.height, `${button.label} height`).toBeGreaterThanOrEqual(
        43.5,
      );
      expect(button.width, `${button.label} width`).toBeGreaterThanOrEqual(
        43.5,
      );
    }

    await expectNoHorizontalScroll(page);

    await banner.getByRole("button", { name: /decline/i }).click();
    await expect(banner).toHaveCount(0);

    const stored = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)),
      CONSENT_KEY,
    );
    expect(stored.analytics).toBe(false);

    // After dismissing consent the sticky booking action is reachable.
    const afterDismiss = await measureChrome(page);
    expect(afterDismiss.bookNowHit).toBe(true);
    await page.mouse.click(
      afterDismiss.bookNow.x + afterDismiss.bookNow.width / 2,
      afterDismiss.bookNow.y + afterDismiss.bookNow.height / 2,
    );
    await expect(page).toHaveURL(/\/signin\?next=/);
    const next = new URL(page.url()).searchParams.get("next");
    expect(next).toContain("/service/srv_1");
  });
}

test("service consent banner keeps bottom-right placement on desktop", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/service/srv_1");
  await waitForPageSettled(page);

  const banner = page.locator(BANNER_SELECTOR);
  await expect(banner).toBeVisible();

  const info = await measureChrome(page);
  expect(info.bar).toBeNull();
  expect(info.banner).not.toBeNull();
  expect(1440 - info.banner.right).toBeGreaterThanOrEqual(15);
  expect(1440 - info.banner.right).toBeLessThanOrEqual(17);
  expect(900 - info.banner.bottom).toBeGreaterThanOrEqual(15);
  expect(900 - info.banner.bottom).toBeLessThanOrEqual(17);
  await expectNoHorizontalScroll(page);
});

test("skip link shows on focus without changing its size or causing overflow", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/services");
  await waitForPageSettled(page);

  const skipLink = page.locator('a[href="#main-content"]').first();
  await expect(skipLink).toHaveCount(1);

  const measure = () =>
    skipLink.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        width: rect.width,
        height: rect.height,
        top: rect.top,
        left: rect.left,
        paddingTop: style.paddingTop,
        paddingRight: style.paddingRight,
        paddingBottom: style.paddingBottom,
        paddingLeft: style.paddingLeft,
      };
    });

  const before = await measure();
  expect(before.width).toBeGreaterThan(1);
  expect(before.height).toBeGreaterThanOrEqual(43.5);

  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  // Let the translate transition settle before checking the visible position.
  await page.waitForTimeout(300);
  const after = await measure();

  expect(Math.abs(after.width - before.width)).toBeLessThan(0.5);
  expect(Math.abs(after.height - before.height)).toBeLessThan(0.5);
  expect(after.paddingTop).toBe(before.paddingTop);
  expect(after.paddingRight).toBe(before.paddingRight);
  expect(after.paddingBottom).toBe(before.paddingBottom);
  expect(after.paddingLeft).toBe(before.paddingLeft);

  expect(after.top).toBeGreaterThanOrEqual(0);
  expect(after.top).toBeLessThan(120);
  expect(after.left).toBeGreaterThanOrEqual(0);
  expect(after.left).toBeLessThan(64);
  expect(after.top).toBeGreaterThan(before.top);
  await expectNoHorizontalScroll(page);
});

test("service page skip link targets main#main-content", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/service/srv_1");
  await waitForPageSettled(page);

  const skipLink = page.locator('a[href="#main-content"]').first();
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");

  const main = page.locator("main#main-content");
  await expect(main).toHaveCount(1);
  await expect(main).toBeFocused();
});

test("share sheet Copy button meets the 44px target and dialog fits at 320px", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/service/srv_1");
  await waitForPageSettled(page);

  const banner = page.locator(BANNER_SELECTOR);
  if (await banner.count()) {
    await banner.getByRole("button", { name: /decline/i }).click();
    await expect(banner).toHaveCount(0);
  }

  const shareButton = page.getByRole("button", {
    name: /share this service/i,
  });
  await expect(shareButton).toBeVisible();
  await shareButton.click();

  const dialog = page.getByRole("dialog", { name: /share/i });
  await expect(dialog).toBeVisible();

  const copyButton = dialog.getByRole("button", { name: /^copy$/i });
  await expect(copyButton).toBeVisible();
  const copyBox = await copyButton.boundingBox();
  expect(copyBox.height).toBeGreaterThanOrEqual(43.5);
  expect(copyBox.width).toBeGreaterThanOrEqual(43.5);

  const dialogMetrics = await dialog.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    };
  });
  expect(dialogMetrics.left).toBeGreaterThanOrEqual(0);
  expect(dialogMetrics.right).toBeLessThanOrEqual(320.5);
  expect(dialogMetrics.top).toBeGreaterThanOrEqual(0);
  expect(dialogMetrics.bottom).toBeLessThanOrEqual(720.5);
  expect(dialogMetrics.scrollWidth).toBeLessThanOrEqual(
    dialogMetrics.clientWidth + 1,
  );

  const closeButton = dialog.getByRole("button", {
    name: /close share dialog/i,
  });
  const closeBox = await closeButton.boundingBox();
  expect(closeBox.height).toBeGreaterThanOrEqual(43.5);
  expect(closeBox.width).toBeGreaterThanOrEqual(43.5);

  await closeButton.click();
  await expect(dialog).toHaveCount(0);
  await expect(shareButton).toBeFocused();
});

test("service consent offset also applies to a trailing-slash service URL", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/service/srv_1/");
  await waitForPageSettled(page);

  await expect(
    page.getByRole("heading", { level: 1, name: /relocation package/i }),
  ).toBeVisible();
  const info = await measureChrome(page);
  expect(info.banner).not.toBeNull();
  expect(info.bar).not.toBeNull();
  expect(intersects(info.banner, info.bar)).toBe(false);
  expect(info.bar.top - info.banner.bottom).toBeGreaterThanOrEqual(8);
});
