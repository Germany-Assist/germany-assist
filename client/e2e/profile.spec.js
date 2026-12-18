import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  clientProfile,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const providerBusinessProfile = (overrides = {}) => ({
  id: 7,
  name: "Pia Provider",
  about: "Relocation advice for newcomers in Germany.",
  description: "Relocation advice for newcomers in Germany.",
  phoneNumber: "+49 30 1234567",
  email: "studio@provider.example",
  image: null,
  isVerified: true,
  rating: 4.8,
  totalReviews: 2,
  type: "company",
  legalName: "Pia Provider GmbH",
  registrationNumber: "HRB 12345",
  vatId: "DE123456789",
  legalAddress: "Musterstraße 1",
  city: "Berlin",
  country: "Germany",
  timezone: "Europe/Berlin",
  badges: [],
  ...overrides,
});

test.describe("profile pages across roles", () => {
  test("client profile renders one heading and the rebuilt account hub", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    await page.goto("/dashboard/profile");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: /your profile/i }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /carla client/i })).toBeVisible();

    // Existing photo control stays wired and working.
    await expect(page.locator("#profile-photo")).toHaveCount(1);

    // Relocation profile pulls from the onboarding endpoint.
    await expect(
      page.getByRole("heading", { level: 2, name: /relocation profile/i }),
    ).toBeVisible();
    await expect(page.getByText("Skilled worker")).toBeVisible();
    await expect(page.getByText("Ready to apply")).toBeVisible();
    await expect(page.getByText("Berlin").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /edit answers/i })).toHaveAttribute(
      "href",
      "/onboarding",
    );

    // Identity verification card shows the real request status and path.
    await expect(page.getByRole("heading", { level: 2, name: /identity verification/i })).toBeVisible();
    await expect(page.getByText("Under review").first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: /open verification centre/i }),
    ).toHaveAttribute("href", "/dashboard/verification");

    // Account details are a read-only record with an actionable support path
    // that carries the origin and category into the report form.
    await expect(page.getByRole("heading", { level: 2, name: /account details/i })).toBeVisible();
    const contactSupport = page.getByRole("link", { name: /contact support/i });
    const contactSupportHref = await contactSupport.getAttribute("href");
    expect(contactSupportHref).toBeTruthy();
    const contactSupportUrl = new URL(contactSupportHref, "http://localhost");
    expect(contactSupportUrl.pathname).toBe("/dashboard/report");
    expect(contactSupportUrl.searchParams.get("from")).toBe("/dashboard/profile");
    expect(contactSupportUrl.searchParams.get("category")).toBe("account");
    const contactSupportBox = await contactSupport.boundingBox();
    expect(contactSupportBox).not.toBeNull();
    expect(contactSupportBox.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByText("Account type", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Not provided", { exact: true })).toHaveCount(0);

    // Removed filler: useful links, saved services preview and refresh action.
    await expect(page.getByText(/useful links/i)).toHaveCount(0);
    await expect(page.getByText(/saved services/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^refresh$/i })).toHaveCount(0);
  });

  test("client password form validates mismatch and updates through the API", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    await page.goto("/dashboard/profile");
    const current = page.getByLabel(/current password/i);
    const next = page.getByLabel(/^new password/i);
    const confirm = page.getByLabel(/confirm new password/i);

    await current.fill("Client@2026");
    await next.fill("NewPass@2026");
    await confirm.fill("Different@2026");
    await page.getByRole("button", { name: /update password/i }).click();
    await expect(page.getByText(/new passwords do not match/i)).toBeVisible();

    await confirm.fill("NewPass@2026");
    const put = page.waitForRequest(
      (request) =>
        request.method() === "PUT" &&
        /\/api\/auth\/changePassword$/.test(new URL(request.url()).pathname),
    );
    await page.getByRole("button", { name: /update password/i }).click();
    const request = await put;
    expect(request.postDataJSON()).toEqual({
      password: "Client@2026",
      newPassword: "NewPass@2026",
    });
    await expect(page.getByText("Password updated.")).toBeVisible();
    await expect(current).toHaveValue("");
    await expect(next).toHaveValue("");
    await expect(confirm).toHaveValue("");
  });

  test("client unverified state is gated to the sign-in verification-pending path", async ({
    page,
  }) => {
    const resendLog = [];
    await installApiMocks(page, { role: "client", resendLog });
    await page.route(/\/api\/auth\/profile$/, (route) =>
      json(route, { ...clientProfile, isVerified: false }),
    );

    await page.goto("/dashboard/profile");
    // ADR 0016: an authenticated but unverified account (e.g. a legacy
    // session) never renders a protected page. RequireAuth sends it to the
    // sign-in verification-pending state, which keeps a working resend path.
    await expect(page).toHaveURL(
      /\/signin\?verified=pending&email=client%40example\.com/,
    );
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /verify your email address/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(/client@example\.com is not verified yet/i),
    ).toBeVisible();

    await page
      .getByRole("button", { name: /^resend verification email$/i })
      .click();
    await expect.poll(() => resendLog.length).toBe(1);
    expect(resendLog[0]).toEqual({ email: "client@example.com" });
    await expect(
      page.getByText("Verification email sent. Check your inbox."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /resend verification email \(\d+s\)/i }),
    ).toBeDisabled();
  });

  test("provider profile is rebuilt, truthful and keeps private details separate", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider" });
    await page.route(/\/api\/verification-requests\/provider\/profile$/, (route) =>
      json(route, {
        success: true,
        data: [
          {
            id: "cat_valid",
            type: "category",
            status: "approved",
            relatedId: "stale-id",
            categoryLabel: "Relocation",
            assets: [],
          },
          {
            id: "cat_stale",
            type: "category",
            status: "approved",
            relatedId: "missing-id",
            assets: [],
          },
        ],
      }),
    );

    await page.goto("/dashboard/profile");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: /my profile/i })).toBeVisible();

    // The duplicate Services tab is gone; the live count links to My Services.
    await expect(page.getByRole("button", { name: /^services/i })).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /live services/i }),
    ).toHaveAttribute("href", "/dashboard/services");
    await expect(page.getByText("Live services", { exact: true })).toBeVisible();

    // Resolved categories render; stale ones are suppressed, never "Category".
    await expect(page.getByText("Relocation", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Category", { exact: true })).toHaveCount(0);

    // Approved verification with no badges yet explains automatic awards
    // instead of offering "Start verification".
    const badgesCard = page
      .locator(".ga-card")
      .filter({
        has: page.getByRole("heading", { name: /verification & badges/i }),
      });
    await expect(
      badgesCard.getByText(/qualification badges are awarded automatically/i),
    ).toBeVisible();
    await expect(
      badgesCard.getByRole("link", { name: /start verification/i }),
    ).toHaveCount(0);
    const badgesVerificationLink = badgesCard
      .getByRole("link", { name: /open verification centre/i })
      .last();
    await expect(badgesVerificationLink).toHaveAttribute(
      "href",
      "/dashboard/verification",
    );
    const badgesLinkBox = await badgesVerificationLink.boundingBox();
    expect(badgesLinkBox).not.toBeNull();
    expect(badgesLinkBox.height).toBeGreaterThanOrEqual(43.5);

    // Private card contains private fields; About card does not.
    const aboutCard = page
      .locator(".ga-card")
      .filter({ has: page.getByRole("heading", { name: /about you/i }) });
    await expect(aboutCard).toContainText(/verified relocation specialist/i);
    await expect(aboutCard.getByText(/studio@provider\.example/i)).toHaveCount(0);

    const privateCard = page
      .locator(".ga-card")
      .filter({
        has: page.getByRole("heading", { name: /private business details/i }),
      });
    await expect(privateCard).toContainText("provider@example.com");
    await expect(privateCard).toContainText("HRB 12345");
    await expect(privateCard).toContainText("DE123456789");
  });

  test("provider without approved verification keeps Start verification for badges", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider" });
    await page.route(/\/api\/verification-requests\/provider\/profile$/, (route) =>
      json(route, { success: true, data: [] }),
    );
    await page.goto("/dashboard/profile");

    const badgesCard = page
      .locator(".ga-card")
      .filter({
        has: page.getByRole("heading", { name: /verification & badges/i }),
      });
    await expect(
      badgesCard.getByText(/no qualification badges yet/i),
    ).toBeVisible();
    await expect(
      badgesCard.getByRole("link", { name: /start verification/i }).first(),
    ).toHaveAttribute("href", "/dashboard/verification");
  });

  test("provider edit modal keeps footer in viewport, counts bio and guards discard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "provider" });
    await page.route(/\/api\/serviceProvider\/me\/profile$/, (route) =>
      json(route, providerBusinessProfile()),
    );

    await page.goto("/dashboard/profile");
    await page.getByRole("button", { name: /^edit profile$/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const saveButton = dialog.getByRole("button", { name: /save changes/i });
    await expect(saveButton).toBeInViewport();
    const saveBox = await saveButton.boundingBox();
    expect(saveBox).not.toBeNull();
    expect(saveBox.y + saveBox.height).toBeLessThanOrEqual(900);

    await expect(dialog.getByLabel(/^timezone/i)).toHaveValue("Europe/Berlin");
    const bio = dialog.getByLabel(/^bio$/i);
    await bio.fill("Short");
    await expect(dialog.getByText("5/600")).toBeVisible();

    // Unsaved changes require an in-modal confirmation before closing.
    await dialog.getByRole("button", { name: /^cancel$/i }).click();
    await expect(
      dialog.getByText(/discard your unsaved profile changes/i),
    ).toBeVisible();
    await dialog.getByRole("button", { name: /keep editing/i }).click();
    await expect(dialog.getByRole("button", { name: /save changes/i })).toBeVisible();

    // The timezone control is a select, not a free-text input.
    const timezoneTag = await dialog
      .getByLabel(/^timezone/i)
      .evaluate((node) => node.tagName);
    expect(timezoneTag).toBe("SELECT");

    // Field-level validation stays inside the dialog.
    await dialog.getByLabel(/^business email/i).fill("not-an-email");
    await saveButton.click();
    await expect(
      dialog.getByText("Enter a valid business email address."),
    ).toBeVisible();
  });

  test("provider representative sees read-only context and no edit action", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider_rep" });
    await page.goto("/dashboard/profile");

    await expect(
      page.getByText(/only the owner account can edit this business profile/i),
    ).toBeVisible();
    await expect(page.getByText(/team representative/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /edit profile/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^edit$/i })).toHaveCount(0);
    await expect(page.getByText(/profile setup/i)).toHaveCount(0);
  });

  test("admin profile is rebuilt with formatted data and keyboard-operable photo control", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/profile");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: /^profile$/i })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /ada admin/i })).toBeVisible();
    await expect(page.getByText("Admin", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("admin", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/01 Jan 1990/)).toBeVisible();
    await expect(page.getByText(/1990-01-01T00:00:00\.000Z/)).toHaveCount(0);
    await expect(page.getByText(/name, email and date of birth are managed/i)).toBeVisible();

    const upload = page.getByLabel(/change profile photo/i);
    await expect(upload).toBeVisible();
    await expect(upload).not.toHaveCSS("display", "none");
    await expect(page.locator("#admin-profile-photo")).toHaveCount(1);
  });

  test("super admin profile shows the localized role and verification badges", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.goto("/dashboard/profile");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: /^profile$/i }),
    ).toBeVisible();
    await expect(page.getByText("Super admin", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/identity verified/i).first()).toBeVisible();
  });
});

for (const role of ["client", "provider", "provider_rep", "admin", "super_admin"]) {
  test(`profile page fits 320px without horizontal scroll (${role})`, async ({
    page,
  }) => {
    await installApiMocks(page, { role });
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/dashboard/profile");
    await expect(page.locator("h1")).toHaveCount(1);
    await expectNoHorizontalScroll(page);
  });
}
