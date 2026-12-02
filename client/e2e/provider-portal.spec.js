import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

test("provider dashboard is live and honest", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard");

  await expect(
    page.getByRole("heading", { name: /welcome back, pia/i }),
  ).toBeVisible();
  await expect(page.getByText(/available balance/i).first()).toBeVisible();
  await expect(page.getByText(/escrow/i).first()).toBeVisible();
});

test("verification centre uses real data instead of mock documents", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/verification");

  await expect(
    page.getByRole("heading", { name: /verification centre/i }),
  ).toBeVisible();
  await expect(page.getByText(/nothing submitted yet/i)).toBeVisible();
  await expect(page.getByText(/passport_2024\.pdf/i)).toHaveCount(0);
  await expect(page.getByText(/proof of residence expired/i)).toHaveCount(0);
});

test("finance does not show a fabricated bank account", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/finance");

  await expect(page.getByRole("heading", { name: /^finance$/i })).toBeVisible();
  await expect(page.getByText(/1\.200,00\s*€/).first()).toBeVisible();
  await expect(page.getByText(/Deutsche Bank ···4821/i)).toHaveCount(0);
  await expect(page.getByText(/no payout account is saved/i)).toBeVisible();
});

test("provider order detail shows client and EUR amount", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/orders");

  await expect(page.getByRole("heading", { name: /^orders$/i }).first()).toBeVisible();
  await page.getByRole("link", { name: /#ord_1/i }).first().click();

  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
  await expect(
    page.getByRole("heading", { name: /order #ord_1/i }),
  ).toBeVisible();
  await expect(page.getByText(/carla client/i).first()).toBeVisible();
  await expect(page.getByText(/49,00\s*€/).first()).toBeVisible();
});

test("provider notifications open the related item", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/notifications");

  await expect(
    page.getByRole("heading", { name: /^notifications$/i }).first(),
  ).toBeVisible();
  await expect(page.locator(".ga-tab.active")).toContainText(/unread/i);
  await page
    .getByRole("button", { name: /your order was updated/i })
    .click();

  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
});

test("provider can enrol a real TOTP authenticator", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/settings");

  await expect(
    page.getByRole("heading", { name: /^settings$/i }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: /set up authenticator app/i }).click();

  await expect(page.getByText(/setup secret/i)).toBeVisible();
  await expect(
    page.getByText("JBSWY3DPEHPK3PXP", { exact: true }),
  ).toBeVisible();
  await page.getByLabel(/6-digit code/i).fill("123456");
  await page.getByRole("button", { name: /verify and enable/i }).click();

  await expect(
    page.getByText(/two-factor authentication is now enabled/i),
  ).toBeVisible();
  await expect(page.getByText(/AAAA-BBBB/)).toBeVisible();
});

test("provider portal has an accessible mobile drawer", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");

  const trigger = page.getByRole("button", { name: /open navigation menu/i });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(
    page.getByRole("complementary", { name: /provider portal navigation/i }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("public provider profile shows verification and services", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/service-provider/7");

  await expect(
    page.getByRole("heading", { level: 1, name: /pia provider/i }),
  ).toBeVisible();
  await expect(page.getByText(/verified/i).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /relocation package/i }).first()).toBeVisible();
});

test("guest booking redirects to sign-in and prices are EUR", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/service/srv_1");

  await expect(page.getByText(/49,00\s*€/).first()).toBeVisible();
  await expect(page.getByText(/\$/)).toHaveCount(0);
  await page.getByRole("button", { name: /^book now$/i }).click();
  await expect(page).toHaveURL(/\/signin\?next=%2Fservice%2Fsrv_1/);
});
