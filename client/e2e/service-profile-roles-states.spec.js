import { test, expect } from "@playwright/test";
import {
  clientProfile,
  installApiMocks,
  providerRepProfile,
  serviceDetail,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const serviceHeading = (page) =>
  page.getByRole("heading", { level: 1, name: /relocation package/i });

async function gotoService(page, path = "/service/srv_1") {
  await page.goto(path);
  await expect(serviceHeading(page)).toBeVisible();
}

async function switchLanguage(page, code) {
  const visibleSelect = page.locator('header select[name="language"]:visible');
  if ((await visibleSelect.count()) === 0) {
    await page
      .getByRole("button", { name: /open navigation menu|open menu/i })
      .click();
  }
  await page
    .locator('header select[name="language"]:visible')
    .first()
    .selectOption(code);
}

test.describe("Service profile role-aware viewer", () => {
  test("guest sees buyer CTAs and is sent to sign-in", async ({ page }) => {
    await installApiMocks(page, { role: "guest" });
    await gotoService(page);

    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.getByRole("button", { name: /share this service/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /add to favourites/i })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /ask about this service/i }),
    ).toBeVisible();
    const bookNow = page
      .getByRole("button", { name: /^book now$/i })
      .filter({ visible: true })
      .first();
    await expect(bookNow).toBeVisible();

    await bookNow.click();
    await expect(page).toHaveURL(/\/signin\?next=%2Fservice%2Fsrv_1$/);

    await gotoService(page);
    await page.getByRole("button", { name: /ask about this service/i }).click();
    await expect(page).toHaveURL(/\/signin\?next=%2Fservice%2Fsrv_1$/);

    await gotoService(page);
    await page.getByRole("button", { name: /add to favourites/i }).click();
    await expect(page).toHaveURL(/\/signin\?next=%2Fservice%2Fsrv_1$/);

    await gotoService(page);
    await page.getByRole("button", { name: /premium/i }).first().click();
    await expect(page).toHaveURL(/[?&]option=var_2/);
    await page
      .getByRole("button", { name: /^book now$/i })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(
      /\/signin\?next=%2Fservice%2Fsrv_1%3Foption%3Dvar_2$/,
    );
  });

  test("prospective client can start an enquiry and toggle favourites", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    await page.route("**/api/chat/conversations/service/srv_1", (route) =>
      json(route, { id: "conv_1" }, 201),
    );

    await gotoService(page);

    await expect(
      page.getByRole("button", { name: /ask about this service/i }),
    ).toBeVisible();

    const fav = page.getByRole("button", {
      name: /remove from favourites/i,
    });
    await expect(fav).toHaveAttribute("aria-pressed", "true");
    await fav.click();
    await expect(
      page.getByRole("button", { name: /add to favourites/i }),
    ).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: /add to favourites/i }).click();
    await expect(
      page.getByRole("button", { name: /remove from favourites/i }),
    ).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: /ask about this service/i }).click();
    await expect(page).toHaveURL(
      /\/dashboard\/messages\?conversation=conv_1$/,
    );
  });

  test("prospective client checkout opens the payment dialog", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    let payRequested = false;
    await page.route("**/api/order/pay*", (route) => {
      payRequested = true;
      return json(route, { success: true, message: { success: true } });
    });
    await page.route("**/api/order/client/checkIfBought/srv_1", (route) =>
      json(route, []),
    );
    await page.route("**/api/order/client/owned-service/srv_1", (route) =>
      json(route, { data: [] }),
    );

    await gotoService(page);
    const bookNow = page
      .getByRole("button", { name: /^book now$/i })
      .filter({ visible: true })
      .first();
    await expect(bookNow).toBeVisible();
    await expect(bookNow).toBeEnabled();
    await bookNow.click();

    await expect.poll(() => payRequested).toBe(true);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: /booking confirmed/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Improper Role|Internal server error/i),
    ).toHaveCount(0);
  });

  test("purchased client sees owned state, order link, and order message CTA", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    await page.route("**/api/order/client/checkIfBought/srv_1", (route) =>
      json(route, ["var_1"]),
    );
    await page.route("**/api/order/client/owned-service/srv_1", (route) =>
      json(route, {
        data: [
          {
            id: "ord_9",
            serviceId: "srv_1",
            serviceType: "oneTime",
            optionId: "var_1",
            optionLabel: "Basic",
            status: "pending_acceptance",
            dueAt: null,
            timelineId: null,
            dispute: null,
          },
        ],
      }),
    );

    await gotoService(page);

    await expect(
      page.getByText("You own this option").filter({ visible: true }).first(),
    ).toBeVisible();
    await expect(
      page
        .getByText("Awaiting provider acceptance")
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(
      page
        .getByText("The provider has 3 days to accept or decline.")
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    const orderLink = page
      .locator('a[href="/dashboard/orders/ord_9"]')
      .filter({ visible: true })
      .first();
    await expect(orderLink).toBeVisible();
    await expect(orderLink).toHaveText(/view order/i);
    await expect(
      page.getByRole("button", { name: /message about your order/i }),
    ).toBeVisible();
  });

  test("provider owner sees owner banner, workspace links, and no buyer CTAs", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider" });
    await gotoService(page);

    await expect(
      page.getByText(/you're viewing your public listing/i),
    ).toBeVisible();
    const workspace = page.getByRole("link", { name: /back to workspace/i });
    await expect(workspace).toHaveAttribute("href", "/dashboard/services/srv_1");
    const edit = page.getByRole("link", { name: /edit service/i });
    await expect(edit).toHaveAttribute("href", "/dashboard/services/srv_1/edit");

    await expect(page.getByRole("button", { name: /^book now$/i })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /ask about this service/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /favourite/i }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: /share this service/i })).toBeVisible();
    await expect(
      page.getByText(/Improper Role|Providers cannot start an enquiry/i),
    ).toHaveCount(0);
  });

  test("provider representative without update permission sees no edit link", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider_rep" });
    await page.route("**/api/auth/profile", (route) =>
      json(route, {
        ...providerRepProfile,
        providerAccess: {
          ...providerRepProfile.providerAccess,
          permissions: [],
        },
      }),
    );
    await gotoService(page);

    await expect(
      page.getByRole("link", { name: /back to workspace/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /edit service/i }),
    ).toHaveCount(0);
  });

  test("other provider sees a read-only note and no buyer CTAs", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider" });
    await page.route("**/api/service/srv_1", (route) =>
      json(route, {
        ...serviceDetail,
        serviceProvider: { ...serviceDetail.serviceProvider, id: 999 },
      }),
    );
    await gotoService(page);

    await expect(
      page.getByText(
        /Booking, favourites and enquiries are available with a client account/i,
      ),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^book now$/i })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /ask about this service/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /favourite/i }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: /share this service/i })).toBeVisible();
  });

  test("admin sees an admin preview link and no buyer CTAs", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await gotoService(page);

    await expect(page.getByText("Admin preview")).toBeVisible();
    const adminLink = page.getByRole("link", { name: /open admin view/i });
    await expect(adminLink).toHaveAttribute("href", "/admin/service/srv_1");
    await expect(page.getByRole("button", { name: /^book now$/i })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /ask about this service/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /favourite/i }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: /share this service/i })).toBeVisible();
  });

  test("client action errors are localized and never raw backend text", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    await page.route("**/api/service/client/favorite/srv_1", (route) =>
      json(route, { message: "Improper Role" }, 403),
    );
    await page.route("**/api/chat/conversations/service/srv_1", (route) =>
      json(
        route,
        { message: "Providers cannot start an enquiry about their own service" },
        403,
      ),
    );
    await page.route("**/api/order/pay*", (route) =>
      json(route, { message: "Improper Role" }, 403),
    );

    await gotoService(page);

    const fav = page.getByRole("button", {
      name: /remove from favourites/i,
    });
    await expect(fav).toHaveAttribute("aria-pressed", "true");
    await fav.click();
    await expect(
      page.getByText("This action isn't available for your account."),
    ).toHaveCount(1);

    await page.getByRole("button", { name: /ask about this service/i }).click();
    await expect(
      page.getByText("This action isn't available for your account."),
    ).toHaveCount(2);

    const bookNow = page
      .getByRole("button", { name: /^book now$/i })
      .filter({ visible: true })
      .first();
    await expect(bookNow).toBeEnabled();
    await bookNow.click();
    await expect(
      page.getByText("This action isn't available for your account."),
    ).toHaveCount(3);
    await expect(
      page.getByText(
        /Improper Role|Providers cannot start an enquiry about their own service/i,
      ),
    ).toHaveCount(0);
  });

  test("hydrating client profile does not flash guest buyer CTAs", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client", authenticated: false });
    let releaseProfile;
    const profileGate = new Promise((resolve) => {
      releaseProfile = resolve;
    });
    await page.route("**/api/auth/profile", async (route) => {
      await profileGate;
      return json(route, clientProfile);
    });

    await page.goto("/signin?next=%2Fservice%2Fsrv_1");
    await page.getByLabel(/email address/i).fill("client@example.com");
    await page.getByLabel(/^password$/i).fill("Client@2026");

    try {
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await expect(serviceHeading(page)).toBeVisible();
      await expect(page.getByRole("button", { name: /^book now$/i })).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: /add to favourites/i }),
      ).toHaveCount(0);
    } finally {
      releaseProfile();
    }

    const bookNow = page
      .getByRole("button", { name: /^book now$/i })
      .filter({ visible: true })
      .first();
    await expect(bookNow).toBeVisible();
    await expect(bookNow).toBeEnabled();
    await expect(
      page.getByRole("button", { name: /remove from favourites/i }),
    ).toBeVisible();
  });
});

