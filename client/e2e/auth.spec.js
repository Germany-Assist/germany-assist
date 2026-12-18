import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  providerProfile,
} from "./support/mocks.js";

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

test("sign-in email field disables mobile autocapitalization", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/signin");

  await expect(page.getByLabel(/email address/i)).toHaveAttribute(
    "autocapitalize",
    "none",
  );
});

test("ADR 0016: an unverified account gets a verify state with resend instead of a generic failure", async ({
  page,
}) => {
  const resendLog = [];
  await installApiMocks(page, {
    role: "client",
    authenticated: false,
    loginUnverified: true,
    resendLog,
  });
  await page.goto("/signin");

  await page.getByLabel(/email address/i).fill("abandoned@example.com");
  await page.getByLabel(/^password$/i).fill("Client@2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  // No session is created and no generic error is shown.
  await expect(page).toHaveURL(/\/signin$/);
  await expect(
    page.getByRole("heading", { name: /verify your email address/i }),
  ).toBeVisible();
  await expect(page.getByText(/abandoned@example\.com/i).first()).toBeVisible();

  // The resend action hits the unauthenticated resend endpoint.
  await page
    .getByRole("button", { name: /resend verification email/i })
    .click();
  await expect(
    page.getByText(/verification email sent/i),
  ).toBeVisible();
  expect(resendLog).toEqual([{ email: "abandoned@example.com" }]);

  // Back returns to the credentials form.
  await page.getByRole("button", { name: /back to sign in/i }).click();
  await expect(
    page.getByRole("heading", { name: /sign in to your account/i }),
  ).toBeVisible();
});

test("ADR 0016: ?verified=pending shows the verify state with the email from the redirect", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client", authenticated: false });
  await page.goto("/signin?verified=pending&email=legacy%40example.com");

  await expect(
    page.getByRole("heading", { name: /verify your email address/i }),
  ).toBeVisible();
  await expect(page.getByText(/legacy@example\.com/i).first()).toBeVisible();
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
    page.getByRole("heading", { level: 1, name: /your current services/i }),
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

test("Google sign-in completes provider 2FA without creating a session early", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider", authenticated: false });

  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + 60 * 60,
      id: providerProfile.id,
    }),
  ).toString("base64url");
  const accessToken = `${header}.${payload}.test-signature`;

  let googleBody = null;
  let twoFactorBody = null;

  await page.addInitScript(() => {
    window.google = {
      accounts: {
        id: {
          initialize: (config) => {
            window.__googleCallback = config.callback;
          },
          renderButton: (container) => {
            const button = document.createElement("div");
            button.setAttribute("role", "button");
            button.textContent = "Google";
            button.addEventListener("click", () =>
              window.__googleCallback({ credential: "google-token" }),
            );
            container.appendChild(button);
          },
          prompt: () => {},
        },
      },
    };
  });

  await page.route("**/api/auth/google/signin", async (route) => {
    googleBody = route.request().postDataJSON();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        requires2fa: true,
        challengeToken: "google-challenge",
        email: providerProfile.email,
      }),
    });
  });

  await page.route("https://accounts.google.com/gsi/client", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: "",
    }),
  );

  await page.route("**/api/auth/login/2fa", async (route) => {
    twoFactorBody = route.request().postDataJSON();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user: providerProfile, accessToken }),
    });
  });

  await page.goto("/signin");
  await page
    .getByRole("button", { name: /sign in with google/i })
    .click();

  await expect(
    page.getByRole("heading", { name: /two-factor authentication/i }),
  ).toBeVisible();
  await expect(page.getByText(providerProfile.email).first()).toBeVisible();
  await expect(page).toHaveURL(/\/signin/);

  await page.getByLabel(/code digit 1/i).focus();
  await page.keyboard.type("123456");
  await page.getByRole("button", { name: /verify and sign in/i }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  expect(googleBody).toEqual({
    payload: { credential: "google-token", rememberMe: true },
  });
  expect(twoFactorBody).toEqual({
    challengeToken: "google-challenge",
    code: "123456",
  });
});

test("an invalid Google credential shows the real error without creating a session", async ({
  page,
}) => {
  await installApiMocks(page, {
    role: "guest",
    authenticated: false,
    googleLoginError: "Google sign-in failed",
    googleLoginErrorStatus: 401,
  });
  await page.addInitScript(() => {
    window.google = {
      accounts: {
        id: {
          initialize: (config) => {
            window.__googleCallback = config.callback;
          },
          renderButton: (container) => {
            const button = document.createElement("div");
            button.setAttribute("role", "button");
            button.textContent = "Google";
            button.addEventListener("click", () =>
              window.__googleCallback({ credential: "bad-google-token" }),
            );
            container.appendChild(button);
          },
          prompt: () => {},
        },
      },
    };
  });

  await page.goto("/signin");
  await page
    .getByRole("button", { name: /sign in with google/i })
    .click();

  await expect(page).toHaveURL(/\/signin$/);
  const alert = page.getByRole("alert");
  await expect(alert).toContainText(/google sign-in failed/i);
  await expect(alert).not.toContainText(/no session/i);
  expect(
    await page.evaluate(() => sessionStorage.getItem("ga:session-hint")),
  ).toBeNull();
  await expect(
    page.getByRole("heading", { name: /sign in to your account/i }),
  ).toBeVisible();
});

