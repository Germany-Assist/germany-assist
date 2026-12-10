import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

test("guest is redirected from a private route with a return path", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/signin\?next=%2Fdashboard/);
  await expect(
    page.getByRole("heading", { name: /sign in to your account/i }),
  ).toBeVisible();
});

test("sign-in respects the next parameter", async ({ page }) => {
  await installApiMocks(page, { role: "client", authenticated: false });
  await page.goto("/signin?next=%2Fdashboard");

  await page.getByLabel(/email address/i).fill("client@example.com");
  await page.getByLabel(/^password$/i).fill("Client@2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: /good (morning|afternoon|evening), carla/i }),
  ).toBeVisible();
});

test("client sign-in lands on the personalised discovery home", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client", authenticated: false });
  await page.goto("/signin");

  await page.getByLabel(/email address/i).fill("client@example.com");
  await page.getByLabel(/^password$/i).fill("Client@2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: /good (morning|afternoon|evening), carla/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: /recommended services/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^all$/i }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("2FA challenge is required and completes", async ({ page }) => {
  await installApiMocks(page, {
    role: "provider",
    authenticated: false,
    twoFactor: true,
  });
  await page.goto("/signin");

  await page.getByLabel(/email address/i).fill("provider@example.com");
  await page.getByLabel(/^password$/i).fill("Provider@2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(
    page.getByRole("heading", { name: /two-factor authentication/i }),
  ).toBeVisible();
  await page.getByLabel(/code digit 1/i).focus();
  await page.keyboard.type("123456");
  await page.getByRole("button", { name: /verify and sign in/i }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
});

test("a verified email link lands on sign-in with a confirmation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/signin?verified=1&email=client%40example.com");

  const banner = page.getByRole("status");
  await expect(banner).toContainText(/email address verified/i);
  await expect(banner).toContainText(/can now sign in to your account/i);
});

test("an invalid verification link explains the problem on sign-in", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/signin?verified=error");

  await expect(page.getByRole("alert")).toContainText(
    /verification link is invalid/i,
  );
});

test("forgot-password OTP fits a 320px screen", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/forgot-password");

  await page.getByLabel(/email address/i).fill("client@example.com");
  await page.getByRole("button", { name: /send reset code/i }).click();

  await expect(page.getByText(/check your email/i)).toBeVisible();
  await expect(page.getByText(/verification code/i)).toBeVisible();
  await expectNoHorizontalScroll(page);
});
