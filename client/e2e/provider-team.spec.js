import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const spaNavigate = async (page, path) => {
  await page.evaluate((next) => {
    window.history.pushState({}, "", next);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
  await expect(page).toHaveURL(new RegExp(`${path}$`));
};

const apiRequestRecorder = (page) => {
  const requests = [];
  page.on("request", (request) => {
    try {
      const url = new URL(request.url());
      if (url.pathname.startsWith("/api/")) {
        requests.push({ path: url.pathname, method: request.method() });
      }
    } catch {
      // Ignore non-HTTP requests.
    }
  });
  return requests;
};

test("company owner sees Team navigation and legacy clients URL redirects", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard");
  const sidebar = page.locator("#ga-portal-sidebar");
  await expect(sidebar.locator('a[href="/dashboard/team"]')).toHaveCount(1);
  await expect(sidebar.locator('a[href="/dashboard/finance"]')).toHaveCount(1);

  await page.goto("/dashboard/clients");
  await expect(page).toHaveURL(/\/dashboard\/team$/);
  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: /^team$/i }),
  ).toBeVisible();
  await expect(main.getByRole("button", { name: /^refresh$/i })).toBeVisible();
  await expect(
    main.getByRole("button", { name: /invite team member/i }),
  ).toBeVisible();
  await expect(
    main.getByText("Operations access", { exact: true }),
  ).toBeVisible();
  await expect(
    main.getByText("Finance access (optional)", { exact: true }),
  ).toBeVisible();
  await expect(
    main.getByRole("button", { name: /^members \(2\)$/i }),
  ).toBeVisible();
  await expect(
    main.getByRole("button", { name: /^invitations \(1\)$/i }),
  ).toBeVisible();
  await expect(main.getByText("Pia Provider").first()).toBeVisible();
  await expect(main.getByText("Owner", { exact: true })).toBeVisible();
  await expect(main.getByText("Full access", { exact: true })).toBeVisible();
  await expect(main.getByText("Jonas Rep", { exact: true })).toBeVisible();
  await expect(main.getByText("Operations", { exact: true }).first()).toBeVisible();
  await expect(
    main.getByText("jonas.rep@example.com", { exact: true }),
  ).toBeVisible();
  await expect(
    main.getByRole("button", { name: /grant finance access/i }),
  ).toBeVisible();
  await expect(main.getByRole("button", { name: /^remove$/i })).toHaveCount(1);
});

