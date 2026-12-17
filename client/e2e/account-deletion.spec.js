import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

const DAY = 24 * 60 * 60 * 1000;

const isoFromNow = (offsetMs) => new Date(Date.now() + offsetMs).toISOString();

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const pathnameOf = (request) => new URL(request.url()).pathname;

const dismissConsentScript = () => {
  try {
    localStorage.setItem(
      "ga:analytics:consent:v1",
      JSON.stringify({ analytics: false, marketing: false, version: "1" }),
    );
  } catch {
    // Storage may be unavailable; the consent banner is unrelated to these flows.
  }
};

const setLanguage = async (page, code) => {
  await page.addInitScript((language) => {
    window.localStorage.setItem("ga_language", language);
  }, code);
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(dismissConsentScript);
});

const adminDeletionFixtures = () => [
  {
    id: "adr_admin_1",
    status: "scheduled",
    user: {
      id: 2,
      name: "Carla Client",
      email: "carla.client@example.com",
      role: "client",
    },
    reasonCategory: "privacy_concern",
    reasonText: "Please remove my account details.",
    requestedAt: isoFromNow(-2 * DAY),
    scheduledFor: isoFromNow(12 * DAY),
    auditHistory: [
      {
        id: "audit_admin_1",
        action: "account_deletion_requested",
        reason: "User submitted deletion request",
        actorType: "user",
        actorId: 2,
        oldValue: null,
        newValue: { status: "scheduled" },
        entityType: "account_deletion_request",
        entityId: "adr_admin_1",
        createdAt: isoFromNow(-2 * DAY),
      },
    ],
  },
  {
    id: "adr_admin_2",
    status: "blocked",
    user: {
      id: 7,
      name: "Pia Provider",
      email: "pia.provider@example.com",
      role: "service_provider_root",
    },
    reasonCategory: "other",
    reasonText: "Pausing my work in Germany.",
    requestedAt: isoFromNow(-3 * DAY),
    scheduledFor: isoFromNow(11 * DAY),
    blockedAt: isoFromNow(-1 * DAY),
    blockedReason: "Available balance must be withdrawn before deletion.",
    blockers: [
      {
        code: "available_balance",
        message: "Available balance must be withdrawn before deletion.",
        amount: 24.5,
        currency: "eur",
        financeLink: "/dashboard/finance",
      },
    ],
    auditHistory: [
      {
        id: "audit_admin_2",
        action: "account_deletion_blocked",
        reason: "Pending withdrawal detected",
        actorType: "system",
        actorId: null,
        oldValue: { status: "scheduled" },
        newValue: { status: "blocked" },
        entityType: "account_deletion_request",
        entityId: "adr_admin_2",
        createdAt: isoFromNow(-1 * DAY),
      },
    ],
    related: {
      withdrawals: [
        {
          id: "wd_admin_1",
          amount: 24.5,
          currency: "eur",
          status: "requested",
          isFinalBalance: true,
          createdAt: isoFromNow(-1 * DAY),
        },
      ],
      orders: [
        {
          id: "ord_admin_1",
          status: "completed",
          createdAt: isoFromNow(-6 * DAY),
        },
      ],
    },
  },
  {
    id: "adr_admin_3",
    status: "completed",
    user: {
      id: 4,
      name: "Omar Haddad",
      email: "omar.haddad@example.com",
      role: "client",
    },
    reasonCategory: "no_longer_needed",
    reasonText: null,
    requestedAt: isoFromNow(-20 * DAY),
    scheduledFor: isoFromNow(-6 * DAY),
    completedAt: isoFromNow(-6 * DAY + 60 * 60 * 1000),
  },
  {
    id: "adr_admin_4",
    status: "cancelled",
    user: {
      id: 5,
      name: "Lena Lindner",
      email: "lena.lindner@example.com",
      role: "client",
    },
    reasonCategory: "too_expensive",
    reasonText: null,
    requestedAt: isoFromNow(-9 * DAY),
    scheduledFor: isoFromNow(5 * DAY),
    cancelledAt: isoFromNow(-8 * DAY),
    cancelledBy: "user",
  },
];

const expectDialogFits = async (page, dialog) => {
  await expectNoHorizontalScroll(page);
  const overflow = await dialog.evaluate((node) => {
    const scroller = node.querySelector(".overflow-y-auto");
    return {
      dialogScrollWidth: node.scrollWidth,
      dialogClientWidth: node.clientWidth,
      bodyScrollWidth: scroller ? scroller.scrollWidth : 0,
      bodyClientWidth: scroller ? scroller.clientWidth : 0,
    };
  });
  expect(overflow.dialogScrollWidth).toBeLessThanOrEqual(
    overflow.dialogClientWidth + 1,
  );
  expect(overflow.bodyScrollWidth).toBeLessThanOrEqual(
    overflow.bodyClientWidth + 1,
  );
};

