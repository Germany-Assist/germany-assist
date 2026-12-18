import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

/**
 * Trust & Safety admin panel browser specs (ADR 0013). The API is mocked;
 * these specs layer /api/admin/safety/* routes on top of the shared
 * installApiMocks catch-all (Playwright matches the last-registered route
 * first), so the shared mocks.js is untouched.
 *
 * Role gates, emission, dedupe, risk scoring and retention are enforced
 * server-side and covered by server/tests/routes/trustSafety.e2e.test.js.
 */

const now = "2026-12-18T10:00:00.000Z";

const mockJson = (page, pattern, body, method = "GET") =>
  page.route(pattern, async (route) => {
    if (route.request().method() !== method) return route.fallback();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });

const signalsBody = {
  data: [
    {
      id: "11111111-1111-1111-1111-111111111111",
      signalType: "contact_share",
      severity: "medium",
      entityType: "chat",
      entityId: "chat-1",
      actorUserId: 42,
      subjectUserId: null,
      metadata: { matches: ["phone"], orderId: null, context: "order" },
      score: 0.3,
      status: "open",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "22222222-2222-2222-2222-222222222222",
      signalType: "payment_steering",
      severity: "high",
      entityType: "chat",
      entityId: "chat-2",
      actorUserId: 43,
      subjectUserId: null,
      metadata: { keywords: ["pay directly"], orderId: 5, context: "order" },
      score: 0.6,
      status: "reviewing",
      createdAt: now,
      updatedAt: now,
    },
  ],
  meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
};

const riskOverviewBody = {
  data: {
    openCount: 2,
    topProviders: [
      {
        entityId: "7",
        score: 0.62,
        signalCount: 3,
        breakdown: { cancellation_after_chat: 2, review_burst: 1 },
        name: "Munich Relocation GmbH",
        isVerified: true,
      },
    ],
    topUsers: [
      {
        entityId: "42",
        score: 0.4,
        signalCount: 2,
        breakdown: { contact_share: 2 },
        name: "Clara Client",
        email: "clara@example.com",
      },
    ],
    volumeTrend: [
      { day: "2026-12-17", count: 1 },
      { day: "2026-12-18", count: 2 },
    ],
    typeDistribution: [
      { signalType: "contact_share", count: 2 },
      { signalType: "payment_steering", count: 1 },
    ],
    cancellationLeaderboard: [
      { entityId: "7", total: 10, cancelled: 4, rate: 40, name: "Munich Relocation GmbH" },
    ],
    reviewVelocity: [
      { entityId: "7", reviews: 6, name: "Munich Relocation GmbH" },
    ],
  },
};

const providerRiskBody = {
  data: {
    provider: {
      id: 7,
      name: "Munich Relocation GmbH",
      email: "office@munich-relocation.example",
      isVerified: true,
      rating: 4.5,
      totalReviews: 12,
      publicId: "prov_7",
    },
    riskScore: {
      score: 0.62,
      signalCount: 3,
      breakdown: { cancellation_after_chat: 2, review_burst: 1 },
      computedAt: now,
    },
    cancellation: {
      providerRate: 40,
      platformRate: 12,
      total: 10,
      cancelled: 4,
      providerCancelled: 3,
    },
    reviewVelocity: [
      { day: "2026-12-17", count: 2 },
      { day: "2026-12-18", count: 4 },
    ],
    chatCancellations: [
      {
        id: "33333333-3333-3333-3333-333333333333",
        orderId: 5,
        hoursSinceLastMessage: 2,
        status: "open",
        createdAt: now,
      },
    ],
    linkedAccounts: [
      {
        signalId: "44444444-4444-4444-4444-444444444444",
        userId: 42,
        accountCount: 2,
        sharedKey: "a1b2c3d4",
        createdAt: now,
      },
    ],
    signals: [
      {
        id: "11111111-1111-1111-1111-111111111111",
        signalType: "cancellation_after_chat",
        severity: "high",
        entityType: "order",
        entityId: "5",
        score: 0.5,
        status: "open",
        metadata: { hoursSinceLastMessage: 2 },
        createdAt: now,
      },
    ],
  },
};