test("company owner invites operations and finance team members", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.addInitScript(() => {
    try {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text) => {
            window.__copiedLink = text;
          },
        },
      });
    } catch {
      // Clipboard fallback in the app still updates the button state.
    }
  });
  await page.goto("/dashboard/team");

  await page
    .getByRole("button", { name: /invite team member/i })
    .first()
    .click();
  let dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/invite a team member/i)).toBeVisible();
  await dialog.getByLabel(/work email/i).fill("ops.new@example.com");
  await expect(
    dialog.locator('input[type="radio"][value="operations"]'),
  ).toBeChecked();
  const firstRequestPromise = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/invites") &&
      request.method() === "POST",
  );
  await dialog.getByRole("button", { name: /send invitation/i }).click();
  const firstRequest = await firstRequestPromise;
  expect(firstRequest.postDataJSON()).toEqual({
    email: "ops.new@example.com",
    accessLevel: "operations",
  });

  const firstResult = page.getByRole("dialog");
  await expect(
    firstResult.getByText("Invitation sent", { exact: true }),
  ).toBeVisible();
  await expect(
    firstResult.getByText(
      /we sent an invitation to ops\.new@example\.com\. access: team member/i,
    ),
  ).toBeVisible();
  const firstLink = await firstResult
    .getByLabel(/one-time invitation link/i)
    .inputValue();
  expect(firstLink).toMatch(/^https:\/\/germany-assist\.com\/join\/team\//);
  await firstResult.getByRole("button", { name: /copy link/i }).click();
  await expect(
    firstResult.getByRole("button", { name: /^copied$/i }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__copiedLink))
    .toBe(firstLink);
  await firstResult.getByRole("button", { name: /^done$/i }).click();
  await expect(firstResult).toHaveCount(0);

  await page
    .getByRole("button", { name: /invite team member/i })
    .first()
    .click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel(/work email/i).fill("finance.new@example.com");
  await dialog
    .locator('input[type="radio"][value="operations_finance"]')
    .check();
  await expect(
    dialog.locator('input[type="radio"][value="operations_finance"]'),
  ).toBeChecked();
  const secondRequestPromise = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/invites") &&
      request.method() === "POST",
  );
  await dialog.getByRole("button", { name: /send invitation/i }).click();
  const secondRequest = await secondRequestPromise;
  expect(secondRequest.postDataJSON()).toEqual({
    email: "finance.new@example.com",
    accessLevel: "operations_finance",
  });

  const secondResult = page.getByRole("dialog");
  const financeBody = secondResult.getByText(
    /we sent an invitation to finance\.new@example\.com\. access:/i,
  );
  await expect(financeBody).toBeVisible();
  await expect(financeBody).toContainText("Team member · Finance access");
  await expect(
    secondResult.getByLabel(/one-time invitation link/i),
  ).toHaveValue(/\/join\/team\//);
  await secondResult.getByRole("button", { name: /^done$/i }).click();
  await expect(secondResult).toHaveCount(0);

  await page.getByRole("button", { name: /^invitations \(3\)$/i }).click();
  await expect(
    page.getByText("ops.new@example.com", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("finance.new@example.com", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("pending.staff@example.com", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Team member · Finance access", { exact: true }).first(),
  ).toBeVisible();
});

test("company owner grants and revokes finance access and removes a team member", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/team");
  const main = page.getByRole("main");

  const grantRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/members/mem_jonas/access") &&
      request.method() === "PATCH",
  );
  await main.getByRole("button", { name: /^grant finance access$/i }).click();
  const grant = await grantRequest;
  expect(grant.postDataJSON()).toEqual({
    accessLevel: "operations_finance",
  });
  await expect(
    main.getByRole("button", { name: /remove finance access/i }),
  ).toBeVisible();
  await expect(
    main.getByText("Finance access", { exact: true }),
  ).toBeVisible();

  const revokeRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/members/mem_jonas/access") &&
      request.method() === "PATCH",
  );
  await main.getByRole("button", { name: /remove finance access/i }).click();
  const revoke = await revokeRequest;
  expect(revoke.postDataJSON()).toEqual({ accessLevel: "operations" });
  await expect(
    main.getByRole("button", { name: /^grant finance access$/i }),
  ).toBeVisible();
  await expect(main.getByText("Finance access", { exact: true })).toHaveCount(
    0,
  );

  await main.getByRole("button", { name: /^remove$/i }).click();
  let dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText("Remove Jonas Rep?", { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByText(/jonas\.rep@example\.com/)).toBeVisible();
  await dialog.getByRole("button", { name: /^keep$/i }).click();
  await expect(dialog).toHaveCount(0);
  await expect(main.getByText("Jonas Rep", { exact: true })).toBeVisible();

  await main.getByRole("button", { name: /^remove$/i }).click();
  dialog = page.getByRole("dialog");
  const deleteRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/members/mem_jonas") &&
      request.method() === "DELETE",
  );
  await dialog.getByRole("button", { name: /remove member/i }).click();
  await deleteRequest;
  await expect(main.getByText("Jonas Rep", { exact: true })).toHaveCount(0);
  await expect(
    main.getByRole("button", { name: /^members \(1\)$/i }),
  ).toBeVisible();
  await expect(main.getByRole("button", { name: /^remove$/i })).toHaveCount(0);
});