const expectDialogTextFloor = async (dialog) => {
  const minFont = await dialog.evaluate((root) => {
    let smallest = Infinity;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const el = node.parentElement;
      if (!el) continue;
      if (el.closest("[aria-hidden='true']")) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const size = parseFloat(style.fontSize);
      if (Number.isFinite(size)) smallest = Math.min(smallest, size);
    }
    return smallest;
  });
  expect(minFont).toBeGreaterThanOrEqual(11);
};

const completeClientDetailsStep = async (dialog, { continueLabel = "Continue" } = {}) => {
  await dialog.getByLabel("I no longer need the account").check();
  await dialog.getByLabel("Additional details").fill("Moving abroad next year.");
  await dialog.getByRole("button", { name: continueLabel, exact: true }).click();
  await expect(
    dialog.getByRole("heading", { name: /clear blockers and balances/i }),
  ).toBeVisible();
  const continueButton = dialog.getByRole("button", {
    name: continueLabel,
    exact: true,
  });
  await expect(continueButton).toBeEnabled();
  await continueButton.click();
  await expect(
    dialog.getByRole("heading", { name: /confirm and verify/i }),
  ).toBeVisible();
};

test.describe("account deletion — client flow", () => {
  test("client completes the four-step dialog, sees status and cancels from the dashboard banner", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const log = [];
    await installApiMocks(page, { role: "client", accountDeletionLog: log });
    await page.goto("/dashboard/profile");

    await expect(
      page.getByRole("heading", { level: 2, name: "Danger zone" }),
    ).toBeVisible();
    await expect(
      page.getByText(/Close and delete your account after a 14-day waiting period/i),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: /scheduled for deletion/i }),
    ).toHaveCount(0);

    const startButton = page.getByRole("button", { name: "Delete account" });
    await expect(startButton).toBeVisible();
    await startButton.click();

    const dialog = page.getByRole("dialog", { name: /delete your account/i });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: /consequences and reason/i }),
    ).toBeVisible();

    // Validation: reason is required before continuing.
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(dialog.getByText("Choose a reason.")).toBeVisible();

    // The reason step warns against unnecessary sensitive details.
    const warning = dialog.locator('[role="note"]');
    await expect(warning).toBeVisible();
    await expect(warning).toContainText(/Do not include sensitive details/i);
    await expect(warning).toContainText(/visible to admins/i);
    const warningFontSize = await warning
      .locator("span")
      .last()
      .evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
    expect(warningFontSize).toBeGreaterThanOrEqual(11);

    await dialog.getByLabel("I no longer need the account").check();
    await dialog
      .getByLabel("Additional details")
      .fill("Moving abroad, no longer need the account.");
    await expect(dialog.getByText(/\/500 characters/i)).toBeVisible();
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();

    // Step 2: clear precheck.
    await expect(
      dialog.getByRole("heading", { name: /clear blockers and balances/i }),
    ).toBeVisible();
    await expect(dialog.getByText("No blockers found")).toBeVisible();
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();

    // Step 3: phrase, three acknowledgements and password.
    await expect(
      dialog.getByRole("heading", { name: /confirm and verify/i }),
    ).toBeVisible();
    await expect(dialog.getByText("DELETE MY ACCOUNT", { exact: true }).first()).toBeVisible();
    await dialog
      .getByRole("textbox", { name: "Confirmation phrase" })
      .fill("DELETE MY ACCOUNT");
    const checkboxes = dialog.getByRole("checkbox");
    await expect(checkboxes).toHaveCount(3);
    for (let index = 0; index < 3; index += 1) {
      await checkboxes.nth(index).check();
    }
    await dialog.getByLabel(/current password/i).fill("Client@2026");
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();

    // Step 4: review and submit.
    await expect(
      dialog.getByRole("heading", { name: /review and submit/i }),
    ).toBeVisible();
    await expect(dialog.getByText("I no longer need the account")).toBeVisible();
    await expect(
      dialog.getByText("Moving abroad, no longer need the account."),
    ).toBeVisible();
    await expect(dialog.getByText("Request summary")).toBeVisible();

    const [submitRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" &&
          pathnameOf(request) === "/api/user/account-deletion",
      ),
      dialog.getByRole("button", { name: "Request account deletion" }).click(),
    ]);
    expect(submitRequest.postDataJSON()).toEqual({
      reasonCategory: "no_longer_needed",
      reasonText: "Moving abroad, no longer need the account.",
      confirmationPhrase: "DELETE MY ACCOUNT",
      acknowledgements: {
        gracePeriod: true,
        immediateDeactivation: true,
        financialRecordsRetained: true,
      },
      locale: "en",
      password: "Client@2026",
    });

    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText(
        "Account deletion scheduled. Your account is now deactivated; you can cancel before the deletion date.",
      ),
    ).toBeVisible();
    await expect(page.getByText("Deletion scheduled", { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        "Your account is deactivated now. You can still sign in and cancel before the deletion date.",
      ),
    ).toBeVisible();
    await expect(page.getByText("Deletion date and time")).toBeVisible();
    await expect(page.locator("main time[datetime]").first()).toBeVisible();

    // The banner is persistent across the dashboard, not only on profile.
    const bannerName = "Your account is scheduled for deletion";
    await expect(page.getByRole("region", { name: bannerName })).toBeVisible();
    await page.goto("/dashboard");
    const banner = page.getByRole("region", { name: bannerName });
    await expect(banner).toBeVisible();
    await expect(banner).toContainText(/Deletion date:/i);
    await expect(
      banner.getByRole("button", { name: "Cancel deletion" }),
    ).toBeVisible();

    await banner.getByRole("button", { name: "Cancel deletion" }).click();
    await expect(
      banner.getByText(/Cancel the deletion request now\?/i),
    ).toBeVisible();
    const [cancelRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" &&
          pathnameOf(request) === "/api/user/account-deletion/cancel",
      ),
      banner.getByRole("button", { name: "Yes, cancel deletion" }).click(),
    ]);
    expect(cancelRequest.postDataJSON()).toEqual({ locale: "en" });

    await expect(
      page.getByText("Account deletion cancelled. Your account is active again."),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: bannerName }),
    ).toHaveCount(0);

    await page.goto("/dashboard/profile");
    await expect(page.getByRole("button", { name: "Delete account" })).toBeVisible();
    await expect(page.getByText("Deletion scheduled", { exact: true })).toHaveCount(0);

    expect(log).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "submit",
          payload: expect.objectContaining({
            reasonCategory: "no_longer_needed",
            confirmationPhrase: "DELETE MY ACCOUNT",
            locale: "en",
          }),
        }),
        expect.objectContaining({ type: "cancel", payload: { locale: "en" } }),
      ]),
    );
  });

  test("active blocked request shows its state and resubmit action in profile and banner", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const scheduledFor = isoFromNow(9 * DAY);
    await installApiMocks(page, {
      role: "client",
      accountDeletion: {
        id: "adr_blocked_1",
        status: "blocked",
        reasonCategory: "privacy_concern",
        reasonText: "Please remove my details.",
        requestedAt: isoFromNow(-5 * DAY),
        scheduledFor,
        blockedAt: isoFromNow(-1 * DAY),
        blockedReason: "Available balance must be withdrawn before deletion.",
        blockers: [
          {
            code: "available_balance",
            message: "Available balance must be withdrawn before deletion.",
            amount: 12.5,
            currency: "eur",
          },
        ],
        timeRemainingMs: 0,
      },
    });
    await page.goto("/dashboard/profile");

    const banner = page.getByRole("region", {
      name: "Account deletion is blocked",
    });
    await expect(banner).toBeVisible();
    await expect(banner).toContainText(/Deletion is paused until you resolve the blocker/i);
    await expect(banner).toContainText(/Scheduled date on record:/i);
    await expect(
      banner.getByRole("link", { name: "View details" }),
    ).toHaveAttribute("href", "/dashboard/profile");

    await expect(
      page.getByText("Deletion blocked — action needed", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Deletion is paused until the blockers below are resolved. Resolving them and submitting a new request restarts the 14-day waiting period.",
      ),
    ).toBeVisible();
    await expect(page.getByText("Blocked reason")).toBeVisible();
    await expect(
      page
        .getByText(
          "You still have an available balance. Withdraw or settle it before deleting your account.",
        )
        .first(),
    ).toBeVisible();
    await expect(page.getByText(/12,50\s*€/).first()).toBeVisible();

    const resubmit = page.getByRole("button", {
      name: "Resolve blockers and submit again",
    });
    await expect(resubmit).toBeVisible();
    await resubmit.click();
    const dialog = page.getByRole("dialog", { name: /delete your account/i });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: /consequences and reason/i }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("account deletion — provider blockers", () => {
  test("blocked precheck lists balance and withdrawal blockers, finance link and final-balance withdrawal", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const log = [];
    await installApiMocks(page, {
      role: "provider",
      accountDeletionLog: log,
      accountDeletionPrecheck: {
        eligibility: {
          canRequest: false,
          adminExcluded: false,
          recentAuthLockUntil: null,
        },
        blockers: [
          {
            code: "available_balance",
            message: "Available balance must be withdrawn before deletion.",
            amount: 34.34,
            currency: "eur",
            financeLink: "/dashboard/finance",
          },
          {
            code: "pending_withdrawal",
            message: "A withdrawal is still pending.",
            amount: null,
            financeLink: "/dashboard/finance",
          },
        ],
        availableBalance: 34.34,
        currency: "eur",
        financeLink: "/dashboard/finance",
        finalBalanceWithdrawal: {
          eligible: true,
          amount: 34.34,
          currency: "eur",
          canWithdraw: true,
        },
        reAuth: {
          requiresPassword: true,
          requiresEmailCode: false,
          requiresTotp: false,
        },
      },
    });
    await page.goto("/dashboard/profile");

    await expect(
      page.getByRole("heading", { level: 2, name: "Danger zone" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("dialog", { name: /delete your account/i });
    await dialog.getByLabel("I no longer need the account").check();
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();

    await expect(
      dialog.getByRole("heading", { name: /clear blockers and balances/i }),
    ).toBeVisible();
    await expect(
      dialog.getByText("Available balance", { exact: true }),
    ).toBeVisible();
    await expect(dialog.getByText(/34,34\s*€/).first()).toBeVisible();
    await expect(
      dialog.getByText(
        "You still have an available balance. Withdraw or settle it before deleting your account.",
      ),
    ).toBeVisible();
    await expect(
      dialog.getByText(
        "A withdrawal is still being processed. Wait until it is paid.",
      ),
    ).toBeVisible();
    await expect(dialog.getByText("Current blockers")).toBeVisible();

    const financeLink = dialog
      .getByRole("link", { name: /open finance/i })
      .first();
    await expect(financeLink).toBeVisible();
    await expect(financeLink).toHaveAttribute("href", "/dashboard/finance");

    const nextButton = dialog.getByRole("button", {
      name: "Continue",
      exact: true,
    });
    await expect(nextButton).toBeDisabled();
    await expect(
      dialog.getByText("Resolve every blocker above to continue."),
    ).toBeVisible();

    await expect(
      dialog.getByText("Final-balance withdrawal available"),
    ).toBeVisible();
    const finalWithdrawal = dialog.getByRole("button", {
      name: "Request final-balance withdrawal",
    });
    await expect(finalWithdrawal).toBeEnabled();
    const [withdrawRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" &&
          pathnameOf(request) === "/api/payouts/provider/withdrawals",
      ),
      finalWithdrawal.click(),
    ]);
    expect(withdrawRequest.postDataJSON()).toEqual({
      amount: 34.34,
      isFinalBalance: true,
    });
    await expect(
      dialog.getByText(/Final-balance withdrawal requested/i),
    ).toBeVisible();
    await expect(finalWithdrawal).toBeDisabled();

    expect(log).toEqual(
      expect.arrayContaining([
        {
          type: "final-withdrawal",
          payload: { amount: 34.34, isFinalBalance: true },
        },
      ]),
    );
  });

  test("a server 409 blocker response returns the user to step 2 with the blockers", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await installApiMocks(page, { role: "provider" });
    const blockers = [
      {
        code: "pending_withdrawal",
        message: "A pending withdrawal must be paid before deletion.",
        amount: 20,
        currency: "eur",
        financeLink: "/dashboard/finance",
      },
    ];
    // Registered after installApiMocks so it intercepts the submit POST first.
    await page.route("**/api/user/account-deletion", (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      return json(
        route,
        {
          success: false,
          message: "Resolve the blockers below before requesting deletion.",
          blockers,
        },
        409,
      );
    });

    await page.goto("/dashboard/profile");
    await page.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("dialog", { name: /delete your account/i });
    await completeClientDetailsStep(dialog, {
      continueLabel: "Continue",
    });

    await dialog
      .getByRole("textbox", { name: "Confirmation phrase" })
      .fill("DELETE MY ACCOUNT");
    const checkboxes = dialog.getByRole("checkbox");
    for (let index = 0; index < 3; index += 1) {
      await checkboxes.nth(index).check();
    }
    await dialog.getByLabel(/current password/i).fill("Client@2026");
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      dialog.getByRole("heading", { name: /review and submit/i }),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Request account deletion" }).click();

    await expect(
      dialog.getByRole("heading", { name: /clear blockers and balances/i }),
    ).toBeVisible();
    await expect(
      dialog.getByText("Resolve the blockers below before requesting deletion."),
    ).toBeVisible();
    await expect(
      dialog.getByText(
        "A withdrawal is still being processed. Wait until it is paid.",
      ),
    ).toBeVisible();
    await expect(dialog.getByText(/20,00\s*€/).first()).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /open finance/i }).first(),
    ).toHaveAttribute("href", "/dashboard/finance");
    await expect(
      dialog.getByRole("button", { name: "Continue", exact: true }),
    ).toBeDisabled();
    await expect(dialog.getByText("Current blockers")).toBeVisible();
  });
});