const rulesBody = {
  data: [
    {
      ruleKey: "cancellation_rate",
      label: "Provider cancellation rate (% of orders)",
      enabled: true,
      thresholdValue: 30,
      windowHours: 720,
      channels: ["in_app"],
      adminRoles: ["admin", "super_admin"],
    },
    {
      ruleKey: "review_burst",
      label: "Review burst (reviews per provider in window)",
      enabled: true,
      thresholdValue: 5,
      windowHours: 24,
      channels: ["in_app"],
      adminRoles: ["admin", "super_admin"],
    },
  ],
};

const installSafetyMocks = async (page, { role = "admin" } = {}) => {
  await installApiMocks(page, { role });
  await mockJson(page, "**/api/admin/safety/signals?*", signalsBody);
  await mockJson(page, "**/api/admin/safety/signals", signalsBody);
  await mockJson(page, "**/api/admin/safety/signals/unread-count", { count: 2 });
  await mockJson(page, "**/api/admin/safety/risk/overview", riskOverviewBody);
  await mockJson(page, "**/api/admin/safety/risk/providers/7", providerRiskBody);
  await mockJson(page, "**/api/admin/safety/rules", rulesBody);
};

test.describe("admin trust & safety panel (ADR 0013)", () => {
  test("signal feed renders signals with badges and triages a signal", async ({
    page,
  }) => {
    await installSafetyMocks(page);
    let patched = null;
    await page.route(
      "**/api/admin/safety/signals/*/status",
      async (route) => {
        patched = route.request().postDataJSON();
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: { ...signalsBody.data[0], status: patched?.status },
          }),
        });
      },
    );
    await page.goto("/dashboard/admin/trust-safety");

    await expect(
      page.getByRole("heading", { name: /signal feed/i }).first(),
    ).toBeVisible();
    const contactRow = page
      .getByRole("listitem")
      .filter({ hasText: "Contact info shared" })
      .first();
    const steeringRow = page
      .getByRole("listitem")
      .filter({ hasText: "Payment steering language" })
      .first();
    await expect(contactRow).toBeVisible();
    await expect(steeringRow).toBeVisible();

    // Triage: mark the open signal as reviewing.
    await contactRow.getByRole("button", { name: /^review$/i }).click();
    await expect
      .poll(() => patched?.status)
      .toBe("reviewing");
    await expectNoHorizontalScroll(page);
  });

  test("risk dashboard renders providers, users and distributions", async ({
    page,
  }) => {
    await installSafetyMocks(page);
    await page.goto("/dashboard/admin/trust-safety?tab=risk");

    await expect(
      page.getByRole("heading", { name: /risk dashboard/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Munich Relocation GmbH").first()).toBeVisible();
    await expect(page.getByText("Clara Client").first()).toBeVisible();
    await expect(page.getByText(/cancellation rate leaderboard/i).first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("provider risk profile renders score, cancellation and linked accounts", async ({
    page,
  }) => {
    await installSafetyMocks(page);
    await page.goto("/dashboard/admin/trust-safety?tab=providers&provider=7");

    await expect(
      page.getByRole("heading", { name: /provider risk profile/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Munich Relocation GmbH").first()).toBeVisible();
    await expect(page.getByText(/composite risk score/i).first()).toBeVisible();
    await expect(page.getByText(/linked accounts/i).first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("alert rules render and save a threshold change", async ({ page }) => {
    await installSafetyMocks(page);
    let saved = null;
    await page.route("**/api/admin/safety/rules/*", async (route) => {
      if (route.request().method() !== "PATCH") return route.fallback();
      saved = route.request().postDataJSON();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { ruleKey: "review_burst" } }),
      });
    });
    await page.goto("/dashboard/admin/trust-safety?tab=rules");

    await expect(
      page.getByRole("heading", { name: /alert rules/i }).first(),
    ).toBeVisible();
    await expect(
      page.getByText(/provider cancellation rate/i).first(),
    ).toBeVisible();

    await page.getByRole("button", { name: /save rule/i }).first().click();
    await expect.poll(() => saved?.thresholdValue).toBe(30);
    await expectNoHorizontalScroll(page);
  });

  test("fits a 320px screen without horizontal scroll", async ({ page }) => {
    await installSafetyMocks(page);
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto("/dashboard/admin/trust-safety");
    await expect(
      page.getByRole("heading", { name: /signal feed/i }).first(),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("guests are redirected to sign in", async ({ page }) => {
    await installApiMocks(page, { role: "guest" });
    await page.goto("/dashboard/admin/trust-safety");
    await expect(page).toHaveURL(/\/signin/);
  });
});