test("company owner regenerates and revokes invitations with inline errors", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  let failRevoke = true;
  let revokeAttempts = 0;
  let regenerateCalls = 0;
  page.on("request", (request) => {
    if (
      request.url().endsWith("/api/team/invites/inv_pending_1/regenerate") &&
      request.method() === "POST"
    ) {
      regenerateCalls += 1;
    }
  });
  await page.route("**/api/team/invites/inv_pending_1", (route) => {
    if (route.request().method() === "DELETE" && failRevoke) {
      revokeAttempts += 1;
      return json(route, { message: "Revoke service unavailable" }, 500);
    }
    return route.fallback();
  });

  await page.goto("/dashboard/team");
  await page.getByRole("button", { name: /^invitations \(/i }).click();
  await expect(page.getByText("pending.staff@example.com")).toBeVisible();

  await page.getByRole("button", { name: /^new link$/i }).click();
  let dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/generate a new link for pending\.staff@example\.com/i),
  ).toBeVisible();
  await dialog.getByRole("button", { name: /^keep$/i }).click();
  await expect(dialog).toHaveCount(0);
  expect(regenerateCalls).toBe(0);

  await page.getByRole("button", { name: /^new link$/i }).click();
  dialog = page.getByRole("dialog");
  const regenerateRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/invites/inv_pending_1/regenerate") &&
      request.method() === "POST",
  );
  await dialog.getByRole("button", { name: /send new link/i }).click();
  await regenerateRequest;
  expect(regenerateCalls).toBe(1);
  const result = page.getByRole("dialog");
  await expect(
    result.getByText("Invitation sent", { exact: true }),
  ).toBeVisible();
  await expect(
    result.getByLabel(/one-time invitation link/i),
  ).toHaveValue(/\/join\/team\//);
  await result.getByRole("button", { name: /^done$/i }).click();
  await expect(result).toHaveCount(0);

  await page.getByRole("button", { name: /^revoke$/i }).click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(
      /revoke the invitation for pending\.staff@example\.com/i,
    ),
  ).toBeVisible();
  await dialog.getByRole("button", { name: /revoke invitation/i }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    /revoke service unavailable/i,
  );
  await expect(dialog).toBeVisible();
  expect(revokeAttempts).toBe(1);
  await dialog.getByRole("button", { name: /^keep$/i }).click();
  await expect(dialog).toHaveCount(0);

  failRevoke = false;
  await page.getByRole("button", { name: /^revoke$/i }).click();
  dialog = page.getByRole("dialog");
  const revokeRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/invites/inv_pending_1") &&
      request.method() === "DELETE",
  );
  await dialog.getByRole("button", { name: /revoke invitation/i }).click();
  await revokeRequest;
  await expect(page.getByText("Revoked", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^revoke$/i })).toHaveCount(0);
});

test("freelancer owner has no Team navigation and cannot open the team page", async ({
  page,
}) => {
  await installApiMocks(page, {
    role: "provider",
    providerType: "freelancer",
  });
  const requests = apiRequestRecorder(page);
  await page.goto("/dashboard");
  const sidebar = page.locator("#ga-portal-sidebar");
  await expect(sidebar.locator('a[href="/dashboard/team"]')).toHaveCount(0);
  await expect(sidebar.locator('a[href="/dashboard/finance"]')).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: /invite team member/i }),
  ).toHaveCount(0);

  await page.goto("/dashboard/team");
  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: /^team$/i }),
  ).toBeVisible();
  await expect(
    main.getByText(/team is for company and school accounts/i),
  ).toBeVisible();
  await expect(
    main.getByRole("link", { name: /^profile$/i }),
  ).toHaveAttribute("href", "/dashboard/profile");
  await expect(sidebar.locator('a[href="/dashboard/team"]')).toHaveCount(0);
  expect(
    requests.filter(
      (request) =>
        request.path === "/api/team" || request.path.startsWith("/api/team/"),
    ),
  ).toEqual([]);
});

test("operations representative has no team or finance access and sees operational cards", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider_rep" });
  const requests = apiRequestRecorder(page);
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { level: 1, name: /welcome back, jonas/i }),
  ).toBeVisible();
  const sidebar = page.locator("#ga-portal-sidebar");
  await expect(sidebar.locator('a[href="/dashboard/team"]')).toHaveCount(0);
  await expect(sidebar.locator('a[href="/dashboard/finance"]')).toHaveCount(0);
  await expect(
    page.getByText("Active orders", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Orders to accept", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("Online", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByText("Listed services", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText(/available balance/i)).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  expect(
    requests.filter((request) =>
      request.path.startsWith("/api/payouts/provider"),
    ),
  ).toEqual([]);

  await spaNavigate(page, "/dashboard/team");
  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: /^team$/i }),
  ).toBeVisible();
  await expect(
    main.getByText(/only the owner can manage the team/i).first(),
  ).toBeVisible();
  await expect(
    main.getByRole("link", { name: /back to dashboard/i }),
  ).toHaveAttribute("href", "/dashboard");
  expect(requests.filter((request) => request.path === "/api/team")).toEqual([]);

  const settingsBeforeFinance = requests.filter(
    (request) => request.path === "/api/settings/provider",
  ).length;
  const payoutsBeforeFinance = requests.filter((request) =>
    request.path.startsWith("/api/payouts/"),
  ).length;
  await spaNavigate(page, "/dashboard/finance");
  await expect(
    page.getByRole("heading", { level: 1, name: /^finance$/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/you don't have finance access/i).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /back to dashboard/i }),
  ).toHaveAttribute("href", "/dashboard");
  await expect(
    page.getByRole("button", { name: /withdraw funds/i }),
  ).toHaveCount(0);
  await page.waitForTimeout(150);
  expect(
    requests.filter((request) => request.path.startsWith("/api/payouts/")),
  ).toHaveLength(payoutsBeforeFinance);
  expect(
    requests.filter((request) => request.path === "/api/settings/provider"),
  ).toHaveLength(settingsBeforeFinance);
});

