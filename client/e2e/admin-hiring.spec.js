import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

/**
 * Admin hiring marketplace browser specs (ADR 0017). The API is mocked; these
 * specs layer specific /api/admin/hiring/* and /api/admin/employer-invites
 * routes on top of the shared installApiMocks catch-all (Playwright matches
 * the last-registered route first), so the shared mocks.js is untouched.
 *
 * Role gates, the opt-in rule, audit logging and the employerNotes privacy
 * rule are enforced server-side and covered by
 * server/tests/routes/adminHiring.e2e.test.js.
 */

const now = "2026-12-18T10:00:00.000Z";

const overviewBody = {
  metrics: {
    activeEmployers: 2,
    verifiedEmployers: 2,
    activeJobPosts: 3,
    totalJobPosts: 4,
    optedInCandidates: 5,
    introductionsLast30Days: 6,
    hiresLast30Days: 1,
  },
  funnel: {
    sent: 2,
    accepted: 1,
    inConversation: 1,
    hired: 1,
    declined: 1,
    closed: 0,
    total: 6,
    acceptRate: 50,
    conversationRate: 33,
    hireRate: 17,
  },
  recentActivity: [
    {
      type: "hired",
      at: now,
      status: "hired",
      candidateName: "Clara Client",
      companyName: "MunichTech GmbH",
      jobPostTitle: "Backend Engineer",
    },
    {
      type: "job_post_created",
      at: now,
      title: "Frontend Engineer",
      companyName: "Berlin Labs GmbH",
    },
  ],
};

const jobPostsBody = {
  data: [
    {
      id: "11111111-1111-1111-1111-111111111111",
      title: "Backend Engineer",
      description: "Build our platform.",
      professionCategory: "Engineering",
      employmentType: "full_time",
      location: "Munich",
      salaryMin: null,
      salaryMax: null,
      germanLevelRequired: "b1",
      englishLevelRequired: "c1",
      status: "active",
      moderatedStatus: "none",
      moderationNote: null,
      viewsCount: 0,
      createdAt: now,
      updatedAt: now,
      introductionsCount: 2,
      employer: {
        id: 7,
        companyName: "MunichTech GmbH",
        city: "Munich",
        industry: "Software",
        isVerified: true,
      },
    },
  ],
  meta: { page: 1, totalPages: 1, total: 1 },
};

const jobPostDetailBody = {
  ...jobPostsBody.data[0],
  introductions: [
    {
      id: "aaaaaaa1-0000-0000-0000-000000000001",
      status: "sent",
      source: "contact_request",
      createdAt: now,
      updatedAt: now,
      candidate: { id: 42, name: "Clara Client" },
    },
  ],
};

const candidatesBody = {
  data: [
    {
      id: 42,
      firstName: "Clara",
      lastName: "Client",
      name: "Clara Client",
      photo: null,
      headline: "skilled_worker · Berlin",
      background: "skilled_worker",
      objective: "work",
      readiness: "ready_to_apply",
      germanLevel: "b1",
      englishLevel: "c1",
      city: "Berlin",
      nationality: "Egypt",
      countryOfResidence: "Egypt",
      identityVerified: true,
      openToWorkSince: now,
    },
  ],
  meta: { page: 1, totalPages: 1, total: 1 },
};

const candidate360Body = {
  candidate: candidatesBody.data[0],
  introductions: [
    {
      id: "aaaaaaa1-0000-0000-0000-000000000001",
      status: "hired",
      source: "contact_request",
      createdAt: now,
      updatedAt: now,
      employer: { id: 7, companyName: "MunichTech GmbH", city: "Munich", industry: "Software" },
      jobPost: { id: "11111111-1111-1111-1111-111111111111", title: "Backend Engineer" },
    },
  ],
};

