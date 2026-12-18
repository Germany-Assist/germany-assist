import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const pathnameOf = (request) => new URL(request.url()).pathname;

// Counts /api/auth/refresh-token calls from before page load so a test can
// baseline after boot and prove whether a form submission triggered a refresh.
const watchRefreshRequests = (page) => {
  const requests = [];
  page.on("request", (request) => {
    if (pathnameOf(request) === "/api/auth/refresh-token") {
      requests.push(request);
    }
  });
  return requests;
};

// Asserts the input carries aria-invalid and that its aria-describedby
// resolves to a visible role="alert" element with the expected copy.
const expectInlineFieldError = async (page, input, message) => {
  await expect(input).toHaveAttribute("aria-invalid", "true");
  const describedBy = await input.getAttribute("aria-describedby");
  expect(describedBy).toBeTruthy();
  const errorId = describedBy.split(" ").pop();
  const alert = page.locator(`[id="${errorId}"]`);
  await expect(alert).toHaveAttribute("role", "alert");
  await expect(alert).toHaveText(message);
  await expect(alert).toBeVisible();
};

test.describe("password setup — client profile (account without a password)", () => {
  test("client sends a code and sets a first password", async ({
    page,
  }) => {
    const codeLog = [];
    const setupLog = [];
    await installApiMocks(page, {
      role: "client",
      profile: { hasPassword: false },
      passwordSetupCodeLog: codeLog,
      passwordSetupLog: setupLog,
    });
    await page.goto("/dashboard/profile");

    // Setup mode replaces the change form entirely.
    await expect(
      page.getByRole("heading", { name: "Set up a password" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Change password" }),
    ).toHaveCount(0);
    await expect(page.getByLabel(/current password/i)).toHaveCount(0);
    await expect(
      page.getByText(/this account has no password yet/i),
    ).toBeVisible();
    await expect(
      page.getByText(/valid for 10 minutes and can be used once/i),
    ).toBeVisible();

    // Send the one-time code.
    const [codeRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" &&
          pathnameOf(request) === "/api/auth/password-setup/code",
      ),
      page.getByRole("button", { name: "Send code" }).click(),
    ]);
    expect(codeRequest.postDataJSON()).toEqual({ locale: "en" });
    await expect(
      page.getByText(
        "A 6-digit code was sent to client@example.com. It is valid for 10 minutes.",
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Send a new code" }),
    ).toBeVisible();

    // Client-side validation fires before any request.
    await page.getByRole("button", { name: "Set password" }).click();
    await expect(
      page.getByText("Enter the 6-digit code from the email."),
    ).toBeVisible();
    expect(setupLog).toHaveLength(0);

    await page.getByLabel("Email code").fill("123456");
    await page.getByLabel(/^new password/i).fill("NewPass@2026");
    await page.getByLabel(/confirm new password/i).fill("NewPass@2026");
    const [setupRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "PUT" &&
          pathnameOf(request) === "/api/auth/password-setup",
      ),
      page.getByRole("button", { name: "Set password" }).click(),
    ]);
    expect(setupRequest.postDataJSON()).toEqual({
      code: "123456",
      newPassword: "NewPass@2026",
    });

    // Success state: confirmation plus the form flips to change mode.
    await expect(
      page.getByText(
        "Password set. You can now sign in with your email and this password.",
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Change password" }),
    ).toBeVisible();
    await expect(page.getByLabel(/current password/i)).toBeVisible();
    expect(codeLog).toEqual([{ locale: "en" }]);
    expect(setupLog).toEqual([
      { code: "123456", newPassword: "NewPass@2026" },
    ]);
  });

  test("TOTP field appears when required and is sent with the setup request", async ({
    page,
  }) => {
    const setupLog = [];
    await installApiMocks(page, {
      role: "client",
      profile: { hasPassword: false },
      passwordSetupRequiresTotp: true,
      passwordSetupLog: setupLog,
    });
    await page.goto("/dashboard/profile");

    await page.getByRole("button", { name: "Send code" }).click();
    const totp = page.getByLabel("Authenticator or recovery code");
    await expect(totp).toBeVisible();

    // Missing TOTP blocks submission client-side.
    await page.getByLabel("Email code").fill("123456");
    await page.getByLabel(/^new password/i).fill("NewPass@2026");
    await page.getByLabel(/confirm new password/i).fill("NewPass@2026");
    await page.getByRole("button", { name: "Set password" }).click();
    await expect(
      page.getByText("Enter your authenticator or recovery code to continue."),
    ).toBeVisible();
    expect(setupLog).toHaveLength(0);

    await totp.fill("987654");
    const [setupRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "PUT" &&
          pathnameOf(request) === "/api/auth/password-setup",
      ),
      page.getByRole("button", { name: "Set password" }).click(),
    ]);
    expect(setupRequest.postDataJSON()).toEqual({
      code: "123456",
      newPassword: "NewPass@2026",
      totpCode: "987654",
    });
  });

  test("expired setup code maps to a localized inline error under the code field", async ({
    page,
  }) => {
    const refreshRequests = watchRefreshRequests(page);
    await installApiMocks(page, {
      role: "client",
      profile: { hasPassword: false },
      passwordSetupError: "Setup code expired",
      passwordSetupErrorCode: "EXPIRED_PASSWORD_SETUP_CODE",
      passwordSetupErrorStatus: 403,
    });
    await page.goto("/dashboard/profile");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(
      page.getByText(/A 6-digit code was sent to client@example\.com/),
    ).toBeVisible();
    const baseline = refreshRequests.length;

    const codeInput = page.getByLabel("Email code");
    await codeInput.fill("123456");
    await page.getByLabel(/^new password/i).fill("NewPass@2026");
    await page.getByLabel(/confirm new password/i).fill("NewPass@2026");
    await page.getByRole("button", { name: "Set password" }).click();

    const message =
      "This code has expired. Request a new code and try again.";
    await expectInlineFieldError(page, codeInput, message);
    // Setup failures are non-401: no session refresh is attempted.
    expect(refreshRequests.length).toBe(baseline);
  });

  test("setup form fits 320px without horizontal scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await installApiMocks(page, {
      role: "client",
      profile: { hasPassword: false },
      passwordSetupRequiresTotp: true,
    });
    await page.goto("/dashboard/profile");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(
      page.getByLabel("Authenticator or recovery code"),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});