test.describe("Service profile loading, error, and 404 states", () => {
  test("delayed service load shows header and layout-matched skeleton", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await page.route("**/api/service/srv_1", async (route) => {
      await gate;
      return json(route, serviceDetail);
    });

    await page.goto("/service/srv_1", { waitUntil: "domcontentloaded" });
    try {
      await expect(page.locator("header").first()).toBeVisible();
      const status = page.getByRole("status");
      await expect(status).toBeVisible();
      await expect(page.getByText("Loading service…")).toBeAttached();
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
      await expect(page.locator(".animate-spin")).toHaveCount(0);
    } finally {
      release();
    }

    await expect(serviceHeading(page)).toBeVisible();
    await expect(page.getByText("Loading service…")).toHaveCount(0);
  });

  test("500 error renders in-page alert with retry that recovers", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    let attempts = 0;
    await page.route("**/api/service/srv_1", (route) => {
      attempts += 1;
      if (attempts === 1) {
        return json(route, { message: "Internal server error" }, 500);
      }
      return json(route, serviceDetail);
    });

    await page.goto("/service/srv_1");

    await expect(page.locator("header").first()).toBeVisible();
    const alert = page.getByRole("alert");
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(/service unavailable/i);
    await expect(alert).toContainText(
      /we couldn't load this service right now/i,
    );
    await expect(page.getByText("Internal server error")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /browse services/i }),
    ).toHaveAttribute("href", "/services");

    await page.getByRole("button", { name: /try again/i }).click();
    await expect(serviceHeading(page)).toBeVisible();
    expect(attempts).toBe(2);
  });

  test("404 renders localized not-found shell without raw backend message", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    await page.route("**/api/service/srv_1", (route) =>
      json(route, { message: "Backend raw secret" }, 404),
    );

    await page.goto("/service/srv_1");

    await expect(page.locator("header").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: /service not found/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/this service is no longer available/i),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /browse services/i }),
    ).toHaveAttribute("href", "/services");
    await expect(page.getByText("Backend raw secret")).toHaveCount(0);
  });
});

