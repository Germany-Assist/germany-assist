import { expect } from "@playwright/test";

export const BANNED_COPY =
  /\b(escrow|treuhand|treuhandkonto|GA Wallet|segregated|custody account|Stripe Connect|spendable wallet|orders API|simulated|WhatsApp|Document expiry)\b|\(s\)|\b3\s*[–—-]\s*5\s+business\s+days\b|\bavailable to checkout shortly\b/i;

export async function expectNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return Math.max(root.scrollWidth, document.body.scrollWidth) - window.innerWidth;
  });
  expect(overflow, "page must not scroll horizontally").toBeLessThanOrEqual(1);
}

export async function expectReadableText(page) {
  const offenders = await page.evaluate(() => {
    const rows = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.nodeValue?.trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el) continue;
      if (["SCRIPT", "STYLE", "NOSCRIPT", "OPTION", "SVG", "TEXT"].includes(el.tagName)) continue;
      if (el.closest("[aria-hidden='true']")) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const size = parseFloat(style.fontSize);
      if (Number.isFinite(size) && size < 11.5) {
        rows.push({ text: text.slice(0, 60), size, tag: el.tagName, cls: String(el.className || "").slice(0, 60) });
      }
    }
    return rows;
  });
  expect(offenders, `text below the D3 type floor: ${JSON.stringify(offenders.slice(0, 8))}`).toEqual([]);
}

export async function expectTargetFloor(page, { enforceWidth = false } = {}) {
  const offenders = await page.evaluate(({ enforceWidth }) => {
    const selector = 'button, [role="button"], [role="switch"], select, summary, a[href]';
    const strictWidthSelector =
      'button, [role="button"], [role="switch"], select, summary, a.ga-btn, a.ga-tab';
    const isProseLink = (el) => {
      const prose = el.closest("p, li, dd, blockquote, figcaption");
      if (!prose) return false;
      const style = getComputedStyle(el);
      if (style.display !== "inline" && style.display !== "contents") return false;
      const linkText = String(el.textContent || "").trim();
      const surroundingText = String(prose.textContent || "").trim();
      return surroundingText.length > linkText.length + 8;
    };
    const rows = [];
    for (const el of document.querySelectorAll(selector)) {
      if (el.closest("[aria-hidden='true']") || el.closest("[inert]")) continue;
      if (el.hidden || el.closest("[hidden]")) continue;
      if (el.tagName === "A" && isProseLink(el)) continue;
      // Card titles are text links, not button/icon controls.
      if (el.tagName === "A" && el.classList.contains("ga-notif-main")) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (el.type === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) continue;
      const name = (el.getAttribute("aria-label") || el.innerText || el.textContent || "").trim();
      const text = String(el.innerText || "").trim();
      const tooShort = rect.height < 43.5;
      const strictWidthTarget =
        enforceWidth && el.matches(strictWidthSelector) && Boolean(name);
      const tooNarrow =
        ((!name || text === "") && rect.width < 43.5) ||
        (strictWidthTarget && rect.width < 43.5);
      if (tooShort || tooNarrow) {
        rows.push({ tag: el.tagName, text: name.slice(0, 40), w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    }
    return rows;
  }, { enforceWidth });
  expect(offenders, `interactive targets below 44px: ${JSON.stringify(offenders.slice(0, 10))}`).toEqual([]);
}

/**
 * Assert the active sidebar row is fully inside the scrollable nav container.
 * Works for the provider shell (`#ga-portal-sidebar`) and client/admin shell
 * (`#dashboard-sidebar`).
 */
export async function expectActiveNavVisible(page) {
  const readState = () =>
    page.evaluate(() => {
      const nav =
        document.querySelector("#ga-portal-sidebar nav") ||
        document.querySelector("#dashboard-sidebar nav") ||
        document.querySelector("aside nav");
      if (!nav) return { ok: false, reason: "sidebar nav container not found" };
      const activeRows = Array.from(
        nav.querySelectorAll('a[aria-current="page"]'),
      );
      if (activeRows.length === 0) {
        return { ok: false, reason: "no active nav row found" };
      }
      const active = activeRows[activeRows.length - 1];
      const navRect = nav.getBoundingClientRect();
      const rowRect = active.getBoundingClientRect();
      const tolerance = 1;
      const ok =
        rowRect.top >= navRect.top - tolerance &&
        rowRect.bottom <= navRect.bottom + tolerance &&
        rowRect.left >= navRect.left - tolerance &&
        rowRect.right <= navRect.right + tolerance;
      return {
        ok,
        text: (active.innerText || active.textContent || "").trim().slice(0, 40),
        nav: {
          top: Math.round(navRect.top),
          bottom: Math.round(navRect.bottom),
          left: Math.round(navRect.left),
          right: Math.round(navRect.right),
        },
        row: {
          top: Math.round(rowRect.top),
          bottom: Math.round(rowRect.bottom),
          left: Math.round(rowRect.left),
          right: Math.round(rowRect.right),
        },
      };
    });

  let state;
  await expect
    .poll(async () => (state = await readState()).ok, {
      message:
        "active sidebar nav row must be fully inside the nav container bounds",
      timeout: 5000,
    })
    .toBe(true);
  expect(
    state.ok,
    `active nav row clipped: ${JSON.stringify(state)}`,
  ).toBe(true);
}

export async function expectBannedCopyAbsent(page) {
  const text = await page.locator("body").innerText();
  expect(text, "user-facing provider copy must follow D1/D8").not.toMatch(BANNED_COPY);
}

export async function expectOneH1(page) {
  await expect(page.locator("h1")).toHaveCount(1);
}

export async function auditProviderPage(
  page,
  path,
  { heading, enforceWidth = false } = {},
) {
  await page.goto(path);
  await expect(page.locator("h1").first()).toBeVisible();
  if (heading) await expect(page.locator("h1").first()).toContainText(heading);
  await expectOneH1(page);
  await expectNoHorizontalOverflow(page);
  await expectReadableText(page);
  await expectTargetFloor(page, { enforceWidth });
  await expectBannedCopyAbsent(page);
}
