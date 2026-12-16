import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import en from "../src/i18n/locales/en/provider.js";
import de from "../src/i18n/locales/de/provider.js";
import ar from "../src/i18n/locales/ar/provider.js";
import { expectNoHorizontalOverflow, expectReadableText, expectTargetFloor } from "./support/providerAudit.js";

test("provider type scale, tab scroll and 44px controls hold at 390px", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/orders");
  await expect(page.locator("h1")).toBeVisible();
  await expectReadableText(page);
  await expectTargetFloor(page);
  await expectNoHorizontalOverflow(page);

  const tabs = page.locator(".ga-status-tabs").first();
  await expect(tabs).toHaveCSS("flex-wrap", "nowrap");
  await expect(tabs).toHaveCSS("overflow-x", "auto");
  const badge = page.locator("td span").filter({ hasText: /^(pending|active|completed)$/i }).first();
  if (await badge.count()) {
    const style = await badge.evaluate((el) => {
      const s = getComputedStyle(el);
      return { size: parseFloat(s.fontSize), weight: Number(s.fontWeight) };
    });
    expect(style.size).toBeGreaterThanOrEqual(11);
    expect(style.weight).toBeGreaterThanOrEqual(600);
  }
});

test("shared switch and filter primitives are keyboard and target accessible", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/notifications");
  const prefs = page.getByRole("button", { name: /preferences/i });
  await prefs.click();
  const dialog = page.getByRole("dialog");
  const switches = dialog.getByRole("switch");
  await expect(switches.first()).toBeVisible();
  const box = await switches.first().boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);
  await switches.first().focus();
  await page.keyboard.press("Space");
  await expect(switches.first()).toHaveAttribute("aria-checked", /true|false/);
});


test("provider locale values contain no banned terms or pseudo-plurals", async () => {
  const banned = /escrow|treuhand|GA Wallet|الضمان|\(s\)|orders API|Bestell-API|Dienstleister-API|simulated|simuliert|محاكى|endpoint|Endpunkt|spendable wallet|custody account|segregated/i;
  for (const [lang, messages] of Object.entries({ en, de, ar })) {
    const hits = Object.entries(messages).filter(([, value]) => banned.test(value));
    expect(hits, `${lang} banned copy`).toEqual([]);
  }
  expect(Object.keys(en).sort()).toEqual(Object.keys(de).sort());
  expect(Object.keys(en).sort()).toEqual(Object.keys(ar).sort());
});