test("finance-enabled representative sees view-only finance without team access", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider_finance" });
  await page.route("**/api/payouts/provider/withdrawals**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (
      request.method() === "GET" &&
      url.pathname === "/api/payouts/provider/withdrawals"
    ) {
      return json(route, {
        data: [
          {
            id: "wd_1",
            reference: "WD-1001",
            destination: "Pia Provider · Test Bank · ••••1234",
            amount: 100,
            createdAt: new Date().toISOString(),
            status: "requested",
          },
        ],
        meta: { page: 1, totalPages: 1, total: 1, limit: 20 },
      });
    }
    return route.fallback();
  });
  const requests = apiRequestRecorder(page);

  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { level: 1, name: /welcome back, fiona/i }),
  ).toBeVisible();
  const sidebar = page.locator("#ga-portal-sidebar");
  await expect(sidebar.locator('a[href="/dashboard/finance"]')).toHaveCount(1);
  await expect(sidebar.locator('a[href="/dashboard/team"]')).toHaveCount(0);
  await expect(page.getByText(/available balance/i).first()).toBeVisible();

  await page.goto("/dashboard/team");
  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: /^team$/i }),
  ).toBeVisible();
  await expect(
    main.getByText(/only the owner can manage the team/i).first(),
  ).toBeVisible();
  expect(
    requests.filter(
      (request) =>
        request.path === "/api/team" || request.path.startsWith("/api/team/"),
    ),
  ).toEqual([]);

  await page.goto("/dashboard/finance");
  await expect(
    page.getByRole("heading", { level: 1, name: /^finance$/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/finance access is view-only/i).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /withdraw funds/i }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Relocation package").filter({ visible: true }).first(),
  ).toBeVisible();
  if ((page.viewportSize()?.width ?? 1280) < 640) {
    await page
      .getByRole("combobox", { name: /transaction history/i })
      .selectOption("withdrawals");
  } else {
    await page.getByRole("button", { name: /^withdrawals/i }).click();
  }
  await expect(
    page.getByText("WD-1001").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /cancel withdrawal/i }),
  ).toHaveCount(0);

  await page.goto("/dashboard/settings");
  await page.getByRole("button", { name: /payment & billing/i }).click();
  await expect(
    page.getByText(/only the provider owner account can view or change payout/i),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /save payout details/i }),
  ).toHaveCount(0);
});

test("public team join accepts a new staff member with a locked email", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/join/team/validtoken");
  await expect(
    page.getByRole("heading", { level: 1, name: /join the team/i }),
  ).toBeVisible();
  await expect(page.getByText("Pia Provider", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByText("new.staff@example.com", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Team member access", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/we will email you a verification code/i),
  ).toBeVisible();
  await expect(page.locator('input[type="email"]')).toHaveCount(0);
  await page.getByLabel(/^first name$/i).fill("Nora");
  await page.getByLabel(/^last name$/i).fill("Newcomer");
  await page.getByLabel(/^password$/i).fill("Str0ng!Passw0rd");
  await page.getByLabel(/confirm password/i).fill("Str0ng!Passw0rd");
  const registerRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/join/validtoken/register") &&
      request.method() === "POST",
  );
  await page
    .getByRole("button", { name: /create account and join/i })
    .click();
  const request = await registerRequest;
  expect(request.postDataJSON()).toEqual({
    firstName: "Nora",
    lastName: "Newcomer",
    password: "Str0ng!Passw0rd",
  });
  await expect(
    page.getByRole("heading", { level: 1, name: /check your email/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/we sent a verification email to new\.staff@example\.com/i),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /sign in/i })).toHaveAttribute(
    "href",
    /\/signin\?email=new\.staff%40example\.com/,
  );
});