test.describe("account deletion — admin restrictions", () => {
  for (const role of ["admin", "super_admin"]) {
    test(`${role} profile explains self-service deletion is unavailable and shows no delete button`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await installApiMocks(page, { role });
      await page.goto("/dashboard/profile");

      await expect(
        page.getByRole("heading", { level: 2, name: "Danger zone" }),
      ).toBeVisible();
      await expect(
        page.getByText(
          "Self-service account deletion is not available for admin accounts.",
        ),
      ).toBeVisible();
      await expect(
        page.getByText(/manual, audited procedure handled by a super admin/i),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /delete account/i }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: /resolve blockers and submit again/i }),
      ).toHaveCount(0);
    });
  }
});

test.describe("account deletion — admin queue", () => {
  test("admin lists, searches, opens a blocked request, adds a note and cancels with a required note", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const adminLog = [];
    await installApiMocks(page, {
      role: "admin",
      accountDeletionAdmin: adminDeletionFixtures(),
      adminAccountDeletionLog: adminLog,
    });

    await page.goto("/dashboard");
    const sidebar = page.locator("#dashboard-sidebar");
    const navLink = sidebar.getByRole("link", { name: /account deletions/i });
    await expect(navLink).toBeVisible();
    await expect(navLink).toHaveAttribute(
      "href",
      "/dashboard/account-deletions",
    );
    await navLink.click();
    await expect(page).toHaveURL(/\/dashboard\/account-deletions$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Account deletions" }),
    ).toBeVisible();

    // Tabs with server counts.
    for (const [label, count] of [
      ["Scheduled", 1],
      ["Blocked", 1],
      ["Completed", 1],
      ["Cancelled", 1],
    ]) {
      await expect(
        page.getByRole("button", {
          name: new RegExp(`${label}\\s*${count}`, "i"),
        }),
      ).toBeVisible();
    }

    // Default Scheduled tab lists the scheduled request.
    await expect(page.getByText("Carla Client").first()).toBeVisible();
    await expect(page.getByText("carla.client@example.com").first()).toBeVisible();
    await expect(page.getByText("Pia Provider")).toHaveCount(0);

    // Search narrows and can be cleared.
    const search = page.getByLabel("Search requests");
    await search.fill("carla");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByText("Carla Client").first()).toBeVisible();
    await search.fill("nobody");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(
      page.getByText("No requests match these filters"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByText("Carla Client").first()).toBeVisible();
    await expect(search).toHaveValue("");

    // Blocked tab and detail view.
    await page.getByRole("button", { name: /blocked\s*1/i }).click();
    await expect(page.getByText("Pia Provider").first()).toBeVisible();
    await page
      .getByRole("link", { name: /open deletion request for pia provider/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/dashboard\/account-deletions\/adr_admin_2$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Pia Provider" }),
    ).toBeVisible();

    // Request summary and blockers.
    await expect(page.getByText("adr_admin_2")).toBeVisible();
    await expect(page.getByText("Pausing my work in Germany.")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Blockers" }),
    ).toBeVisible();
    await expect(
      page
        .getByText("Available balance must be withdrawn before deletion.")
        .first(),
    ).toBeVisible();
    await expect(page.getByText("available_balance")).toBeVisible();
    await expect(page.getByText(/24,50\s*€/).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Open finance page" }),
    ).toHaveAttribute("href", "/dashboard/finance");

    // Audit history.
    const auditCard = page
      .getByRole("heading", { level: 2, name: "Audit history" })
      .locator("xpath=ancestor::section[1]");
    await expect(
      auditCard.getByText(/Audit: Account Deletion Blocked/i),
    ).toBeVisible();
    await expect(auditCard.getByText("Pending withdrawal detected")).toBeVisible();
    await expect(auditCard.getByText("System").first()).toBeVisible();

    // Related user, withdrawal and order links.
    await expect(
      page.getByRole("link", { name: "Open user records" }),
    ).toHaveAttribute("href", "/dashboard/users");
    await expect(
      page.getByRole("link", { name: "Open withdrawals" }),
    ).toHaveAttribute("href", "/dashboard/withdrawals");
    await expect(
      page.getByRole("link", { name: "Open orders" }),
    ).toHaveAttribute("href", "/dashboard/orders");

    const withdrawalsCard = page
      .getByRole("heading", { level: 2, name: "Withdrawals" })
      .locator("xpath=ancestor::section[1]");
    await expect(withdrawalsCard.getByText("wd_admin_1")).toBeVisible();
    await expect(withdrawalsCard.getByText("Final balance")).toBeVisible();
    await expect(
      withdrawalsCard.getByText("Requested", { exact: true }).first(),
    ).toBeVisible();

    const ordersCard = page
      .getByRole("heading", { level: 2, name: "Orders" })
      .locator("xpath=ancestor::section[1]");
    const orderLink = ordersCard.getByRole("link", {
      name: "Open order ord_admin_1",
    });
    await expect(orderLink).toHaveAttribute(
      "href",
      "/dashboard/orders?order=ord_admin_1",
    );

    // Internal note requires text, then posts and renders.
    const noteField = page.getByLabel("Add internal note");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByText("Enter a note before saving.")).toBeVisible();
    await noteField.fill("Reviewed with support.");
    const [noteRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" &&
          pathnameOf(request) ===
            "/api/admin/account-deletions/adr_admin_2/note",
      ),
      page.getByRole("button", { name: "Save note" }).click(),
    ]);
    expect(noteRequest.postDataJSON()).toEqual({
      note: "Reviewed with support.",
    });
    await expect(page.getByText("Internal note saved.")).toBeVisible();
    await expect(page.getByText("Reviewed with support.").first()).toBeVisible();

    // Admin cancel requires a note, then posts and updates the request.
    await page.getByRole("button", { name: "Cancel request" }).click();
    const cancelDialog = page.getByRole("dialog", {
      name: "Cancel account deletion request",
    });
    await expect(cancelDialog).toBeVisible();
    await cancelDialog.getByRole("button", { name: "Cancel request" }).click();
    await expect(
      cancelDialog.getByText("Enter a note before cancelling the request."),
    ).toBeVisible();
    await cancelDialog
      .getByLabel(/cancellation note/i)
      .fill("User contacted support.");
    const [cancelRequest] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" &&
          pathnameOf(request) ===
            "/api/admin/account-deletions/adr_admin_2/cancel",
      ),
      cancelDialog.getByRole("button", { name: "Cancel request" }).click(),
    ]);
    expect(cancelRequest.postDataJSON()).toEqual({
      note: "User contacted support.",
    });
    await expect(cancelDialog).toHaveCount(0);
    await expect(
      page.getByText("Deletion request cancelled. The user has been emailed."),
    ).toBeVisible();
    await expect(
      page.getByText(/already Cancelled/i),
    ).toBeVisible();

    expect(adminLog).toEqual(
      expect.arrayContaining([
        {
          type: "note",
          id: "adr_admin_2",
          payload: { note: "Reviewed with support." },
        },
        {
          type: "cancel",
          id: "adr_admin_2",
          payload: { note: "User contacted support." },
        },
      ]),
    );
  });

  test("admin receives an account-category notification linking to the queue", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await installApiMocks(page, {
      role: "admin",
      accountDeletionAdmin: adminDeletionFixtures(),
      notifications: [
        {
          id: "notif_account_1",
          title: "New account deletion request",
          message: "Carla Client requested account deletion.",
          type: "info",
          category: "account",
          isRead: false,
          createdAt: new Date().toISOString(),
          link: "/dashboard/account-deletions",
          linkType: "account",
        },
      ],
    });
    await page.goto("/dashboard/notifications");

    await expect(
      page
        .getByText("New account deletion request")
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    const notificationLink = page
      .getByRole("link", { name: /new account deletion request/i })
      .first();
    await expect(notificationLink).toHaveAttribute(
      "href",
      "/dashboard/account-deletions",
    );
    await notificationLink.click();
    await expect(page).toHaveURL(/\/dashboard\/account-deletions$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Account deletions" }),
    ).toBeVisible();
  });

  test("super_admin can open the queue and inspect a request", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await installApiMocks(page, {
      role: "super_admin",
      accountDeletionAdmin: adminDeletionFixtures(),
    });
    await page.goto("/dashboard");

    const sidebar = page.locator("#dashboard-sidebar");
    const navLink = sidebar.getByRole("link", { name: /account deletions/i });
    await expect(navLink).toBeVisible();
    await expect(navLink).toHaveAttribute(
      "href",
      "/dashboard/account-deletions",
    );

    await page.goto("/dashboard/account-deletions");
    await expect(
      page.getByRole("heading", { level: 1, name: "Account deletions" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /scheduled\s*1/i }),
    ).toBeVisible();
    await expect(page.getByText("Carla Client").first()).toBeVisible();

    await page.getByRole("button", { name: /blocked\s*1/i }).click();
    await page
      .getByRole("link", { name: /open deletion request for pia provider/i })
      .first()
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Pia Provider" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Blockers" }),
    ).toBeVisible();
  });

  for (const role of ["client", "provider"]) {
    test(`${role} cannot reach the admin account deletion queue`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await installApiMocks(page, { role });
      const adminRequests = [];
      page.on("request", (request) => {
        if (request.url().includes("/api/admin/account-deletions")) {
          adminRequests.push(request.url());
        }
      });

      await page.goto("/dashboard");
      await expect(
        page.locator("#dashboard-sidebar").getByRole("link", {
          name: /account deletions/i,
        }),
      ).toHaveCount(0);

      await page.goto("/dashboard/account-deletions");
      await expect(
        page.getByRole("heading", { level: 1, name: /account deletions/i }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: /scheduled/i }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("heading", { level: 1, name: /page not found/i }),
      ).toBeVisible();
      expect(adminRequests).toEqual([]);
    });
  }
});