test.describe("password setup — provider settings (account without a password)", () => {
  test("provider sends a code and sets a first password", async ({
    page,
  }) => {
    const codeLog = [];
    const setupLog = [];
    await installApiMocks(page, {
      role: "provider",
      profile: { hasPassword: false },
      passwordSetupCodeLog: codeLog,
      passwordSetupLog: setupLog,
    });
    await page.goto("/dashboard/settings");

    await expect(
      page.getByRole("heading", { name: "Set up a password" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Change password" }),
    ).toHaveCount(0);

    const [codeRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" &&
          pathnameOf(request) === "/api/auth/password-setup/code",
      ),
      page.getByRole("button", { name: "Send code" }).click(),
    ]);
    expect(codeRequest.postDataJSON()).toEqual({ locale: "en" });
    await expect(
      page.getByText(
        "A 6-digit code was sent to provider@example.com. It is valid for 10 minutes.",
      ),
    ).toBeVisible();

    await page.getByLabel("Email code").fill("123456");
    await page.getByLabel(/^new password/i).fill("NewPass@2026");
    await page.getByLabel(/confirm new password/i).fill("NewPass@2026");
    const [setupRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "PUT" &&
          pathnameOf(request) === "/api/auth/password-setup",
      ),
      page.getByRole("button", { name: "Set password" }).click(),
    ]);
    expect(setupRequest.postDataJSON()).toEqual({
      code: "123456",
      newPassword: "NewPass@2026",
    });

    await expect(
      page.getByText(
        "Password set. You can now sign in with your email and this password.",
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Change password" }),
    ).toBeVisible();
    expect(codeLog).toEqual([{ locale: "en" }]);
    expect(setupLog).toEqual([
      { code: "123456", newPassword: "NewPass@2026" },
    ]);
  });
});