test("public team join restores an inactive member", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/join/team/inactivetoken");
  await expect(
    page.getByRole("heading", { level: 1, name: /join the team/i }),
  ).toBeVisible();
  await expect(
    page.getByText("returning.staff@example.com", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Team member with finance access", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/a team account already exists for this email/i),
  ).toBeVisible();
  await page.getByLabel(/^first name$/i).fill("Rita");
  await page.getByLabel(/^last name$/i).fill("Returning");
  await page.getByLabel(/^password$/i).fill("Str0ng!Passw0rd");
  await page.getByLabel(/confirm password/i).fill("Str0ng!Passw0rd");
  const registerRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/join/inactivetoken/register") &&
      request.method() === "POST",
  );
  await page
    .getByRole("button", { name: /restore access and join/i })
    .click();
  const request = await registerRequest;
  expect(request.postDataJSON()).toEqual({
    firstName: "Rita",
    lastName: "Returning",
    password: "Str0ng!Passw0rd",
  });
  await expect(
    page.getByRole("heading", { level: 1, name: /access restored/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/you are back on pia provider/i),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /sign in/i })).toBeVisible();
});

test("public team join handles unavailable, conflict, member and legacy links", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });

  await page.goto("/join/team/expiredtoken");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /this invitation is not available/i,
    }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toContainText(
    /expired, was revoked or has already been used/i,
  );
  await expect(page.getByRole("link", { name: /^sign in$/i })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /go to germany assist/i }).first(),
  ).toBeVisible();

  await page.goto("/join/team/unknowntoken");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /this invitation is not available/i,
    }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toContainText(
    /invalid or no longer exists/i,
  );

  await page.goto("/join/team/conflicttoken");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /this email cannot be added/i,
    }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toContainText(
    "existing.client@example.com",
  );

  await page.goto("/join/team/membertoken");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /you are already on this team/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(/provider\.rep@example\.com already has access/i),
  ).toBeVisible();

  // The retired client-invite route /join/:code was removed with the
  // affiliate program (ADR 0014 Phase 1 cleanup): legacy links now render
  // the honest not-found page instead of the old "no longer active" page.
  await page.goto("/join/oldcode");
  await expect(
    page.getByRole("heading", { level: 1, name: /page not found/i }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => window.localStorage.getItem("ga_referral_code")),
  ).toBeNull();
});

test("team page stays usable at 320px in dark theme and German locale and Escape closes the invite modal", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/dashboard/team");
  await expect(
    page.getByRole("heading", { level: 1, name: /^team$/i }),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);

  const html = page.locator("html");
  const mobileMenu = page.getByRole("button", { name: /open navigation menu/i });
  const onMobile = await mobileMenu.isVisible().catch(() => false);
  if (onMobile) await mobileMenu.click();
  const themeToggle = page
    .locator('[data-theme-toggle="true"]')
    .filter({ visible: true })
    .first();
  await expect(themeToggle).toBeVisible();
  await themeToggle.click();
  await expect(html).toHaveClass(/dark/);
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expectNoHorizontalScroll(page);
  await themeToggle.click();
  await expect(html).not.toHaveClass(/dark/);
  if (onMobile) {
    await page.keyboard.press("Escape");
    await expect(mobileMenu).toHaveAttribute("aria-expanded", "false");
  }

  const inviteButton = page
    .getByRole("button", { name: /invite team member/i })
    .first();
  await inviteButton.focus();
  await inviteButton.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(inviteButton).toBeFocused();

  await page.evaluate(() => localStorage.setItem("ga_language", "de"));
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: /^team$/i }),
  ).toBeVisible();
  await expect(
    page.getByText("Betriebszugriff", { exact: true }),
  ).toBeVisible();
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toMatch(/\bprovider\.(?:team|finance|nav|common)\./);
  await expectNoHorizontalScroll(page);
});
