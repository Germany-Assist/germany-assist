import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

/**
 * Affiliate program browser specs (ADR 0014). The API is mocked; these specs
 * cover the referral landing, invite-only signup, the affiliate portal and
 * the admin oversight page.
 */

// Guest pages show the analytics consent banner; pre-answer it so it never
// intercepts clicks (same pattern as the guest-home specs).
const preanswerConsent = (page) =>
  page.addInitScript(() => {
    localStorage.setItem(
      "ga:analytics:consent:v1",
      JSON.stringify({ analytics: false, marketing: false, version: "1" }),
    );
  });

test.describe("referral landing /r/:code", () => {
  test("redirects valid referral codes to client signup", async ({ page }) => {
    await preanswerConsent(page);
    await installApiMocks(page, { role: "guest" });
    await page.goto("/r/refmock1234");
    await page.waitForURL("**/signup/client", { timeout: 10_000 });
  });

  test("shows an honest invalid-link page for unknown codes", async ({ page }) => {
    await preanswerConsent(page);
    await installApiMocks(page, { role: "guest" });
    await page.goto("/r/not-a-real-code");
    await expect(
      page.getByRole("heading", { name: /referral link is not valid/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /browse services/i })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});

test.describe("invite-only affiliate signup /affiliate-signup/:code", () => {
  test("shows an honest page for invalid invites", async ({ page }) => {
    await preanswerConsent(page);
    await installApiMocks(page, { role: "guest" });
    await page.goto("/affiliate-signup/does-not-exist");
    await expect(
      page.getByRole("heading", { name: /invitation is not available/i }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("creates an affiliate account from a valid invite", async ({ page }) => {
    const signupLog = [];
    await preanswerConsent(page);
    await installApiMocks(page, { role: "guest", affiliateSignupLog: signupLog });
    await page.goto("/affiliate-signup/valid-invite");

    await expect(
      page.getByRole("heading", { name: /create your affiliate account/i }),
    ).toBeVisible();

    await page.getByLabel(/first name/i).fill("Invited");
    await page.getByLabel(/last name/i).fill("Person");
    await page.getByLabel(/password/i).fill("Affiliate@2026");
    await page.getByRole("button", { name: /create affiliate account/i }).click();

    await expect(page.getByText(/check your inbox/i)).toBeVisible();
    expect(signupLog.length).toBe(1);
    expect(signupLog[0].inviteCode).toBe("valid-invite");
    expect(signupLog[0].email).toBe("invited@example.com");
  });
});

test.describe("affiliate portal", () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page, { role: "affiliate" });
  });

  test("overview shows the referral link, stats and threshold progress", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: /welcome back, fiona/i }),
    ).toBeVisible();
    // Referral link card is the primary tool.
    await expect(page.locator('input[readonly][value*="/r/refmock1234"]')).toBeVisible();
    await expect(page.getByText(/pending review/i).first()).toBeVisible();
    await expect(page.getByText(/payable balance/i).first()).toBeVisible();
    await expect(page.getByText(/of .* reached/i).first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("overview shows the orders-completed stat card (ADR 0018 D2)", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByText("Orders completed").first()).toBeVisible();
    await expect(
      page.getByText(/completed orders from your referrals/i).first(),
    ).toBeVisible();
    // The mock overview reports 2 completed orders next to 3 signups —
    // the two counts stay distinct.
    const card = page.locator(".ga-card", { hasText: "Orders completed" }).first();
    await expect(card.getByText("2", { exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("referrals page shows the funnel summary and anonymous table (ADR 0018 D1)", async ({ page }) => {
    await page.goto("/dashboard/referrals");
    await expect(
      page.getByRole("heading", { name: /your referrals/i }),
    ).toBeVisible();
    // Summary strip.
    await expect(page.getByText("Total signups")).toBeVisible();
    await expect(page.getByText("Orders placed")).toBeVisible();
    await expect(page.getByText("Conversion rate")).toBeVisible();
    await expect(page.getByText("50%")).toBeVisible();
    // Anonymous activity table: relative signup times, aggregate counts,
    // derived status — never names or emails.
    await expect(page.getByText(/days ago/i).first()).toBeVisible();
    await expect(page.getByText(/months ago/i).first()).toBeVisible();
    await expect(page.locator("tbody").getByText("Active")).toBeVisible();
    await expect(page.locator("tbody").getByText("Signed up")).toBeVisible();
    await expect(page.getByText(/anonymous by design/i)).toBeVisible();
    await expect(page.getByText("Carla Client")).toHaveCount(0);
    await expect(page.getByText(/client@example\.com/)).toHaveCount(0);
    await expectNoHorizontalScroll(page);
  });

  test("commissions page lists rows without client PII", async ({ page }) => {
    await page.goto("/dashboard/commissions");
    await expect(
      page.getByRole("heading", { name: /^commissions$/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Relocation package")).toBeVisible();
    await expect(page.getByText("Visa consultation")).toBeVisible();
    // Privacy: the mock rows carry no client names and none may appear.
    await expect(page.getByText(/client@example\.com/)).toHaveCount(0);
    await expectNoHorizontalScroll(page);
  });

  test("payouts page shows the threshold rule and saves bank details", async ({ page }) => {
    await page.goto("/dashboard/payouts");
    await expect(
      page.getByRole("heading", { name: /^payouts$/i }).first(),
    ).toBeVisible();
    await expect(page.getByText(/payout threshold/i).first()).toBeVisible();
    await expect(page.getByText(/roll(s)? over/i).first()).toBeVisible();

    await page.getByLabel(/bank name/i).fill("Test Bank");
    await page.getByLabel(/iban/i).fill("DE89370400440532013000");
    await page.getByLabel(/account holder/i).fill("Fiona Affiliate");
    await page.getByRole("button", { name: /save bank details/i }).click();
    await expect(page.getByText(/bank details saved/i)).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("guide page renders the program rules", async ({ page }) => {
    await page.goto("/dashboard/guide");
    await expect(
      page.getByRole("heading", { name: /affiliate guide/i }),
    ).toBeVisible();
    await expect(page.getByText(/how attribution works/i)).toBeVisible();
    await expect(page.getByText(/payout threshold and rollover/i)).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});

test.describe("affiliate referrals empty state (ADR 0018 D1)", () => {
  test("shows an honest empty state with a copy action", async ({ page }) => {
    await installApiMocks(page, { role: "affiliate", affiliateReferralsEmpty: true });
    await page.goto("/dashboard/referrals");
    await expect(
      page.getByRole("heading", { name: /your referrals/i }),
    ).toBeVisible();
    await expect(page.getByText(/no referrals yet/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /copy link/i })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});

test.describe("admin affiliate oversight /dashboard/affiliates", () => {
  test("admin sees affiliates and payout batches tabs", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/affiliates");
    await expect(
      page.getByRole("heading", { name: /^affiliates$/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Fiona Affiliate")).toBeVisible();
    // Invite links are super-admin only.
    await expect(page.getByRole("tab", { name: /invite links/i })).toHaveCount(0);

    await page.getByRole("tab", { name: /payout batches/i }).click();
    await expect(page.getByText("SEPA-2026-11-001")).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("admin opens the affiliate detail drawer with referral drill-down", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/affiliates");
    await page.getByText("Fiona Affiliate").first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/referred clients/i)).toBeVisible();
    await expect(dialog.getByText("Carla Client").first()).toBeVisible();
  });

  test("super admin generates an invite link", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.goto("/dashboard/affiliates");
    await page.getByRole("tab", { name: /invite links/i }).click();
    await page.getByLabel(/email \(optional/i).fill("new@example.com");
    await page.getByRole("button", { name: /generate invite/i }).click();
    await expect(page.getByText(/invite link created/i)).toBeVisible();
    await expect(
      page.locator('input[readonly][value*="/affiliate-signup/newinvite123"]'),
    ).toBeVisible();
  });

  test("admin marks a pending batch paid with a reference", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/affiliates");
    await page.getByRole("tab", { name: /payout batches/i }).click();
    await page.getByRole("button", { name: /mark as paid/i }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/bank transfer reference/i).fill("SEPA-2026-12-002");
    await dialog.getByRole("button", { name: /mark as paid/i }).click();
    await expect(page.getByText(/payout batch updated/i)).toBeVisible();
  });
});