test.describe("account deletion — cross-cutting", () => {
  test("dialog fits 320px, moves focus inside and closes on Escape", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await installApiMocks(page, { role: "client" });
    await page.addInitScript(dismissConsentScript);
    await page.goto("/dashboard/profile");

    const trigger = page.getByRole("button", { name: "Delete account" });
    await expect(trigger).toBeVisible();
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox).not.toBeNull();
    expect(triggerBox.height).toBeGreaterThanOrEqual(43.5);
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: /delete your account/i });
    await expect(dialog).toBeVisible();
    const closeBox = await dialog
      .getByRole("button", { name: /close account deletion dialog/i })
      .boundingBox();
    expect(closeBox).not.toBeNull();
    expect(closeBox.height).toBeGreaterThanOrEqual(43.5);
    await expect
      .poll(() =>
        page.evaluate(() =>
          Boolean(document.activeElement?.closest('[role="dialog"]')),
        ),
      )
      .toBe(true);
    await expectDialogFits(page, dialog);
    await expectDialogTextFloor(dialog);

    // Step 2 also fits on the smallest viewport.
    await dialog.getByLabel("I no longer need the account").check();
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      dialog.getByRole("heading", { name: /clear blockers and balances/i }),
    ).toBeVisible();
    await expect(dialog.getByText("No blockers found")).toBeVisible();
    await expectDialogFits(page, dialog);

    // Step 3 with the confirmation form still fits.
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      dialog.getByRole("heading", { name: /confirm and verify/i }),
    ).toBeVisible();
    await expectDialogFits(page, dialog);

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("dialog renders in light and dark themes", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await installApiMocks(page, { role: "client" });
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.setItem(
        "ga:analytics:consent:v1",
        JSON.stringify({ analytics: false, marketing: false, version: "1" }),
      );
      localStorage.setItem("ga_theme", "light");
    });
    await page.goto("/dashboard/profile");

    const readDialogTheme = async () => {
      const dialog = page.getByRole("dialog", { name: /delete your account/i });
      await expect(dialog).toBeVisible();
      const colors = await dialog.evaluate((node) => {
        const style = getComputedStyle(node);
        return {
          background: style.backgroundColor,
          color: style.color,
        };
      });
      const isDark = await page.evaluate(() =>
        document.documentElement.classList.contains("dark"),
      );
      return { ...colors, isDark };
    };

    await page.getByRole("button", { name: "Delete account" }).click();
    const light = await readDialogTheme();
    expect(light.isDark).toBe(false);
    expect(light.background).not.toBe("rgba(0, 0, 0, 0)");
    await expect(
      page.getByRole("dialog").locator('[role="note"]'),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.evaluate(() => localStorage.setItem("ga_theme", "dark"));
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Delete account" }).click();
    const dark = await readDialogTheme();
    expect(dark.isDark).toBe(true);
    expect(dark.background).not.toBe("rgba(0, 0, 0, 0)");
    expect(dark.background).not.toBe(light.background);
    expect(dark.color).not.toBe(light.color);
    await expect(
      page.getByRole("dialog").locator('[role="note"]'),
    ).toBeVisible();
  });

  const localeCases = [
    {
      code: "en",
      dir: "ltr",
      title: "Danger zone",
      start: "Delete account",
      dialogName: /delete your account/i,
      continueLabel: "Continue",
      step1Title: /consequences and reason/i,
      reason: "I no longer need the account",
      noteLabel: "Additional details",
      warning: /Do not include sensitive details/i,
      step3Title: /confirm and verify/i,
      phrase: "DELETE MY ACCOUNT",
      phraseLabel: "Confirmation phrase",
      passwordLabel: "Current password",
      step4Title: /review and submit/i,
      submit: "Request account deletion",
    },
    {
      code: "de",
      dir: "ltr",
      title: "Gefahrenbereich",
      start: "Konto löschen",
      dialogName: /Konto löschen/i,
      continueLabel: "Weiter",
      step1Title: /Folgen und Grund/i,
      reason: "Ich brauche das Konto nicht mehr",
      noteLabel: "Zusätzliche Angaben",
      warning: /Gib keine sensiblen Angaben/i,
      step3Title: /Bestätigen und Identität prüfen/i,
      phrase: "MEIN KONTO LÖSCHEN",
      phraseLabel: "Bestätigungssatz",
      passwordLabel: "Aktuelles Passwort",
      step4Title: /Prüfen und absenden/i,
      submit: "Kontolöschung beantragen",
    },
    {
      code: "ar",
      dir: "rtl",
      title: "منطقة الخطر",
      start: "حذف الحساب",
      dialogName: /حذف حسابك/i,
      continueLabel: "متابعة",
      step1Title: /العواقب والسبب/i,
      reason: "لم أعد بحاجة إلى الحساب",
      noteLabel: "تفاصيل إضافية",
      warning: /لا تُدرج تفاصيل حساسة/i,
      step3Title: /التأكيد والتحقق من هويتك/i,
      phrase: "حذف حسابي",
      phraseLabel: "عبارة التأكيد",
      passwordLabel: "كلمة المرور الحالية",
      step4Title: /المراجعة والإرسال/i,
      submit: "طلب حذف الحساب",
    },
  ];

  for (const locale of localeCases) {
    test(`${locale.code} deletion dialog uses localized copy at 320px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 720 });
      await setLanguage(page, locale.code);
      await page.addInitScript(dismissConsentScript);
      await installApiMocks(page, { role: "client" });
      await page.goto("/dashboard/profile");

      await expect(page.locator("html")).toHaveAttribute("lang", locale.code);
      await expect(page.locator("html")).toHaveAttribute("dir", locale.dir);
      await expect(
        page.getByRole("heading", { level: 2, name: locale.title }),
      ).toBeVisible();

      await page.getByRole("button", { name: locale.start }).click();
      const dialog = page.getByRole("dialog", { name: locale.dialogName });
      await expect(dialog).toBeVisible();
      await expect(
        dialog.getByRole("heading", { name: locale.step1Title }),
      ).toBeVisible();
      await expect(dialog.locator('[role="note"]')).toContainText(locale.warning);
      await expectDialogFits(page, dialog);

      await dialog.getByLabel(locale.reason).check();
      await dialog.getByLabel(locale.noteLabel).fill("Umzug ins Ausland.");
      await dialog
        .getByRole("button", { name: locale.continueLabel, exact: true })
        .click();
      const continueButton = dialog.getByRole("button", {
        name: locale.continueLabel,
        exact: true,
      });
      await expect(continueButton).toBeEnabled();
      await continueButton.click();

      await expect(
        dialog.getByRole("heading", { name: locale.step3Title }),
      ).toBeVisible();
      await expectDialogFits(page, dialog);
      await expect(
        dialog.getByText(locale.phrase, { exact: true }).first(),
      ).toBeVisible();
      await dialog
        .getByRole("textbox", { name: locale.phraseLabel })
        .fill(locale.phrase);
      const checkboxes = dialog.getByRole("checkbox");
      await expect(checkboxes).toHaveCount(3);
      for (let index = 0; index < 3; index += 1) {
        await checkboxes.nth(index).check();
      }
      await dialog.getByLabel(locale.passwordLabel).fill("Client@2026");
      await dialog
        .getByRole("button", { name: locale.continueLabel, exact: true })
        .click();

      await expect(
        dialog.getByRole("heading", { name: locale.step4Title }),
      ).toBeVisible();
      await expectDialogFits(page, dialog);

      const [submitRequest] = await Promise.all([
        page.waitForRequest(
          (request) =>
            request.method() === "POST" &&
            pathnameOf(request) === "/api/user/account-deletion",
        ),
        dialog.getByRole("button", { name: locale.submit }).click(),
      ]);
      const payload = submitRequest.postDataJSON();
      expect(payload.confirmationPhrase).toBe(locale.phrase);
      expect(payload.locale).toBe(locale.code);
      expect(payload.reasonCategory).toBe("no_longer_needed");
      expect(dialog).toHaveCount(0);
    });
  }

  const adminLocaleCases = [
    {
      code: "en",
      dir: "ltr",
      title: "Account deletions",
      tabsLabel: "Account deletion request status",
    },
    {
      code: "de",
      dir: "ltr",
      title: "Kontolöschungen",
      tabsLabel: "Status der Kontolöschungsanträge",
    },
    {
      code: "ar",
      dir: "rtl",
      title: "حذف الحسابات",
      tabsLabel: "حالة طلبات حذف الحسابات",
    },
  ];

  for (const locale of adminLocaleCases) {
    test(`${locale.code} admin account deletions queue is localized at 320px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await setLanguage(page, locale.code);
      await installApiMocks(page, {
        role: "admin",
        accountDeletionAdmin: adminDeletionFixtures(),
      });
      await page.goto("/dashboard/account-deletions");

      await expect(page.locator("html")).toHaveAttribute("lang", locale.code);
      await expect(page.locator("html")).toHaveAttribute("dir", locale.dir);
      await expect(
        page.getByRole("heading", { level: 1, name: locale.title }),
      ).toBeVisible();
      const tabs = page.getByRole("group", { name: locale.tabsLabel });
      await expect(tabs.getByRole("button")).toHaveCount(4);
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).not.toMatch(/accountDeletion\./);
      expect(bodyText).not.toMatch(/admin\.accountDeletions\./);
      await expectNoHorizontalScroll(page);
    });
  }

  for (const theme of ["light", "dark"]) {
    test(`320px profile banner and admin queue fit in ${theme} theme`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.addInitScript((selectedTheme) => {
        try {
          window.localStorage.setItem("ga_theme", selectedTheme);
        } catch {
          // Storage can be unavailable.
        }
      }, theme);
      const scheduledFor = isoFromNow(12 * DAY);
      await installApiMocks(page, {
        role: "client",
        accountDeletion: {
          id: "adr_mobile_1",
          status: "scheduled",
          reasonCategory: "no_longer_needed",
          reasonText: "Leaving the country.",
          requestedAt: isoFromNow(-2 * DAY),
          scheduledFor,
        },
      });
      await page.goto("/dashboard/profile");

      const html = page.locator("html");
      if (theme === "dark") {
        await expect(html).toHaveClass(/dark/);
      } else {
        await expect(html).not.toHaveClass(/dark/);
      }
      await expect(
        page.getByRole("region", {
          name: /your account is scheduled for deletion/i,
        }),
      ).toBeVisible();
      await expect(page.getByText("Deletion scheduled", { exact: true })).toBeVisible();
      await expectNoHorizontalScroll(page);

      await installApiMocks(page, {
        role: "admin",
        accountDeletionAdmin: adminDeletionFixtures(),
      });
      await page.goto("/dashboard/account-deletions");
      await expect(
        page.getByRole("heading", { level: 1, name: "Account deletions" }),
      ).toBeVisible();
      await expect(
        page
          .getByRole("link", { name: /open deletion request for carla client/i })
          .first(),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }
});
