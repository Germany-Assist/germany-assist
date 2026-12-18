import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

/**
 * Employer portal browser specs (ADR 0015). The API is mocked; these specs
 * cover the invite-only employer signup page /join/employer/:token — the
 * invalid-invite state, the admin-invite (company) form and the team-invite
 * (rep) branch. They are self-contained: specific /api/employer-invites/*
 * routes are layered on top of the shared installApiMocks catch-all (Playwright
 * matches the last-registered route first), so the shared mocks.js is untouched.
 *
 * Employer role-guards and the candidate-search opt-in rule are enforced
 * server-side and covered by server/tests/routes/employerPortal.e2e.test.js.
 */

// Guest pages show the analytics consent banner; pre-answer it so it never
// intercepts clicks (same pattern as the guest-home / affiliate specs).
const preanswerConsent = (page) =>
  page.addInitScript(() => {
    localStorage.setItem(
      "ga:analytics:consent:v1",
      JSON.stringify({ analytics: false, marketing: false, version: "1" }),
    );
  });

// Mock GET /api/employer-invites/:token. `response` is the JSON body the
// server returns (e.g. { valid: false } or { valid: true, kind, ... }).
const mockEmployerInvite = (page, token, response) =>
  page.route("**/api/employer-invites/*", async (route) => {
    const request = route.request();
    if (request.method() !== "GET") return route.fallback();
    const url = new URL(request.url());
    const match = url.pathname.match(/\/api\/employer-invites\/([^/?#]+)/);
    const seen = match ? decodeURIComponent(match[1]) : "";
    if (seen !== token) return route.fallback();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

test.describe("invite-only employer signup /join/employer/:token", () => {
  test("shows an honest page for invalid invites", async ({ page }) => {
    await preanswerConsent(page);
    await installApiMocks(page, { role: "guest" });
    await mockEmployerInvite(page, "does-not-exist", { valid: false });
    await page.goto("/join/employer/does-not-exist");

    await expect(
      page.getByRole("heading", { name: /this invitation is not available/i }),
    ).toBeVisible();
    await expect(page.getByText(/invitation-only/i)).toBeVisible();
    await expect(
      page.getByRole("link", { name: /contact us/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /sign in/i })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("renders the company signup form for a valid admin invite", async ({
    page,
  }) => {
    await preanswerConsent(page);
    await installApiMocks(page, { role: "guest" });
    await mockEmployerInvite(page, "valid-employer", {
      valid: true,
      email: "new@example.com",
      companyName: "Acme GmbH",
      kind: "employer",
      expiresAt: "2026-12-25T00:00:00.000Z",
    });
    await page.goto("/join/employer/valid-employer");

    await expect(
      page.getByRole("heading", {
        name: /invited to hire on germany assist/i,
      }),
    ).toBeVisible();
    // Email is pre-filled from the invite and read-only.
    await expect(page.getByLabel(/email address/i)).toHaveValue(
      "new@example.com",
    );
    await expect(page.getByLabel(/email address/i)).toHaveAttribute(
      "readonly",
      "",
    );
    // Company profile fields are present for an admin (company) invite.
    await expect(page.getByLabel(/company name/i)).toHaveValue("Acme GmbH");
    await expect(page.getByLabel(/^password/i)).toBeVisible();
    await expect(page.getByLabel(/i agree to the terms/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /create employer account/i }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("renders the rep form without company fields for a team invite", async ({
    page,
  }) => {
    await preanswerConsent(page);
    await installApiMocks(page, { role: "guest" });
    await mockEmployerInvite(page, "valid-team", {
      valid: true,
      email: "rep@example.com",
      companyName: "Acme GmbH",
      kind: "team",
      expiresAt: "2026-12-25T00:00:00.000Z",
    });
    await page.goto("/join/employer/valid-team");

    // Team subtitle names the company; no company-profile section is shown.
    await expect(page.getByText(/join acme gmbh as a team member/i)).toBeVisible();
    await expect(page.getByLabel(/email address/i)).toHaveValue(
      "rep@example.com",
    );
    await expect(page.getByLabel(/company name/i)).toHaveCount(0);
    await expect(page.getByLabel(/industry/i)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /create employer account/i }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
