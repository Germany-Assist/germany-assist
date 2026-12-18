import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  approvedVerificationRequests,
  freshFreelancerOptions,
} from "./support/mocks.js";
import {
  expectBannedCopyAbsent,
  expectNoHorizontalOverflow,
  expectOneH1,
  expectReadableText,
  expectTargetFloor,
} from "./support/providerAudit.js";

const ONBOARDING_STORAGE_PREFIX = "ga:provider-onboarding-dismissed:v1:";

function makeProviderOptions({
  profile = {},
  providerProfile = {},
  providerType = "company",
  verificationRequests = [],
  providerServices = [],
  settings = {},
  ...rest
} = {}) {
  return {
    role: "provider",
    providerType,
    profile: { isVerified: true, ...profile },
    providerProfile: {
      type: providerType,
      image: "https://example.com/provider-avatar.png",
      about: "Experienced relocation specialist supporting newcomers in Germany.",
      isVerified: false,
      ...providerProfile,
    },
    verificationRequests,
    providerServices,
    settings: {
      twoFactorEnabled: false,
      payoutMethod: { bank: "", iban: "", holder: "" },
      ...settings,
    },
    ...rest,
  };
}

const identityRequest = (status, extra = {}) => ({
  id: `req_identity_${status}`,
  type: "identity",
  status,
  adminNote: null,
  assets: [],
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-02T10:00:00.000Z",
  ...extra,
});

const categoryRequest = (status, extra = {}) => ({
  id: `req_category_${status}`,
  type: "category",
  status,
  relatedId: "1",
  categoryLabel: "Relocation",
  credentialKey: "relocation_experience",
  adminNote: null,
  assets: [],
  createdAt: "2026-12-03T10:00:00.000Z",
  updatedAt: "2026-12-04T10:00:00.000Z",
  ...extra,
});

const liveService = {
  id: "srv_live",
  title: "Relocation package",
  description: "End-to-end relocation support.",
  type: "oneTime",
  status: "approved",
  isPaused: false,
  rating: 4.8,
  totalReviews: 12,
  category: { id: 1, title: "relocation", label: "Relocation" },
  serviceProvider: { id: 7, name: "Pia Provider", isVerified: true },
  variants: [{ id: "var_1", label: "Basic", price: 49, deliveryTime: 7 }],
};