test.describe("Service profile details, footer, title, and locale switching", () => {
  test("renders facts, requirements, provider profile link, and footer", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    let fixture = {
      ...serviceDetail,
      deliveryMode: "hybrid",
      subCategory: {
        title: "job-search-strategy-germany",
        label: "Job Search Strategy (Germany)",
      },
      requirements: ["Passport", "Anmeldung form"],
      category: { title: "relocation-services", label: "Relocation Services" },
    };
    await page.route("**/api/service/srv_1", (route) => json(route, fixture));

    await gotoService(page);

    await expect(page.getByText("Format", { exact: true })).toBeVisible();
    await expect(page.getByText("Hybrid", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Specialisation", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Job Search Strategy (Germany)", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What you need to prepare" }),
    ).toBeVisible();
    await expect(page.getByText("Passport", { exact: true })).toBeVisible();
    await expect(page.getByText("Anmeldung form", { exact: true })).toBeVisible();

    const providerLink = page.getByRole("link", {
      name: /^view provider profile$/i,
    });
    await expect(providerLink).toBeVisible();
    await expect(providerLink).toHaveAttribute("href", "/service-provider/7");

    const footer = page.locator("footer");
    await expect(footer).toBeVisible();
    await expect(
      footer.locator('a[href="/legal/terms"]'),
    ).toBeVisible();
    await expect(
      footer.locator('a[href="/legal/privacy"]'),
    ).toBeVisible();
    await expect(
      footer.locator('a[href="/legal/imprint"]'),
    ).toBeVisible();

    fixture = { ...serviceDetail, requirements: [] };
    await page.reload();
    await expect(serviceHeading(page)).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What you need to prepare" }),
    ).toHaveCount(0);
  });

  test("sets a localized service-specific document title on load", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    await gotoService(page);

    await expect(page).toHaveTitle(
      "Relocation package · Relocation · Germany Assist",
    );
  });

  test("language switch does not refetch and preserves scroll and selection", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    let serviceGets = 0;
    page.on("request", (request) => {
      if (request.method() !== "GET") return;
      const url = new URL(request.url());
      if (url.pathname === "/api/service/srv_1") serviceGets += 1;
    });

    await gotoService(page);
    expect(serviceGets).toBe(1);

    const premium = page.getByRole("button", { name: /premium/i }).first();
    await expect(premium).toBeVisible();
    await premium.click();
    await expect(page).toHaveURL(/[?&]option=var_2/);
    await expect(premium).toHaveAttribute("aria-pressed", "true");

    await page.evaluate(() => window.scrollTo(0, 450));
    const scrollBefore = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(300);

    await switchLanguage(page, "de");
    await expect(page).toHaveTitle(
      "Relocation package · Umzug · Germany Assist",
    );
    await expect(serviceHeading(page)).toBeVisible();
    await expect(page.getByText("Loading service…")).toHaveCount(0);
    await expect(page.getByText("Leistung wird geladen…")).toHaveCount(0);
    expect(serviceGets).toBe(1);
    await expect(page).toHaveURL(/[?&]option=var_2/);
    await expect(
      page.getByRole("button", { name: /premium/i }).first(),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/129,00\s*€/).first()).toBeVisible();
    const scrollAfterDe = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(0);
    expect(scrollAfterDe).toBeGreaterThan(300);

    await switchLanguage(page, "ar");
    await expect(page).toHaveTitle(
      "Relocation package · الانتقال · Germany Assist",
    );
    await expect(serviceHeading(page)).toBeVisible();
    expect(serviceGets).toBe(1);
    await expect(page).toHaveURL(/[?&]option=var_2/);
    await expect(
      page.getByRole("button", { name: /premium/i }).first(),
    ).toHaveAttribute("aria-pressed", "true");
    const scrollAfterAr = await page.evaluate(() => window.scrollY);
    expect(scrollAfterAr).toBeGreaterThan(300);
  });
});