const introductionsBody = {
  data: [
    {
      id: "aaaaaaa1-0000-0000-0000-000000000001",
      status: "hired",
      source: "contact_request",
      message: "We would love to talk.",
      adminNote: null,
      feeAmount: null,
      feeStatus: "none",
      feeDescription: null,
      createdAt: now,
      updatedAt: now,
      candidate: { id: 42, name: "Clara Client", firstName: "Clara", lastName: "Client" },
      employer: { id: 7, companyName: "MunichTech GmbH", city: "Munich", isVerified: true },
      jobPost: { id: "11111111-1111-1111-1111-111111111111", title: "Backend Engineer" },
    },
  ],
  meta: { page: 1, totalPages: 1, total: 1 },
  statusCounts: { hired: 1 },
};

const introductionDetailBody = {
  ...introductionsBody.data[0],
  candidateUserId: 42,
  employerProfileId: 7,
  conversationId: 99,
};

const invitesBody = {
  data: [
    {
      id: 1,
      email: "new@example.com",
      companyName: "Berlin Labs GmbH",
      status: "pending",
      expiresAt: now,
      acceptedAt: null,
      lastSentAt: now,
      createdAt: now,
      invitedBy: "Ada Admin",
      personalisedMessage: null,
      autoVerify: true,
    },
    {
      id: 2,
      email: "old@example.com",
      companyName: "Old GmbH",
      status: "accepted",
      expiresAt: now,
      acceptedAt: now,
      lastSentAt: now,
      createdAt: now,
      invitedBy: "Ada Admin",
      personalisedMessage: "Welcome!",
      autoVerify: true,
    },
  ],
};

const mockJson = (page, pattern, body, method = "GET") =>
  page.route(pattern, async (route) => {
    if (route.request().method() !== method) return route.fallback();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });

const installHiringMocks = async (page, { role = "admin" } = {}) => {
  await installApiMocks(page, { role });
  await mockJson(page, "**/api/admin/hiring/overview", overviewBody);
  await mockJson(page, "**/api/admin/hiring/job-posts?*", jobPostsBody);
  await mockJson(page, "**/api/admin/hiring/job-posts", jobPostsBody);
  await mockJson(
    page,
    "**/api/admin/hiring/job-posts/11111111-1111-1111-1111-111111111111",
    jobPostDetailBody,
  );
  await mockJson(page, "**/api/admin/hiring/candidates?*", candidatesBody);
  await mockJson(page, "**/api/admin/hiring/candidates", candidatesBody);
  await mockJson(page, "**/api/admin/hiring/candidates/42", candidate360Body);
  await mockJson(page, "**/api/admin/hiring/introductions?*", introductionsBody);
  await mockJson(page, "**/api/admin/hiring/introductions", introductionsBody);
  await mockJson(
    page,
    "**/api/admin/hiring/introductions/aaaaaaa1-0000-0000-0000-000000000001",
    introductionDetailBody,
  );
  await mockJson(page, "**/api/admin/employer-invites", invitesBody);
};