test("Google Identity Services loads only when a Google button mounts", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.route("https://accounts.google.com/**", (route) => route.abort());
  const gsiRequests = [];
  page.on("request", (request) => {
    if (request.url().startsWith("https://accounts.google.com/gsi/client")) {
      gsiRequests.push(request.url());
    }
  });

  await page.goto("/");
  await expect(page.locator("main h1").first()).toBeVisible();
  await page.waitForTimeout(200);
  expect(gsiRequests).toHaveLength(0);
  await expect(
    page.locator('script[src*="accounts.google.com/gsi/client"]'),
  ).toHaveCount(0);

  await page.goto("/services");
  await expect(page.locator("main")).toBeVisible();
  await page.waitForTimeout(200);
  expect(gsiRequests).toHaveLength(0);
  await expect(
    page.locator('script[src*="accounts.google.com/gsi/client"]'),
  ).toHaveCount(0);

  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/signin");
  await expect(
    page.getByRole("heading", { name: /sign in to your account/i }),
  ).toBeVisible();
  await expect
    .poll(() => gsiRequests.length, { timeout: 5000 })
    .toBeGreaterThan(0);

  // An ad blocker/offline abort of the GIS script still yields an inline
  // unavailable alert instead of an uncaught error.
  await page
    .getByRole("button", { name: /sign in with google/i })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    /google sign-in is unavailable/i,
  );
  expect(pageErrors).toEqual([]);
});

test("signing out clears a pending Google signup ticket", async ({ page }) => {
  await installApiMocks(page, { role: "client" });
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "ga:google-signup:v1",
      JSON.stringify({
        signupTicket: "pending-ticket",
        profile: {
          email: "pending.google@example.com",
          firstName: "Pending",
          lastName: "Google",
          profilePicture: { url: null },
        },
      }),
    );
  });
  await page.goto("/");

  await page
    .getByRole("button", { name: /open account menu/i })
    .click();
  await page.getByRole("menuitem", { name: /^sign out$/i }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect
    .poll(() =>
      page.evaluate(() => sessionStorage.getItem("ga:google-signup:v1")),
    )
    .toBeNull();
});

test("Google sign-in for a new account opens the role chooser without a session", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest", authenticated: false });
  await page.addInitScript(() => {
    window.google = {
      accounts: {
        id: {
          initialize: (config) => {
            window.__googleCallback = config.callback;
          },
          renderButton: (container) => {
            const button = document.createElement("div");
            button.setAttribute("role", "button");
            button.textContent = "Google";
            button.addEventListener("click", () =>
              window.__googleCallback({ credential: "google-token" }),
            );
            container.appendChild(button);
          },
          prompt: () => {},
        },
      },
    };
  });

  await page.goto("/signin");
  await page
    .getByRole("button", { name: /sign in with google/i })
    .click();

  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByText(/continuing with google/i)).toBeVisible();
  await expect(page.getByText("greta.google@example.com")).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /how will you use germany assist/i,
    }),
  ).toBeVisible();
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
  await expect(
    page.getByText("Verification code", { exact: true }),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("password reset email link verifies once and completes with the exchanged token", async ({
  page,
}) => {
  const TOKEN = "0123456789abcdef0123456789abcdef";
  const EXCHANGED_TOKEN = "fedcba9876543210fedcba9876543210";
  const verifyLog = [];
  const confirmLog = [];
  await installApiMocks(page, {
    role: "guest",
    verifyResetCodeLog: verifyLog,
    resetPasswordConfirmLog: confirmLog,
    resetNewToken: EXCHANGED_TOKEN,
  });

  await page.goto(`/forgot-password?token=${TOKEN}`);

  await expect(
    page.getByRole("heading", { level: 1, name: /create new password/i }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/forgot-password$/);
  expect(verifyLog).toEqual([{ code: TOKEN }]);

  await page.getByLabel(/^new password/i).fill("ResetPass@2026");
  await page.getByLabel(/^confirm password/i).fill("ResetPass@2026");
  await page.getByRole("button", { name: /^reset password$/i }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: /^password reset$/i }),
  ).toBeVisible();
  expect(confirmLog).toEqual([
    { token: EXCHANGED_TOKEN, password: "ResetPass@2026" },
  ]);
});

test("expired or invalid password reset links explain the problem and keep the email step usable", async ({
  page,
}) => {
  const verifyLog = [];
  await installApiMocks(page, {
    role: "guest",
    verifyResetCodeLog: verifyLog,
    verifyResetCodeError: "Code expired",
    verifyResetCodeErrorStatus: 403,
  });

  await page.goto("/forgot-password?token=0123456789abcdef0123456789abcdef");

  await expect(page.getByRole("alert")).toContainText(/code expired/i);
  await expect(
    page.getByRole("heading", { level: 1, name: /forgot your password/i }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/forgot-password$/);
  expect(verifyLog).toHaveLength(1);
  await expect(page.getByLabel(/email address/i)).toBeVisible();
});