test.describe("wrong current password — inline error, no session refresh", () => {
  test("client form shows the error beneath the current field with aria wiring and no refresh", async ({
    page,
  }) => {
    const refreshRequests = watchRefreshRequests(page);
    await installApiMocks(page, {
      role: "client",
      changePasswordError: "Invalid current password",
      changePasswordErrorCode: "INVALID_CURRENT_PASSWORD",
      changePasswordErrorStatus: 401,
    });
    await page.goto("/dashboard/profile");

    const current = page.getByLabel(/current password/i);
    const confirm = page.getByLabel(/confirm new password/i);
    await expect(current).toBeVisible();
    const baseline = refreshRequests.length;

    await current.fill("WrongPass@2026");
    await page.getByLabel(/^new password/i).fill("NewPass@2026");
    await confirm.fill("NewPass@2026");
    await page.getByRole("button", { name: /update password/i }).click();

    const message = "Your current password is incorrect.";
    await expectInlineFieldError(page, current, message);
    // Never attached to the confirmation field, never duplicated as a notice.
    await expect(confirm).not.toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText(message, { exact: true })).toHaveCount(1);
    // INVALID_CURRENT_PASSWORD bypasses the refresh/retry path.
    expect(refreshRequests.length).toBe(baseline);
  });

  test("provider form shows the error beneath the current field with aria wiring and no refresh", async ({
    page,
  }) => {
    const refreshRequests = watchRefreshRequests(page);
    await installApiMocks(page, {
      role: "provider",
      changePasswordError: "Invalid current password",
      changePasswordErrorCode: "INVALID_CURRENT_PASSWORD",
      changePasswordErrorStatus: 401,
    });
    await page.goto("/dashboard/settings");

    const current = page.getByLabel(/current password/i);
    const confirm = page.getByLabel(/confirm new password/i);
    await expect(current).toBeVisible();
    const baseline = refreshRequests.length;

    await current.fill("WrongPass@2026");
    await page.getByLabel(/^new password/i).fill("NewPass@2026");
    await confirm.fill("NewPass@2026");
    await page.getByRole("button", { name: /update password/i }).click();

    const message = "Your current password is incorrect.";
    await expectInlineFieldError(page, current, message);
    await expect(confirm).not.toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText(message, { exact: true })).toHaveCount(1);
    expect(refreshRequests.length).toBe(baseline);
  });

  test("control: a 401 without the stable code still attempts a refresh and retries", async ({
    page,
  }) => {
    const refreshRequests = watchRefreshRequests(page);
    await installApiMocks(page, { role: "client" });
    let attempts = 0;
    // Registered after installApiMocks so it intercepts the PUT first.
    await page.route("**/api/auth/changePassword", (route) => {
      if (route.request().method() !== "PUT") return route.fallback();
      attempts += 1;
      if (attempts === 1) {
        return json(route, { message: "Unauthorized" }, 401);
      }
      return json(route, { success: true });
    });

    await page.goto("/dashboard/profile");
    const current = page.getByLabel(/current password/i);
    await expect(current).toBeVisible();
    const baseline = refreshRequests.length;

    await current.fill("Client@2026");
    await page.getByLabel(/^new password/i).fill("NewPass@2026");
    await page.getByLabel(/confirm new password/i).fill("NewPass@2026");
    await page.getByRole("button", { name: /update password/i }).click();

    // The generic 401 went through refresh and the retried PUT succeeded.
    await expect(page.getByText("Password updated.")).toBeVisible();
    expect(refreshRequests.length).toBe(baseline + 1);
    expect(attempts).toBe(2);
  });

  test("hasPassword true keeps the change form (backward compatibility)", async ({
    page,
  }) => {
    await installApiMocks(page, {
      role: "client",
      profile: { hasPassword: true },
    });
    await page.goto("/dashboard/profile");
    await expect(
      page.getByRole("heading", { name: "Change password" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Set up a password" }),
    ).toHaveCount(0);
    await expect(page.getByLabel(/current password/i)).toBeVisible();
  });
});