test.describe("Service profile edge-case roles and profile hydration", () => {
  test("restricted authenticated roles see no buyer actions", async ({ page }) => {
    await installApiMocks(page, { role: "client" });
    await page.route("**/api/auth/profile", (route) =>
      json(route, {
        ...clientProfile,
        id: 21,
        firstName: "Eva",
        lastName: "Employer",
        email: "employer@example.com",
        role: "employer_root",
        relatedType: "Employer",
        relatedId: 3,
      }),
    );
    await gotoService(page);
    await expect(
      page.getByText(/this action isn't available for your account/i),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^book now$/i })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /ask about this service/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /add to favourites/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /share this service/i }).first(),
    ).toBeVisible();
  });

  test("profile load failure shows a retryable account error instead of endless checking", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    let profileCalls = 0;
    await page.route("**/api/auth/profile", (route) => {
      profileCalls += 1;
      // AuthContext hydrates the user once and ProfileProvider fetches the
      // profile; fail both initial calls, then allow the retry to recover.
      if (profileCalls <= 2) {
        return json(route, { message: "Internal profile failure" }, 500);
      }
      return json(route, clientProfile);
    });
    await gotoService(page);
    await expect(
      page.getByRole("alert").filter({
        hasText: /couldn't load your account details/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(/checking your access/i),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^book now$/i }),
    ).toHaveCount(0);
    await expect(page.getByText(/internal profile failure/i)).toHaveCount(0);
    await page
      .getByRole("alert")
      .filter({ hasText: /couldn't load your account details/i })
      .getByRole("button", { name: /try again/i })
      .click();
    await expect(
      page
        .getByRole("button", { name: /^book now$/i })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
  });

  test("toggling a favourite does not re-run the purchased-state check", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    let ownedCalls = 0;
    await page.route("**/api/order/client/owned-service/srv_1", (route) => {
      ownedCalls += 1;
      return json(route, { data: [] });
    });
    await page.route("**/api/service/client/favorite/srv_1", (route) =>
      json(
        route,
        { success: true },
        route.request().method() === "PUT" ? 201 : 200,
      ),
    );
    await gotoService(page);
    await expect(
      page
        .getByRole("button", { name: /^book now$/i })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    expect(ownedCalls).toBe(1);
    const removeFavorite = page
      .getByRole("button", { name: /remove from favourites/i })
      .first();
    await expect(removeFavorite).toHaveAttribute("aria-pressed", "true");
    await removeFavorite.click();
    await expect(
      page.getByRole("button", { name: /add to favourites/i }).first(),
    ).toHaveAttribute("aria-pressed", "false");
    expect(ownedCalls).toBe(1);
  });
});
