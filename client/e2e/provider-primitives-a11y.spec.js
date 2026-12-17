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

  const statusSelect = page.getByLabel(/search orders|filter orders/i).first();
  await expect(statusSelect).toBeVisible();
  const statusBox = await statusSelect.boundingBox();
  expect(statusBox?.height || 0).toBeGreaterThanOrEqual(44);
  await page.setViewportSize({ width: 1280, height: 900 });
  const tabs = page.locator(".ga-status-tabs").first();
  await expect(tabs).toHaveCSS("flex-wrap", "nowrap");
  await expect(tabs).toHaveCSS("overflow-x", "auto");
  const badge = page.locator("td span").filter({ hasText: /^(pending acceptance|in progress|awaiting confirmation|completed|cancelled|refunded|disputed)$/i }).first();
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
  await expect(page.locator("h1")).toContainText(/notifications/i);

  const filterBar = page.getByRole("search", { name: /filter notifications/i });
  await expect(filterBar).toBeVisible();
  await expect(filterBar.getByLabel(/category/i)).toBeVisible();
  await expect(filterBar.getByLabel(/time period/i)).toBeVisible();
  await expect(
    filterBar.getByRole("checkbox", { name: /urgent only/i }),
  ).toBeVisible();
  const statusTabs = filterBar.locator(".ga-status-tabs");
  if (await statusTabs.count()) {
    await expect(
      statusTabs.getByRole("button", { name: /^unread/i }),
    ).toHaveAttribute("aria-pressed", "true");
  } else {
    await expect(
      filterBar.getByRole("combobox", { name: /filter notifications/i }),
    ).toHaveValue("unread");
  }

  const settingsLink = page.getByRole("link", {
    name: /notification settings/i,
  });
  await expect(settingsLink).toHaveAttribute(
    "href",
    "/dashboard/settings?section=notifications",
  );
  await settingsLink.click();
  await expect(page).toHaveURL(/\/dashboard\/settings\?section=notifications$/);

  const switches = page.getByRole("switch");
  await expect(switches).toHaveCount(6);
  await expect(switches.first()).toBeVisible();
  const box = await switches.first().boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);
  const before = await switches.first().getAttribute("aria-checked");
  await switches.first().focus();
  await page.keyboard.press("Space");
  await expect(switches.first()).toHaveAttribute(
    "aria-checked",
    before === "true" ? "false" : "true",
  );
  await expect(
    page.getByText(/these settings apply to everyone on your provider account/i),
  ).toBeVisible();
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