test.describe("server validation (422) — inline field mapping in provider settings", () => {
  const POLICY_COPY =
    "Use at least 8 characters with uppercase and lowercase letters, a number and a special character.";

  test("change form: a 422 newPassword error renders inline under newPassword (trim edge)", async ({
    page,
  }) => {
    const log = [];
    await installApiMocks(page, {
      role: "provider",
      changePasswordLog: log,
      changePasswordValidationErrors: [
        {
          path: "newPassword",
          msg: "The New Password must contain at least one special character",
        },
      ],
    });
    await page.goto("/dashboard/settings");

    const current = page.getByLabel(/current password/i);
    const next = page.getByLabel(/^new password/i);
    const confirm = page.getByLabel(/confirm new password/i);
    await expect(current).toBeVisible();

    // The client accepts a trailing space as the only "special" character…
    await current.fill("CurrentPass1!");
    await next.fill("Abcdef1 ");
    await confirm.fill("Abcdef1 ");
    await page.getByRole("button", { name: /update password/i }).click();

    // …so the request goes out untrimmed and the server (which trims before
    // validating) answers 422 with a field error for newPassword.
    expect(log).toHaveLength(1);
    expect(log[0]).toEqual({
      password: "CurrentPass1!",
      newPassword: "Abcdef1 ",
    });

    // Localized policy copy appears inline under newPassword, with aria
    // wiring and focus moved to the first invalid field.
    await expectInlineFieldError(page, next, POLICY_COPY);
    await expect(next).toBeFocused();
    await expect(current).not.toHaveAttribute("aria-invalid", "true");
    await expect(confirm).not.toHaveAttribute("aria-invalid", "true");
    // The toast fallback stays silent: the raw English server message is
    // never rendered.
    await expect(
      page.getByText(/The New Password must contain/i),
    ).toHaveCount(0);
  });

  test("setup form: a 422 newPassword error renders inline under newPassword", async ({
    page,
  }) => {
    await installApiMocks(page, {
      role: "provider",
      profile: { hasPassword: false },
      passwordSetupValidationErrors: [
        {
          path: "newPassword",
          msg: "The New Password must be at least 8 characters long",
        },
      ],
    });
    await page.goto("/dashboard/settings");

    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel("Email code").fill("123456");
    const next = page.getByLabel(/^new password/i);
    await next.fill("NewPass@2026");
    await page.getByLabel(/confirm new password/i).fill("NewPass@2026");
    await page.getByRole("button", { name: "Set password" }).click();

    await expectInlineFieldError(page, next, POLICY_COPY);
    await expect(next).toBeFocused();
    await expect(
      page.getByText(/The New Password must be at least/i),
    ).toHaveCount(0);
  });

  test("setup form: a 422 code error renders inline under the code field", async ({
    page,
  }) => {
    await installApiMocks(page, {
      role: "provider",
      profile: { hasPassword: false },
      passwordSetupValidationErrors: [
        { path: "code", msg: "Code is required" },
      ],
    });
    await page.goto("/dashboard/settings");

    await page.getByRole("button", { name: "Send code" }).click();
    const code = page.getByLabel("Email code");
    await code.fill("123456");
    await page.getByLabel(/^new password/i).fill("NewPass@2026");
    await page.getByLabel(/confirm new password/i).fill("NewPass@2026");
    await page.getByRole("button", { name: "Set password" }).click();

    await expectInlineFieldError(
      page,
      code,
      "Enter the 6-digit code from the email.",
    );
    await expect(code).toBeFocused();
    await expect(page.getByText(/^Code is required$/)).toHaveCount(0);
  });
});
