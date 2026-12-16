import { expect } from "@playwright/test";

export const BANNED_COPY =
  /\b(escrow|treuhand|treuhandkonto|GA Wallet|segregated|custody account|Stripe Connect|spendable wallet|orders API|simulated)\b|\(s\)/i;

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

export async function expectTargetFloor(page) {
  const offenders = await page.evaluate(() => {
    const selector = 'button, [role="button"], [role="switch"], select, summary, a.ga-btn, a.ga-tab, a.min-h-11, nav a[href^="#"]';
    const rows = [];
    for (const el of document.querySelectorAll(selector)) {
      if (el.closest("[aria-hidden='true']") || el.closest("[inert]")) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (el.type === "hidden" || el.hidden) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const name = (el.getAttribute("aria-label") || el.innerText || el.textContent || "").trim();
      const iconOnly = !name || el.querySelector("svg") && el.innerText.trim() === "" && !el.getAttribute("aria-label");
      const tooShort = rect.height < 43.5;
      const tooNarrow = (!name || el.innerText.trim() === "") && rect.width < 43.5;
      if (tooShort || tooNarrow) {
        rows.push({ tag: el.tagName, text: name.slice(0, 40), w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    }
    return rows;
  });
  expect(offenders, `interactive targets below 44px: ${JSON.stringify(offenders.slice(0, 10))}`).toEqual([]);
}

export async function expectBannedCopyAbsent(page) {
  const text = await page.locator("body").innerText();
  expect(text, "user-facing provider copy must follow D1/D8").not.toMatch(BANNED_COPY);
}

export async function expectOneH1(page) {
  await expect(page.locator("h1")).toHaveCount(1);
}

export async function auditProviderPage(page, path, { heading } = {}) {
  await page.goto(path);
  await expect(page.locator("h1").first()).toBeVisible();
  if (heading) await expect(page.locator("h1").first()).toContainText(heading);
  await expectOneH1(page);
  await expectNoHorizontalOverflow(page);
  await expectReadableText(page);
  await expectTargetFloor(page);
  await expectBannedCopyAbsent(page);
}