test.describe("provider onboarding", () => {
  test("email-unverified owner is redirected from the dashboard to the verification-pending sign-in state", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const resendLog = [];
    await installApiMocks(page, {
      ...freshFreelancerOptions,
      profile: { ...freshFreelancerOptions.profile, isVerified: false },
      resendLog,
    });
    await page.goto("/dashboard");

    // ADR 0016: an authenticated but email-unverified account (e.g. a legacy
    // session) never renders a protected page. RequireAuth sends it to the
    // sign-in verification-pending state, which keeps the working resend path
    // the dashboard setup card used to offer.
    await expect(page).toHaveURL(
      /\/signin\?verified=pending&email=provider%40example\.com/,
    );
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /verify your email address/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(/provider@example\.com is not verified yet/i),
    ).toBeVisible();

    await page
      .getByRole("button", { name: /^resend verification email$/i })
      .click();
    await expect.poll(() => resendLog.length).toBe(1);
    expect(resendLog[0]).toEqual({ email: "provider@example.com" });
    await expect(
      page.getByText("Verification email sent. Check your inbox."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /resend verification email \(\d+s\)/i }),
    ).toBeDisabled();
  });

  test("fresh owner sees the setup card, blocked Add service and the Getting started guide", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // Verified email + pending identity: after ADR 0016 the dashboard setup
    // card is only reachable once the email step is done, so the card is
    // exercised in its post-verification state.
    await installApiMocks(page, {
      ...freshFreelancerOptions,
    });
    await page.goto("/dashboard");

    await expect(
      page.getByRole("heading", { name: /welcome back, pia/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /get your services live/i }),
    ).toBeVisible();
    await expect(page.getByText(/1 of 5 complete/i)).toBeVisible();
    const card = page.locator("section", {
      has: page.getByRole("heading", { name: /get your services live/i }),
    });
    const progressbar = card.getByRole("progressbar");
    await expect(progressbar).toHaveAttribute("aria-valuemin", "0");
    await expect(progressbar).toHaveAttribute("aria-valuemax", "5");
    await expect(progressbar).toHaveAttribute("aria-valuenow", "1");
    await expect(card.getByText("Next step")).toBeVisible();
    // The email step is complete post-verification; the next step is the
    // public profile, and no resend action remains inside the card.
    await expect(card.getByText("Confirm your email")).toHaveCount(0);
    await expect(
      card.getByText("Complete your public profile").first(),
    ).toBeVisible();
    await expect(
      card.getByRole("link", { name: /edit profile/i }),
    ).toBeVisible();
    await expect(
      card.getByRole("button", { name: /resend verification email/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^add service$/i }),
    ).toHaveCount(0);
    await expect(
      page
        .getByRole("link", { name: /open setup guide/i })
        .or(page.getByRole("button", { name: /open setup guide/i }))
        .first(),
    ).toBeVisible();
    // The setup card already explains the blocked state, so the separate
    // amber onboarding note is suppressed while the card is visible.
    await expect(
      page.getByText(
        /identity verification must be approved before services can be created|you need an approved identity and a verified category credential/i,
      ),
    ).toHaveCount(0);

    await card.getByRole("link", { name: /view setup guide/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/getting-started$/);
    await expectOneH1(page);
    await expect(
      page.getByRole("heading", { level: 1, name: /getting started/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/five steps from sign-up to your first live service/i),
    ).toBeVisible();
    await expect(page.locator('[data-task]')).toHaveCount(5);
    await expect(
      page.getByRole("heading", { name: /how verification works/i }),
    ).toBeVisible();
    await expect(page.getByText("Submit documents")).toBeVisible();
    await expect(page.getByText("Manual review")).toBeVisible();
    await expect(page.getByText("Order of approval")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /before your first payout/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/recommended, not required to finish setup/i),
    ).toBeVisible();
    await expect(page.locator('[data-optional-task]')).toHaveCount(2);
    await expect(page.locator('[data-optional-task="team"]')).toHaveCount(0);
    const main = page.locator("main");
    await expect(
      main.getByRole("link", { name: /provider operations/i }),
    ).toHaveAttribute("href", "/dashboard/guide#getting-started");
    const gettingStartedReport = main.getByRole("link", {
      name: /report a problem/i,
    });
    const gettingStartedReportHref =
      await gettingStartedReport.getAttribute("href");
    expect(gettingStartedReportHref).toBeTruthy();
    const gettingStartedReportUrl = new URL(
      gettingStartedReportHref,
      "http://localhost",
    );
    expect(gettingStartedReportUrl.pathname).toBe("/dashboard/report");
    expect(gettingStartedReportUrl.searchParams.get("from")).toBe(
      "/dashboard/getting-started",
    );
    await expect(
      page.locator("#ga-portal-sidebar").getByRole("link", { name: /getting started/i }),
    ).toBeVisible();
    await expectBannedCopyAbsent(page);
  });

  test("hiding the setup card persists per account and keeps the guide in the sidebar", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // Verified email + pending identity: ADR 0016 redirects email-unverified
    // accounts to the sign-in verification-pending state before any
    // dashboard page renders, so the card is exercised post-verification.
    await installApiMocks(page, {
      ...freshFreelancerOptions,
    });
    await page.goto("/dashboard");
    const cardHeading = page.getByRole("heading", {
      name: /get your services live/i,
    });
    await expect(cardHeading).toBeVisible();

    await page
      .getByRole("button", { name: /hide setup guide from dashboard/i })
      .click();
    await expect(cardHeading).toHaveCount(0);
    // Once the setup card is dismissed, the amber blocked note becomes the
    // remaining reminder on the dashboard.
    await expect(
      page.getByText(
        /identity verification must be approved before services can be created|you need an approved identity and a verified category credential/i,
      ),
    ).toBeVisible();
    const stored = await page.evaluate(
      (prefix) => window.localStorage.getItem(`${prefix}7`),
      ONBOARDING_STORAGE_PREFIX,
    );
    expect(stored).toBe("1");

    await page.reload();
    await expect(
      page.getByRole("heading", { name: /welcome back, pia/i }),
    ).toBeVisible();
    await expect(cardHeading).toHaveCount(0);
    const guideLink = page
      .locator("#ga-portal-sidebar")
      .getByRole("link", { name: /getting started/i });
    await expect(guideLink).toBeVisible();
    await guideLink.click();
    await expect(page).toHaveURL(/\/dashboard\/getting-started$/);

    await page.evaluate(
      (prefix) => window.localStorage.removeItem(`${prefix}7`),
      ONBOARDING_STORAGE_PREFIX,
    );
    await page.goto("/dashboard");
    await expect(cardHeading).toBeVisible();
  });

  test("fresh freelancer next step opens the profile edit modal and company copy explains business registration", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(
      page,
      makeProviderOptions({
        providerType: "freelancer",
        providerProfile: { type: "freelancer", image: null, about: "" },
      }),
    );
    await page.goto("/dashboard");

    const card = page.locator("section", {
      has: page.getByRole("heading", { name: /get your services live/i }),
    });
    await expect(card.getByText("Complete your public profile").first()).toBeVisible();
    await expect(card.getByText(/10–600 characters/i)).toBeVisible();
    await card.getByRole("link", { name: /edit profile/i }).click();

    await expect(page).toHaveURL(/\/dashboard\/profile\?edit=1/);
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: /my profile/i }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).not.toHaveURL(/edit=1/);
    await expect(
      page.getByRole("heading", { name: /^profile setup$/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /open setup guide/i }),
    ).toHaveAttribute("href", "/dashboard/getting-started");

    await installApiMocks(
      page,
      makeProviderOptions({
        providerType: "company",
        providerProfile: { type: "company", isVerified: false },
      }),
    );
    await page.goto("/dashboard/getting-started");
    await expect(
      page
        .locator('[data-task="identity"]')
        .getByText(
          /upload an id document and business registration\. company accounts cannot create services until identity verification is approved/i,
        ),
    ).toBeVisible();
    await expect(
      page
        .locator('[data-task="service"]')
        .getByText(/available after your identity and category are approved/i),
    ).toBeVisible();
  });

  test("identity under review and action-needed states are shown truthfully with reviewer notes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(
      page,
      makeProviderOptions({
        verificationRequests: [identityRequest("pending")],
      }),
    );
    await page.goto("/dashboard/getting-started");
    const identityRow = page.locator('[data-task="identity"]');
    await expect(
      identityRow.getByText("Under review", { exact: true }),
    ).toBeVisible();
    await expect(
      identityRow.getByText(/your identity documents are under review/i),
    ).toBeVisible();
    const categoryRow = page.locator('[data-task="category"]');
    await expect(categoryRow.getByText(/each category has accepted credentials/i)).toBeVisible();

    await page.goto("/dashboard/verification");
    await expect(
      page.getByRole("heading", { name: /identity under review/i }),
    ).toBeVisible();
    await expect(
      page.getByText(
        /you can submit your category credential now\. it will be reviewed after your identity is approved/i,
      ),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /start category verification/i })
      .click();
    await expect(page.getByLabel(/verification type/i)).toHaveValue("category");
    await expect(page.getByLabel(/verification type/i)).toBeFocused();

    await installApiMocks(
      page,
      makeProviderOptions({
        verificationRequests: [
          identityRequest("rejected", { adminNote: "Retake the photo" }),
        ],
      }),
    );
    await page.goto("/dashboard");
    const card = page.locator("section", {
      has: page.getByRole("heading", { name: /get your services live/i }),
    });
    await expect(card.getByText("Action needed").first()).toBeVisible();
    await expect(card.getByText("Verify your identity").first()).toBeVisible();
    await expect(
      card.getByText(/reviewer note: retake the photo/i),
    ).toBeVisible();
    await expect(
      card.getByRole("link", { name: /open verification centre/i }),
    ).toHaveAttribute("href", "/dashboard/verification");

    await page.goto("/dashboard/verification");
    await expect(
      page.getByRole("heading", { name: /your identity request needs an update/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/reviewer note: retake the photo/i).first(),
    ).toBeVisible();
  });

  test("identity approved without a category blocks service creation everywhere and guides to Verification Centre", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(
      page,
      makeProviderOptions({
        providerProfile: { isVerified: true },
        verificationRequests: [identityRequest("approved")],
      }),
    );
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: /get your services live/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/verify a category credential/i).first(),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^add service$/i })).toHaveCount(0);
    await expect(
      page.getByText(
        /you need an approved identity and a verified category credential before a service can be listed/i,
      ),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: /hide setup guide from dashboard/i })
      .click();
    await expect(
      page.getByText(
        /you need an approved identity and a verified category credential before a service can be listed/i,
      ),
    ).toBeVisible();

    await page.goto("/dashboard/services");
    await expect(
      page.getByText(/verify a category to add services\. only approved categories can be listed/i).first(),
    ).toBeVisible();
    const verifyCta = page
      .getByRole("link", { name: /verify a category to add services/i })
      .first();
    await expect(verifyCta).toHaveAttribute("href", "/dashboard/verification");
    await expect(page.getByRole("link", { name: /^add service$/i })).toHaveCount(0);

    await page.goto("/dashboard/services/new");
    await expect(
      page.getByText("Verify a category before creating a service").first(),
    ).toBeVisible();
    await expect(
      page.getByText(/you need an approved identity and a verified category credential before a service can be listed/i).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /open verification centre/i }),
    ).toHaveAttribute("href", "/dashboard/verification");
    await expect(
      page.getByRole("link", { name: /back to services/i }).first(),
    ).toHaveAttribute("href", "/dashboard/services");
    await expect(page.getByText(/basic information/i)).toHaveCount(0);

    await page.goto("/dashboard/verification");
    await expect(
      page.getByRole("heading", { name: /identity approved/i }),
    ).toBeVisible();
    await expect(
      page.getByText(
        /submit a category credential for the category you want to sell\. only approved categories can be listed/i,
      ),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /start category verification/i })
      .click();
    await expect(page.getByLabel(/verification type/i)).toHaveValue("category");
  });

  test("pending category waits, then an approved category unlocks the service wizard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(
      page,
      makeProviderOptions({
        providerProfile: { isVerified: true },
        verificationRequests: [
          identityRequest("approved"),
          categoryRequest("pending"),
        ],
      }),
    );
    await page.goto("/dashboard/getting-started");
    await expect(
      page.locator('[data-task="identity"]').getByText("Done", { exact: true }),
    ).toBeVisible();
    await expect(
      page
        .locator('[data-task="category"]')
        .getByText("Under review", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/everything is submitted\. we'll update this page as reviews finish/i),
    ).toBeVisible();

    await page.goto("/dashboard/verification");
    await expect(
      page.getByText(/category credential under review/i),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /start category verification/i }),
    ).toHaveCount(0);

    await page.goto("/dashboard/services");
    await expect(
      page.getByText(/your category verification is under review/i).first(),
    ).toBeVisible();
    await page.goto("/dashboard/services/new");
    await expect(
      page.getByText(/your verification is under review\. you can create a service once your identity and category are approved/i).first(),
    ).toBeVisible();

    await installApiMocks(
      page,
      makeProviderOptions({
        providerProfile: { isVerified: true },
        verificationRequests: [
          identityRequest("approved"),
          categoryRequest("approved"),
        ],
      }),
    );
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: /get your services live/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /^add service$/i }).first(),
    ).toHaveAttribute("href", "/dashboard/services/new");

    await page.goto("/dashboard/verification");
    await expect(
      page.getByRole("heading", { name: /category approved/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /create your first service/i }),
    ).toHaveAttribute("href", "/dashboard/services/new");

    await page.goto("/dashboard/services/new");
    await expect(
      page.getByRole("button", { name: /^service/i }).first(),
    ).toBeVisible();
    await expect(
      page.getByText("Verify a category before creating a service"),
    ).toHaveCount(0);
  });

  test("approved live service completes setup and hides the dashboard card while keeping the sidebar guide", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(
      page,
      makeProviderOptions({
        profile: { isVerified: true },
        providerProfile: { isVerified: true },
        verificationRequests: approvedVerificationRequests,
        providerServices: [liveService],
        settings: {
          twoFactorEnabled: true,
          payoutMethod: { bank: "Test Bank", iban: "DE00", holder: "Pia" },
        },
      }),
    );
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: /get your services live/i }),
    ).toHaveCount(0);
    await expect(
      page.locator("#ga-portal-sidebar").getByRole("link", { name: /getting started/i }),
    ).toBeVisible();

    await page.goto("/dashboard/getting-started");
    await expect(
      page.getByText(/your first service is live/i).first(),
    ).toBeVisible();
    await expect(
      page.getByText(
        /you can keep managing listings, orders and payouts from the dashboard/i,
      ),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /resend verification email/i })).toHaveCount(0);
    await expect(page.getByText(/^next step$/i)).toHaveCount(0);
  });

  test("reps see no setup card, no sidebar guide row, blocked dashboard action routes to verification, and a direct URL notice", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, {
      role: "provider_rep",
      profile: { isVerified: true },
      providerProfile: { type: "company", isVerified: false },
      verificationRequests: [],
      providerServices: [],
    });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /welcome back, jonas/i })).toBeVisible();
    await expect(
      page.getByText(/live snapshot of your orders, listings and client activity/i),
    ).toBeVisible();
    await expect(
      page.getByText(/snapshot of your earnings/i),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: /get your services live/i }),
    ).toHaveCount(0);
    await expect(
      page.locator("#ga-portal-sidebar").getByRole("link", { name: /getting started/i }),
    ).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^add service$/i })).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /open verification centre/i }).first(),
    ).toHaveAttribute("href", "/dashboard/verification");

    await page.goto("/dashboard/getting-started");
    await expectOneH1(page);
    await expect(
      page.getByText("Setup is managed by the account owner"),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /back to dashboard/i }),
    ).toHaveAttribute("href", "/dashboard");
    await expect(page.getByRole("button", { name: /resend verification email/i })).toHaveCount(0);
    await expect(page.getByText("How verification works")).toHaveCount(0);
  });

  test("core failure shows a retryable error on the guide and never blocks the dashboard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, {
      ...freshFreelancerOptions,
      failVerificationProfile: true,
    });
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: /welcome back, pia/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /get your services live/i }),
    ).toHaveCount(0);
    await expect(page.getByText(/available balance/i).first()).toBeVisible();

    await page.goto("/dashboard/getting-started");
    await expect(
      page.getByRole("heading", { name: /could not load your setup progress/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/check your connection and try again/i),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /try again/i })).toBeVisible();
    await expect(page.locator('[data-task]')).toHaveCount(0);
  });

  test("services and settings failures degrade only the affected sections", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(
      page,
      makeProviderOptions({
        providerProfile: { isVerified: true },
        verificationRequests: approvedVerificationRequests,
        failProviderServices: true,
        failProviderSettings: true,
      }),
    );
    await page.goto("/dashboard/getting-started");
    await expect(
      page.getByText(/we could not load your services\. check your connection and try again/i),
    ).toBeVisible();
    await expect(
      page.locator('[data-task="service"]').getByRole("button", { name: /try again/i }),
    ).toBeVisible();
    // Optional payout/security tasks degrade; invite is still available for company owners.
    await expect(page.locator('[data-optional-task="payout"]')).toHaveCount(0);
    await expect(page.locator('[data-optional-task="security"]')).toHaveCount(0);
    await expect(page.locator('[data-optional-task="team"]')).toHaveCount(1);
  });

  test("Verification Centre shows the start callout when nothing is submitted and focuses the identity form", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(
      page,
      makeProviderOptions({
        providerType: "company",
        providerProfile: { type: "company", image: null, about: "", isVerified: false },
        providerServices: [],
      }),
    );
    await page.goto("/dashboard/verification");
    await expect(
      page.getByRole("heading", { name: /start with identity verification/i }),
    ).toBeVisible();
    await expect(
      page.getByText(
        /upload your id document first\. you can submit a category credential in the same visit/i,
      ),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /start identity verification/i })
      .click();
    await expect(page.getByLabel(/verification type/i)).toHaveValue("identity");
    await expect(page.getByLabel(/verification type/i)).toBeFocused();
    await expect(
      page.getByText(/company accounts: include your business registration alongside your id document/i),
    ).toBeVisible();
  });

  test("onboarding and signup surfaces pass accessibility, RTL, dark and 320px checks", async ({
    page,
  }) => {
    // Verified email: ADR 0016 redirects email-unverified accounts away from
    // every dashboard page, which would make these checks pass vacuously
    // against the sign-in screen instead of the onboarding surfaces.
    await installApiMocks(page, {
      ...freshFreelancerOptions,
    });
    await page.addInitScript(() => {
      window.localStorage.setItem("ga_language", "ar");
      window.localStorage.setItem("ga_theme", "dark");
    });
    await page.setViewportSize({ width: 320, height: 720 });
    for (const path of [
      "/dashboard",
      "/dashboard/getting-started",
      "/dashboard/verification",
      "/dashboard/services",
      "/dashboard/services/new",
    ]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.locator("h1").first()).toBeVisible();
      await expectOneH1(page);
      await expectNoHorizontalOverflow(page);
      await expectReadableText(page);
      await expectTargetFloor(page);
      await expectBannedCopyAbsent(page);
    }
  });
});