test.describe("admin hiring marketplace (ADR 0017)", () => {
  test("overview renders metrics, the funnel and recent activity", async ({ page }) => {
    await installHiringMocks(page);
    await page.goto("/dashboard/hiring/overview");

    await expect(
      page.getByRole("heading", { name: /hiring marketplace/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Opted-in candidates").first()).toBeVisible();
    await expect(page.getByText("Introduction funnel").first()).toBeVisible();
    await expect(page.getByText("Clara Client").first()).toBeVisible();
    await expect(page.getByText("MunichTech GmbH").first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("overview fits a 320px screen", async ({ page }) => {
    await installHiringMocks(page);
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto("/dashboard/hiring/overview");
    await expect(
      page.getByRole("heading", { name: /hiring marketplace/i }).first(),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("job post oversight lists posts and opens the detail drawer with moderation", async ({
    page,
  }) => {
    await installHiringMocks(page);
    let moderated = null;
    await page.route("**/api/admin/hiring/job-posts/*/moderate", async (route) => {
      moderated = route.request().postDataJSON();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ...jobPostDetailBody, moderatedStatus: "flagged", moderationNote: "Check salary" }),
      });
    });
    await page.goto("/dashboard/hiring/job-posts");

    await expect(
      page.getByRole("heading", { name: /job post oversight/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("MunichTech GmbH").first()).toBeVisible();
    await expect(page.getByText("Backend Engineer").first()).toBeVisible();

    await page.getByRole("button", { name: /^view$/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Build our platform.")).toBeVisible();
    await expect(dialog.getByText("Clara Client")).toBeVisible();

    await dialog.getByPlaceholder(/salary range looks unrealistic/i).fill("Check salary");
    await dialog.getByRole("button", { name: /flag for review/i }).click();
    await expect
      .poll(() => moderated)
      .toEqual({ action: "flag", note: "Check salary" });
  });

  test("candidate search lists the opted-in pool with the audit note", async ({ page }) => {
    await installHiringMocks(page);
    await page.goto("/dashboard/hiring/candidates");

    await expect(
      page.getByRole("heading", { name: /candidate oversight/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Clara Client").first()).toBeVisible();
    await expect(page.getByText(/access is logged/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /open 360/i }).first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("candidate 360° renders the profile and introduction history", async ({ page }) => {
    await installHiringMocks(page);
    await page.goto("/dashboard/hiring/candidates/42");

    await expect(
      page.getByRole("heading", { name: /clara client/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Introduction history").first()).toBeVisible();
    await expect(page.getByText("MunichTech GmbH").first()).toBeVisible();
    await expect(page.getByText(/opening this profile was recorded/i).first()).toBeVisible();
  });

  test("introductions pipeline lists rows with status chips and a detail drawer", async ({
    page,
  }) => {
    await installHiringMocks(page);
    await page.goto("/dashboard/hiring/introductions");

    await expect(
      page.getByRole("heading", { name: /introductions pipeline/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Clara Client").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /hired/i }).first()).toBeVisible();

    await page.getByRole("button", { name: /^view$/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("We would love to talk.")).toBeVisible();
    // Employer private notes are never rendered on this surface.
    await expect(dialog.getByText(/private notes are never shown/i)).toBeVisible();
    // Plain admins do not get the super-admin note form.
    await expect(dialog.getByLabel(/admin note/i)).toHaveCount(0);
  });

  test("super admins get the hire note form in the introduction drawer", async ({ page }) => {
    await installHiringMocks(page, { role: "super_admin" });
    let noteSent = null;
    await page.route("**/api/admin/hiring/introductions/*/notes", async (route) => {
      noteSent = route.request().postDataJSON();
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ ...introductionDetailBody, adminNote: "Verified by phone" }),
      });
    });
    await page.goto("/dashboard/hiring/introductions");
    await page.getByRole("button", { name: /^view$/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByPlaceholder(/add an oversight note/i).fill("Verified by phone");
    await dialog.getByRole("button", { name: /save note/i }).click();
    await expect.poll(() => noteSent).toEqual({ note: "Verified by phone" });
  });

  test("invite centre shows the status funnel and the bulk mode", async ({ page }) => {
    await installHiringMocks(page);
    await page.goto("/dashboard/employer-invites");

    await expect(
      page.getByRole("heading", { name: /employer invites/i }).first(),
    ).toBeVisible();
    // Funnel chips with counts.
    await expect(page.getByText(/pending · 1/i).first()).toBeVisible();
    await expect(page.getByText(/accepted · 1/i).first()).toBeVisible();
    // Bulk mode toggle reveals the textarea.
    await page.getByRole("button", { name: /bulk invite/i }).click();
    await expect(page.getByLabel(/email addresses/i)).toBeVisible();
    await expect(page.getByLabel(/verify employer on join/i)).toBeVisible();
  });

  test("the admin sidebar exposes the hiring marketplace group", async ({ page }) => {
    await installHiringMocks(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard/hiring/overview");

    await expect(page.getByRole("link", { name: /hiring overview/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /hiring job posts/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /hiring candidates/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /hiring introductions/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /employer invites/i }).first()).toBeVisible();
  });
});
