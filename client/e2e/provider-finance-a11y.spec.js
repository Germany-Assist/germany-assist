import { test, expect } from "@playwright/test";
import { installApiMocks, financeSummary, settings } from "./support/mocks.js";
import {
  auditProviderPage,
  expectBannedCopyAbsent,
  expectNoHorizontalOverflow,
  expectReadableText,
} from "./support/providerAudit.js";

const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

const payoutSettings = {
  ...settings,
  payoutMethod: {
    bank: "Test Bank",
    iban: "DE89370400440532013000",
    holder: "Pia Provider",
  },
};

const mockPayoutSettings = (page, body = payoutSettings) =>
  page.route("**/api/settings/provider", (route) =>
    route.request().method() === "GET" ? json(route, body) : route.fallback(),
  );

test("disabled withdrawal explains the minimum locally and links rules", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/payouts/provider/summary", (route) =>
    json(route, { ...financeSummary, available: 34.34, escrow: 0 }),
  );
  await mockPayoutSettings(page);
  await page.goto("/dashboard/finance");
  const withdraw = page.getByRole("button", { name: /withdraw funds/i });
  await expect(withdraw).toBeDisabled();
  await expect(withdraw).toHaveAttribute("aria-describedby", "withdraw-disabled-reason");
  const reason = page.locator("#withdraw-disabled-reason");
  await expect(reason).toContainText(/minimum withdrawal/i);
  await expect(reason).toContainText(/15,66\s*€/);
  const rulesLink = reason.getByRole("link", { name: /withdrawal rules/i });
  await expect(rulesLink).toBeVisible();
  const rulesBox = await rulesLink.boundingBox();
  expect(rulesBox?.height).toBeGreaterThanOrEqual(43.5);
});

test("finance header keeps Refresh at 44px and the disabled reason readable at every width", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/payouts/provider/summary", (route) =>
    json(route, { ...financeSummary, available: 34.34, escrow: 0 }),
  );
  await mockPayoutSettings(page);

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
    { width: 320, height: 720 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/dashboard/finance");
    await expect(page.locator("h1")).toBeVisible();
    const refresh = page.getByRole("button", { name: /refresh/i });
    await expect(refresh).toBeVisible();
    const refreshBox = await refresh.boundingBox();
    expect(refreshBox?.height).toBeGreaterThanOrEqual(43.5);
    expect(refreshBox?.height).toBeLessThanOrEqual(48);

    const withdraw = page.getByRole("button", { name: /withdraw funds/i });
    await expect(withdraw).toBeDisabled();
    await expect(withdraw).toHaveAttribute("aria-describedby", "withdraw-disabled-reason");
    const reason = page.locator("#withdraw-disabled-reason");
    await expect(reason).toBeVisible();
    await expect(reason).toContainText(/minimum withdrawal/i);
    const rulesLink = reason.getByRole("link", { name: /withdrawal rules/i });
    const rulesBox = await rulesLink.boundingBox();
    expect(rulesBox?.height).toBeGreaterThanOrEqual(43.5);
    await expectNoHorizontalOverflow(page);
  }
});

test("no payout settings link in finance meets the 44px target", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/finance");
  await expect(page.getByText(/no payout account is saved/i).first()).toBeVisible();
  const settingsLink = page
    .getByRole("link", { name: /settings.*payment & billing/i })
    .first();
  await expect(settingsLink).toBeVisible();
  const box = await settingsLink.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(43.5);
  await expectNoHorizontalOverflow(page);
});

test("finance shows — for cancelled and refunded net and keeps pending estimates", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/finance");

  await expect(page.getByRole("heading", { name: /orders by state/i })).toBeVisible();
  await expect(page.getByText(/other states/i)).toHaveCount(0);
  await expect(
    page.getByText(/cancelled and refunded orders are never paid out/i).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/pending states show projected net estimates/i).first(),
  ).toBeVisible();

  const breakdown = page.getByRole("region", {
    name: /order breakdown by state/i,
  });
  for (const state of ["Cancelled", "Refunded"]) {
    const row = breakdown.locator("tr", {
      has: page.getByRole("link", { name: new RegExp(`^${state}$`, "i") }),
    });
    await expect(row.locator("td").last()).toHaveText("—");
    await expect(row).not.toContainText(/400,00/);
  }
  const activeRow = breakdown.locator("tr", {
    has: page.getByRole("link", { name: /^in progress$/i }),
  });
  await expect(activeRow.locator("td").last()).toContainText(/240,00\s*€/);
  const completedRow = breakdown.locator("tr", {
    has: page.getByRole("link", { name: /^completed$/i }),
  });
  await expect(completedRow.locator("td").last()).toContainText(/500,00\s*€/);
});

test("finance mobile breakdown shows — for cancelled and refunded states", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/finance");

  await expect(
    page.getByText(/cancelled and refunded orders are never paid out/i).first(),
  ).toBeVisible();
  for (const state of ["Cancelled", "Refunded"]) {
    const link = page.getByRole("link", { name: new RegExp(`^${state}$`, "i") }).first();
    await expect(link).toBeVisible();
    const block = link.locator("..");
    await expect(block).toContainText(/net to you/i);
    await expect(block.getByText("—").last()).toBeVisible();
    await expect(block).not.toContainText(/400,00/);
  }
  await expectNoHorizontalOverflow(page);
});

for (const lang of ["de", "ar"]) {
  test(`finance header and breakdown fit 320px in ${lang}`, async ({ page }) => {
    await installApiMocks(page, { role: "provider" });
    await page.addInitScript((code) => localStorage.setItem("ga_language", code), lang);
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/dashboard/finance");
    await expect(page.locator("h1")).toBeVisible();
    if (lang === "ar") {
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    }
    await expectReadableText(page);
    await expectBannedCopyAbsent(page);
    await expectNoHorizontalOverflow(page);
    const refresh = page.getByRole("button", {
      name: lang === "de" ? /aktualisieren/i : /تحديث/i,
    });
    await expect(refresh).toBeVisible();
    const box = await refresh.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(43.5);
  });
}

test("finance mobile breakdown stacks without clipping and keeps no wallet wall", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await mockPayoutSettings(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await auditProviderPage(page, "/dashboard/finance", { heading: /finance/i });
  await expect(page.getByRole("heading", { name: /earnings & payouts/i })).toHaveCount(0);
  await expect(page.getByText(/^Orders by state$/i)).toBeVisible();
  await expect(page.getByText("Net to you").first()).toBeVisible();
  await page.goto("/dashboard/finance");
  await expect(page.locator(".ga-grid-4").first().locator(".ga-card")).toHaveCount(4);
});
