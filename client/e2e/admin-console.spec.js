import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

const description =
  "A complete walkthrough of the visa process, the required documents and the most common questions from newcomers, with time for live questions at the end of the session.";

test.describe("admin overview and users", () => {
  test("admin overview reads live totals and pending queues", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard");

    await expect(
      page.getByRole("heading", { name: /admin overview/i }),
    ).toBeVisible();
    await expect(page.getByText(/1 live · 1 pending/i)).toBeVisible();
    await expect(page.getByText(/waiting/i).first()).toBeVisible();
    await expect(page.getByText(/pending verification request/i)).toBeVisible();
    await expect(page.getByText(/gross revenue/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /manage users/i })).toBeVisible();

    await page.getByRole("link", { name: /manage users/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/users$/);
    await expect(
      page.getByRole("heading", { name: /user registry/i }),
    ).toBeVisible();
  });

  test("admin searches, filters and verifies users, and opens details", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/users");

    await expect(page.getByText("Carla Client")).toBeVisible();
    await expect(page.getByText("Pia Provider")).toBeVisible();

    const search = page.getByPlaceholder(/search users/i);
    await search.fill("carla");
    await expect(page.getByText("Carla Client")).toBeVisible();
    await expect(page.getByText("Pia Provider")).toHaveCount(0);

    await search.fill("");
    await page.getByRole("button", { name: /^unverified$/i }).click();
    await expect(page.getByText("Pia Provider")).toBeVisible();
    await expect(page.getByText("Carla Client")).toHaveCount(0);

    await page.getByRole("button", { name: /^verify$/i }).first().click();
    await expect(page.getByText(/is now verified/i).first()).toBeVisible();
    await page.getByRole("button", { name: /^all users$/i }).click();
    await search.fill("carla");

    await page.getByRole("button", { name: /^view$/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Carla Client")).toBeVisible();
    await expect(dialog.getByText("+49 151 11111111")).toBeVisible();
    await expect(dialog.getByText(/identity verified/i)).toBeVisible();
    await expect(dialog.getByText(/client@example\.com/i).first()).toBeVisible();
    await dialog.getByRole("button", { name: /^close$/i }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("admin user registry shows provider types in the list and details", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/users");

    await expect(
      page.getByRole("columnheader", { name: /provider type/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/^company provider$/i).first(),
    ).toBeVisible();
    await expect(
      page.getByText(/^freelancer provider$/i).first(),
    ).toBeVisible();

    const providerRow = page
      .getByRole("row")
      .filter({ hasText: "Pia Provider" });
    await providerRow.getByRole("button", { name: /^view$/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText(/provider type/i)).toBeVisible();
    await expect(
      dialog.getByText(/^company provider$/i),
    ).toBeVisible();
    await dialog.getByRole("button", { name: /^close$/i }).click();
  });

  test("only super admin can create an admin account", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/users");

    await expect(
      page.getByRole("link", { name: /create new admin/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /^notifications$/i }).first(),
    ).toBeVisible();

    await page.goto("/dashboard/users/create");
    await expect(
      page.getByRole("heading", { name: /create a new admin/i }),
    ).toHaveCount(0);
  });

  test("super admin creates a new admin with validation", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.goto("/dashboard/users");
    await page
      .getByRole("main")
      .getByRole("link", { name: /create new admin/i })
      .first()
      .click();

    await expect(
      page.getByRole("heading", { name: /create a new admin/i }),
    ).toBeVisible();
    await page.getByLabel(/^first name/i).fill("Nora");
    await page.getByLabel(/^last name/i).fill("Newman");
    await page.getByLabel(/email address/i).fill("new.admin@example.com");
    await page.getByLabel(/phone number/i).fill("+49 151 33333333");
    await page.getByLabel(/^password/i).fill("short");
    await page.getByRole("button", { name: /create admin/i }).click();
    await expect(page.getByRole("alert")).toContainText(
      /at least 8 characters/i,
    );

    await page.getByLabel(/^password/i).fill("Strong#2026");
    await page.getByRole("button", { name: /create admin/i }).click();
    await expect(page.getByText(/admin account created for new\.admin@example\.com/i)).toBeVisible();

    await page.getByRole("link", { name: /back to users/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/users$/);
    await page.getByPlaceholder(/search users/i).fill("new.admin");
    await expect(page.getByText("Nora Newman")).toBeVisible();
    await expect(page.getByText("new.admin@example.com")).toBeVisible();
  });
});

test.describe("service provider registry", () => {
  test("admin sees provider contact details on the provider profile", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/service-provider/7");

    await expect(
      page.getByRole("heading", { level: 1, name: /pia provider/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /provider contact details/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "provider@example.com" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "+49 30 1234567" }),
    ).toBeVisible();
    await expect(
      page.getByText(/visible only to admins and super admins/i),
    ).toBeVisible();
  });

  test("super admin sees provider contact details at 320px", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto("/service-provider/7");

    await expect(
      page.getByRole("heading", { name: /provider contact details/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "provider@example.com" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "+49 30 1234567" }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("client does not see private provider contact details", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "client" });
    await page.goto("/service-provider/7");

    await expect(
      page.getByRole("heading", { level: 1, name: /pia provider/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /provider contact details/i }),
    ).toHaveCount(0);
    await expect(page.getByText("provider@example.com")).toHaveCount(0);
    await expect(page.getByText("+49 30 1234567")).toHaveCount(0);
  });

  test("admin filters, views and deletes providers", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/service-providers");

    await expect(
      page.getByRole("heading", { name: /service providers/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Pia Provider")).toBeVisible();
    await expect(page.getByText("New Ecole")).toBeVisible();

    await page.getByRole("button", { name: /^unverified$/i }).click();
    await expect(page.getByText("New Ecole")).toBeVisible();
    await expect(page.getByText("Pia Provider")).toHaveCount(0);

    await page.getByRole("button", { name: /all providers/i }).click();
    await page.getByPlaceholder(/search providers/i).fill("berlin");
    await expect(page.getByText("Pia Provider")).toBeVisible();
    await expect(page.getByText("New Ecole")).toHaveCount(0);

    await expect(
      page.getByRole("link", { name: /^view$/i }).first(),
    ).toHaveAttribute("href", "/service-provider/7");

    await page.getByPlaceholder(/search providers/i).fill("New Ecole");
    await page.getByRole("button", { name: /^delete$/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText(/delete new ecole/i)).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "New Ecole" })).toHaveCount(1);
    await dialog.getByRole("button", { name: /cancel/i }).click();
    await expect(page.getByText("New Ecole")).toBeVisible();

    await page.getByRole("button", { name: /^delete$/i }).first().click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /delete provider/i })
      .click();
    await expect(page.getByText(/was deleted/i).first()).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "New Ecole" })).toHaveCount(0);
  });

  test("admin creates a provider from the empty form", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/service-providers/new");

    await expect(
      page.getByRole("heading", { name: /company profile/i }),
    ).toBeVisible();
    await expect(page.getByPlaceholder(/enter name/i)).toHaveValue("");

    await page.getByLabel(/organization name/i).fill("Harbor Academy");
    await page.getByLabel(/short tagline/i).fill("Practical German courses");
    await page.getByLabel(/full description/i).fill("A detailed provider profile.");
    await page.getByLabel(/email address/i).fill("hello@harbor.test");
    await page.getByLabel(/phone number/i).fill("+49 151 44444444");
    await page.locator("#provider-password").fill("Provider#2026");
    await page.getByRole("button", { name: /save profile/i }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/service provider created/i);
    await dialog.getByRole("button", { name: /^close$/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/service-providers$/);
    await expect(page.getByText("Harbor Academy")).toBeVisible();
  });
});

test.describe("admin services console", () => {
  test("approves, pauses, resumes, rejects and restores services", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/services");

    await expect(
      page.getByRole("heading", { name: /admin services console/i }),
    ).toBeVisible();
    await expect(page.getByText("Pending Visa Sprint")).toBeVisible();

    const pendingRow = page
      .getByRole("row")
      .filter({ hasText: "Pending Visa Sprint" });
    await pendingRow.getByRole("button", { name: /^approve$/i }).click();
    const approveDialog = page.getByRole("dialog");
    await approveDialog
      .getByRole("button", { name: /confirm approval/i })
      .click();
    await expect(
      page.getByRole("dialog").filter({ hasText: /approved/i }),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(
      pendingRow.getByText(/^approved$/i).first(),
    ).toBeVisible();

    await pendingRow.getByRole("button", { name: /^pause$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /confirm pause/i })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(pendingRow.getByText(/^paused$/i).first()).toBeVisible();

    await pendingRow.getByRole("button", { name: /^resume$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /confirm resume/i })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(pendingRow.getByText(/^approved$/i).first()).toBeVisible();

    await pendingRow.getByRole("button", { name: /^reject$/i }).click();
    const rejectDialog = page.getByRole("dialog");
    const confirmReject = rejectDialog.getByRole("button", {
      name: /reject service/i,
    });
    await expect(confirmReject).toBeDisabled();
    await rejectDialog.locator("textarea").fill("Photos are missing");
    await confirmReject.click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(pendingRow.getByText(/^rejected$/i).first()).toBeVisible();
    await expect(
      pendingRow.getByText(/reason: photos are missing/i),
    ).toBeVisible();

    await pendingRow.getByRole("button", { name: /^history$/i }).click();
    await expect(
      page.getByRole("dialog").getByText(/photos are missing/i),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();

    const archivedRow = page
      .getByRole("row")
      .filter({ hasText: "Archived Career Clinic" });
    await archivedRow.getByRole("button", { name: /^restore$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^restore$/i })
      .click();
    await expect(page.getByText(/service restored/i)).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(archivedRow.getByText(/^approved$/i).first()).toBeVisible();
  });

  test("admin service preview shows provider contact and pricing", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/admin/service/srv_admin_pending");

    await expect(
      page.getByRole("heading", { name: /pending visa sprint/i }),
    ).toBeVisible();
    await expect(page.getByText(/pia provider/i).first()).toBeVisible();
    await expect(page.getByText(/provider@example\.com/i)).toBeVisible();
    await expect(page.getByText(/basic/i)).toBeVisible();
    await expect(page.getByText(/79,00/)).toBeVisible();
    await expect(page.getByText(/pending review/i).first()).toBeVisible();
  });

  test("admin service profile links provider and shows review insights and disputes", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/admin/service/srv_admin_pending");

    await expect(page.locator("h1")).toHaveCount(1);
    const providerLink = page
      .getByRole("link", { name: /pia provider/i })
      .first();
    await expect(providerLink).toHaveAttribute("href", "/service-provider/7");
    await expect(providerLink).toHaveAttribute("target", "_blank");
    await expect(providerLink).toHaveAttribute(
      "rel",
      /noopener noreferrer/i,
    );

    await expect(page.getByText(/service metrics/i)).toBeVisible();
    await expect(page.getByText(/^Total Reviews$/i)).toHaveCount(0);

    const insights = page.getByRole("region", {
      name: /review metrics & dispute history/i,
    });
    await expect(insights).toBeVisible();
    await expect(
      insights.getByRole("heading", { name: /cumulative reviews over time/i }),
    ).toBeVisible();
    await expect(insights.getByText("Service reviews")).toBeVisible();
    await expect(insights.getByText(/includes 1 earlier review/i)).toBeVisible();
    await expect(insights.getByText(/2 in 30 days/i)).toBeVisible();
    await expect(
      insights.getByRole("img", {
        name: /cumulative review count for pending visa sprint/i,
      }),
    ).toBeVisible();
    await expect(insights.locator("canvas").first()).toBeVisible();

    const allTime = insights.getByRole("button", { name: /^all time$/i });
    await allTime.click();
    await expect(allTime).toHaveAttribute("aria-pressed", "true");
    await expect(insights.getByText(/3 in all time/i)).toBeVisible();

    await expect(
      insights.getByText(/reviews across all categories/i),
    ).toBeVisible();
    await expect(
      insights.getByText(/reviews across all categories/i).locator(".."),
    ).toContainText("18");
    await expect(insights.getByText("Approved services")).toBeVisible();
    await expect(
      insights.getByText("Approved services").locator(".."),
    ).toContainText("4");
    await expect(insights.getByText("Disputes", { exact: true })).toBeVisible();
    await expect(
      insights.getByText("Disputes", { exact: true }).locator(".."),
    ).toContainText("2");

    await expect(insights.getByText("Reviews by category")).toBeVisible();
    await expect(insights.getByText("Visa", { exact: true })).toBeVisible();
    await expect(insights.getByText("Current", { exact: true })).toBeVisible();
    await expect(insights.getByText(/8 review\(s\)/i)).toBeVisible();
    await expect(insights.getByText(/4 review\(s\)/i)).toHaveCount(0);

    await expect(
      insights.getByRole("heading", { name: /^dispute history$/i }),
    ).toBeVisible();
    await expect(insights.getByText(/2 dispute\(s\)/i)).toBeVisible();
    await expect(
      insights.getByText(/the session did not match the description/i),
    ).toBeVisible();
    await expect(
      insights.getByText("Buyer won", { exact: true }),
    ).toBeVisible();
    await expect(insights.getByText("Open", { exact: true })).toBeVisible();
    await expect(
      insights.getByText(/order #ord_admin_dispute_1/i),
    ).toBeVisible();
    await expect(insights.getByText(/carla client/i).first()).toBeVisible();
    await expect(
      insights.getByText(/resolution note: refund issued after review/i),
    ).toBeVisible();
  });

  test("pending service without reviews shows honest empty states", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/admin/service/srv_admin_pending_empty");

    await expect(
      page.getByRole("heading", { name: /pending visa sprint/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /pia provider/i }).first(),
    ).toHaveAttribute("href", "/service-provider/7");
    await expect(page.getByText(/^Total Reviews$/i)).toHaveCount(0);

    const insights = page.getByRole("region", {
      name: /review metrics & dispute history/i,
    });
    await expect(
      insights.getByRole("heading", { name: /no reviews while in review/i }),
    ).toBeVisible();
    await expect(
      insights.getByText(/clients cannot book or review it yet/i),
    ).toBeVisible();
    await expect(insights.getByText("Service reviews")).toHaveCount(0);
    await expect(
      insights.getByRole("heading", { name: /no disputes recorded/i }),
    ).toBeVisible();
    await expect(insights.getByText("Approved services")).toBeVisible();
    await expect(
      insights.getByText("Approved services").locator(".."),
    ).toContainText("4");
  });

  test("approved service keeps the Service Metrics review count", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/admin/service/srv_admin_approved");

    await expect(
      page.getByRole("heading", { name: /approved relocation package/i }),
    ).toBeVisible();
    await expect(page.getByText(/^Total Reviews$/i)).toBeVisible();
  });

  test("admin service review insights fit 320px", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto("/admin/service/srv_admin_pending");
    await page.waitForLoadState("networkidle");
    await expect(
      page.getByRole("heading", { name: /review metrics & dispute history/i }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("admin reviews a service from its profile page", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/admin/service/srv_admin_pending");

    await expect(page.getByText(/pending review/i).first()).toBeVisible();

    await page.getByRole("button", { name: /^approve$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /confirm approval/i })
      .click();
    await expect(
      page.getByRole("dialog").filter({ hasText: /approved/i }),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(page.getByText(/^approved$/i).first()).toBeVisible();

    await page.getByRole("button", { name: /^pause$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /confirm pause/i })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(page.getByText(/^paused$/i).first()).toBeVisible();

    await page.getByRole("button", { name: /^resume$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /confirm resume/i })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(page.getByText(/^approved$/i).first()).toBeVisible();

    await page.getByRole("button", { name: /^reject$/i }).click();
    const rejectDialog = page.getByRole("dialog");
    const confirmReject = rejectDialog.getByRole("button", {
      name: /reject service/i,
    });
    await expect(confirmReject).toBeDisabled();
    await rejectDialog.locator("textarea").fill("Photos are missing");
    await confirmReject.click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(page.getByText(/^rejected$/i).first()).toBeVisible();
    await expect(page.getByText(/reason: photos are missing/i)).toBeVisible();

    await page.getByRole("button", { name: /^history$/i }).click();
    await expect(
      page.getByRole("dialog").getByText(/photos are missing/i),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();

    await page.goto("/admin/service/srv_admin_archived");
    await expect(page.getByText(/^archived$/i).first()).toBeVisible();
    await page.getByRole("button", { name: /^restore$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^restore$/i })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await expect(page.getByText(/^approved$/i).first()).toBeVisible();
  });
});

test.describe("admin orders and finance", () => {
  test("orders filter bar syncs with the URL and shows provider context", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/orders");

    await expect(
      page.getByRole("heading", { name: /^orders$/i }).first(),
    ).toBeVisible();
    await expect(
      page.getByText("Scholarship Application Sprint").filter({ visible: true }),
    ).toBeVisible();

    const table = page.getByRole("table");
    await expect(table).toBeVisible();
    await expect(
      page.getByRole("region", { name: /orders table/i }),
    ).toBeVisible();
    await expect(table.locator('th[scope="col"]')).toHaveCount(7);

    const providerLink = table
      .getByRole("link", { name: /pia provider/i })
      .first();
    await expect(providerLink).toHaveAttribute("href", "/service-provider/prov_1");
    await expect(providerLink).toHaveAttribute("target", "_blank");
    await expect(
      table.getByText(/verified provider/i).first(),
    ).toBeVisible();

    const disputedRow = page
      .getByRole("row")
      .filter({ hasText: "Visa consultation" });
    await expect(
      disputedRow.getByRole("link", { name: "#ord_disputed_admin" }),
    ).toBeVisible();
    await expect(disputedRow.getByText(/^open$/i)).toBeVisible();

    await page.getByLabel("Status").selectOption("completed");
    await expect(page).toHaveURL(/status=completed/);
    await expect(
      page.getByRole("row").filter({ hasText: "Scholarship Application Sprint" }),
    ).toBeVisible();
    await expect(
      page.getByRole("row").filter({ hasText: "Relocation package" }),
    ).toHaveCount(0);

    await page.getByLabel("Order type").selectOption("timeline");
    await expect(page).toHaveURL(/type=timeline/);
    await expect(
      page.getByRole("row").filter({ hasText: "Scholarship Application Sprint" }),
    ).toBeVisible();

    await page.getByRole("button", { name: /^clear filters$/i }).click();
    await expect(page).not.toHaveURL(/type=timeline/);
    await expect(page).not.toHaveURL(/status=completed/);

    await page.getByLabel(/search orders/i).fill("Visa");
    await expect(page).toHaveURL(/q=Visa/);
    await expect(
      page.getByRole("row").filter({ hasText: "Visa consultation" }),
    ).toBeVisible();
    await expect(
      page.getByRole("row").filter({ hasText: "Relocation package" }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: /^clear filters$/i }).click();
    await expect(page).not.toHaveURL(/q=Visa/);

    await page.getByLabel(/disputes/i).selectOption("active");
    await expect(page).toHaveURL(/dispute=active/);
    await expect(
      page.getByRole("row").filter({ hasText: "Visa consultation" }),
    ).toBeVisible();
    await expect(
      page.getByRole("row").filter({ hasText: "Relocation package" }),
    ).toHaveCount(0);

    await page.goto("/dashboard/orders?order=ord_disputed_admin");
    await expect(
      page.getByText(/showing order ord_disputed_admin/i),
    ).toBeVisible();
    await expect(
      page.getByRole("row").filter({ hasText: "Visa consultation" }),
    ).toBeVisible();
    await expect(
      page.getByRole("row").filter({ hasText: "Relocation package" }),
    ).toHaveCount(0);

    const orderChip = page
      .getByText(/showing order ord_disputed_admin/i)
      .locator("..");
    await orderChip.getByRole("button", { name: /clear filters/i }).click();
    await expect(page).not.toHaveURL(/order=ord_disputed_admin/);

    await page.goto("/dashboard/orders?page=99");
    await expect(page).not.toHaveURL(/page=99/);
    await expect(
      page.getByText("Scholarship Application Sprint").filter({ visible: true }),
    ).toBeVisible();
  });

  test("admin order drawer is read-only, keyboard closable and links to context", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/orders");

    const trigger = page.getByRole("link", { name: "#ord_disputed_admin" });
    await trigger.click();

    const dialog = page.getByRole("dialog", {
      name: /order ord_disputed_admin/i,
    });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Visa consultation")).toBeVisible();
    await expect(dialog.getByText(/awaiting confirmation/i)).toBeVisible();
    await expect(dialog.getByText("Carla Client")).toBeVisible();
    await expect(dialog.getByText("client@example.com")).toBeVisible();
    await expect(dialog.getByText(/89,00/)).toBeVisible();

    const providerLink = dialog.getByRole("link", { name: /pia provider/i });
    await expect(providerLink).toHaveAttribute(
      "href",
      "/service-provider/prov_1",
    );
    await expect(providerLink).toHaveAttribute("target", "_blank");

    const serviceLink = dialog.getByRole("link", { name: /view service/i });
    await expect(serviceLink).toHaveAttribute("href", "/admin/service/srv_2");
    await expect(serviceLink).toHaveAttribute("target", "_blank");
    await expect(
      dialog.getByRole("link", { name: /view timeline/i }),
    ).toHaveCount(0);

    await expect(dialog.getByText(/^open$/i)).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /open disputes/i }),
    ).toHaveAttribute("href", "/dashboard/disputes");
    await expect(
      dialog.getByRole("button", { name: /refund|resolve|edit|delete/i }),
    ).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await page.getByRole("link", { name: "#ord_timeline_admin" }).click();
    const timelineDialog = page.getByRole("dialog", {
      name: /order ord_timeline_admin/i,
    });
    await expect(timelineDialog).toBeVisible();
    await expect(timelineDialog.getByText("Scholarship Application Sprint")).toBeVisible();
    await expect(timelineDialog.getByText("Payment & payout")).toBeVisible();
    await expect(timelineDialog.getByText("Payout status")).toBeVisible();
    await expect(timelineDialog.getByText(/pending/i).first()).toBeVisible();
    await expect(timelineDialog.getByText(/119,20/)).toBeVisible();
    await expect(
      timelineDialog.getByRole("link", { name: /view timeline/i }),
    ).toHaveAttribute("href", "/timeline/tl_1");
    await expect(
      timelineDialog.getByRole("link", { name: /view timeline/i }),
    ).toHaveAttribute("target", "_blank");
    await timelineDialog.getByRole("button", { name: /^close$/i }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("admin orders render complete cards on mobile with 44px targets", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/orders");

    await expect(page.locator("table")).toBeHidden();
    const cards = page.getByRole("main").locator("article");
    await expect(cards).toHaveCount(3);
    await expect(cards.first()).toBeVisible();

    const disputedCard = cards.filter({ hasText: "Visa consultation" });
    await expect(disputedCard.getByText("Carla Client")).toBeVisible();
    await expect(disputedCard.getByText("Pia Provider")).toBeVisible();
    await expect(disputedCard.getByText(/awaiting confirmation/i)).toBeVisible();
    await expect(disputedCard.getByText(/^open$/i)).toBeVisible();
    await expect(disputedCard.getByText(/89,00/)).toBeVisible();
    await expect(
      disputedCard.getByRole("link", { name: /pia provider/i }),
    ).toHaveAttribute("href", "/service-provider/prov_1");

    const viewButtons = page.getByRole("button", { name: /^view order$/i });
    await expect(viewButtons).toHaveCount(3);
    const buttonBox = await viewButtons.first().boundingBox();
    expect(buttonBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    const orderLinkBox = await page
      .getByRole("link", { name: "#ord_disputed_admin" })
      .boundingBox();
    expect(orderLinkBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    await expectNoHorizontalScroll(page);
  });

  test("admin orders show an error with retry instead of an empty state", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await installApiMocks(page, { role: "admin" });
    let fail = true;
    await page.route(
      (url) => url.pathname === "/api/order/admin",
      async (route) => {
        if (fail) {
          await route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ message: "Orders service unavailable" }),
          });
          return;
        }
        await route.fallback();
      },
    );

    await page.goto("/dashboard/orders");
    const alert = page.getByRole("alert");
    await expect(alert).toContainText("Orders service unavailable");
    await expect(page.getByText("No orders match this view")).toHaveCount(0);

    fail = false;
    await alert.getByRole("button", { name: /try again/i }).click();
    await expect(
      page.getByRole("row").filter({ hasText: "Scholarship Application Sprint" }),
    ).toBeVisible();
    await expect(page.getByText("No orders match this view")).toHaveCount(0);
  });

  test("finance metrics and ledger filters work", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/finance");

    await expect(
      page.getByRole("heading", { name: /^finance$/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("1,200")).toBeVisible();
    await expect(page.getByText("340")).toBeVisible();

    await page.getByLabel("Status").selectOption("completed");
    await expect(page.getByRole("row").filter({ hasText: "ord_timeline_admin" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "ord_1" })).toHaveCount(0);

    await page.getByLabel("Status").selectOption("");
    await page.getByLabel("Order type").selectOption("timeline");
    await expect(page.getByRole("row").filter({ hasText: "ord_timeline_admin" })).toBeVisible();
    await page.getByLabel("Order type").selectOption("oneTime");
    await page.getByRole("button", { name: /only disputed/i }).click();
    await expect(page.getByRole("row").filter({ hasText: "ord_disputed_admin" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "ord_timeline_admin" })).toHaveCount(0);
  });

  test("withdrawal lifecycle approve, mark paid and reject", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/withdrawals");

    await expect(page.getByText("WD-TEST1234")).toBeVisible();
    await page.getByRole("button", { name: /^approve$/i }).first().click();
    const approveDialog = page.getByRole("dialog");
    await approveDialog.locator("textarea").fill("Approved by finance");
    await approveDialog.getByRole("button", { name: /^approve$/i }).click();
    await expect(page.getByText(/withdrawal approved/i).first()).toBeVisible();

    await expect(page.getByText("WD-TEST1234")).toBeVisible();
    await page.getByRole("button", { name: /mark paid/i }).first().click();
    const payDialog = page.getByRole("dialog");
    await payDialog.getByLabel(/stripe test payout reference/i).fill("po_test_999");
    await payDialog.locator("textarea").fill("Paid manually");
    await payDialog.getByRole("button", { name: /mark paid/i }).click();
    await expect(
      page.getByText(/withdrawal marked as paid/i).first(),
    ).toBeVisible();
    await expect(page.getByText("po_test_999")).toBeVisible();
    await expect(
      page.getByRole("row").filter({ hasText: "WD-TEST1234" }).getByText(/^paid$/i),
    ).toBeVisible();
  });

  test("rejected withdrawal can be found in failed filter", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/withdrawals");

    await page.getByRole("button", { name: /^reject$/i }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.locator("textarea").fill("IBAN mismatch");
    await dialog.getByRole("button", { name: /^reject$/i }).click();
    await expect(page.getByText(/withdrawal rejected/i).first()).toBeVisible();
    await page.getByRole("button", { name: /^failed$/i }).click();
    await expect(page.getByText("WD-TEST1234")).toBeVisible();
    await page.getByRole("button", { name: /^requested$/i }).click();
    await expect(page.getByText(/no withdrawals in this view/i)).toBeVisible();
  });

  test("dispute can be marked in review and resolved with a refund", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/disputes");

    await expect(
      page.getByRole("heading", { name: /^disputes$/i }).first(),
    ).toBeVisible();
    await page.getByRole("button", { name: /mark in review/i }).click();
    await expect(page.getByText(/dispute marked as in review/i)).toBeVisible();
    await expect(page.getByText(/^in review$/i).first()).toBeVisible();

    await page.getByRole("button", { name: /^resolve$/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel(/resolution/i)).toHaveValue("buyer_won");
    await dialog.locator("textarea").fill("Refund issued after review");
    await dialog.getByRole("button", { name: /confirm resolution/i }).click();
    await expect(page.getByText(/refund re_test_123 created/i)).toBeVisible();
    await expect(page.getByText(/^resolved$/i).first()).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^resolve$/i }),
    ).toHaveCount(0);
  });
});

test.describe("verification centre complete workflow", () => {
  test("filters, approves identity, requests changes and rejects", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/service-providers/verification");

    await page.getByLabel(/type:/i).selectOption("badge");
    await expect(page.getByText("Request req_pending_badge")).toBeVisible();
    await expect(page.getByText("Request req_pending_identity")).toHaveCount(0);
    await page.getByLabel(/type:/i).selectOption("");

    const identityRow = page
      .getByRole("row")
      .filter({ hasText: "Request req_pending_identity" });
    await identityRow.getByRole("button", { name: /^approve$/i }).click();
    await expect(page.getByText(/request updated: approved/i)).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();

    const categoryRow = page
      .getByRole("row")
      .filter({ hasText: "Request req_pending_category" });
    await expect(
      categoryRow.getByRole("button", { name: /^approve$/i }),
    ).toBeEnabled();
    await categoryRow.getByRole("button", { name: /leave a note/i }).click();
    const noteDialog = page.getByRole("dialog");
    await noteDialog.locator("textarea").fill("Upload a clearer scan");
    await noteDialog.getByRole("button", { name: /^submit$/i }).click();
    await expect(
      page.getByText(/request updated: admin requested changes/i),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();

    await page.getByRole("button", { name: /admin requested changes/i }).click();
    const movedCategory = page
      .getByRole("row")
      .filter({ hasText: "Request req_pending_category" });
    await expect(movedCategory).toBeVisible();
    await expect(movedCategory.getByText(/upload a clearer scan/i)).toHaveCount(0);
    await expect(
      movedCategory.getByRole("button", { name: /^notes$/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /^pending/i }).click();
    const badgeRow = page
      .getByRole("row")
      .filter({ hasText: "Request req_pending_badge" });
    await badgeRow.getByRole("button", { name: /^reject$/i }).click();
    const rejectDialog = page.getByRole("dialog");
    const confirmReject = rejectDialog.getByRole("button", {
      name: /confirm rejection/i,
    });
    await expect(confirmReject).toBeDisabled();
    await rejectDialog.locator("textarea").fill("Certificate unclear");
    await confirmReject.click();
    await expect(page.getByText(/request updated: rejected/i)).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^close$/i })
      .click();
    await page.getByRole("button", { name: /^rejected/i }).click();
    await expect(
      page.getByRole("row").filter({ hasText: "Request req_pending_badge" }),
    ).toBeVisible();
  });
});

test.describe("admin events", () => {
  test("validates, creates, edits recording and changes status", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/events");

    await expect(
      page.getByRole("heading", { name: /^events$/i }).first(),
    ).toBeVisible();
    await expect(page.getByText("Blue Card Live Q&A")).toBeVisible();

    await page.getByRole("button", { name: /create event/i }).first().click();
    let dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /publish event/i }).click();
    await expect(dialog.getByText(/add an event title/i)).toBeVisible();

    await dialog.getByLabel(/^event title/i).fill("Student Visa Clinic");
    await dialog.getByLabel(/^description/i).fill(description);
    await dialog.getByLabel(/^date/i).fill("2027-05-20");
    await dialog.getByLabel(/^start time/i).fill("18:00");
    await dialog.getByLabel(/^registration deadline/i).fill("2027-05-18");
    await dialog.getByLabel(/max participants/i).fill("2000");
    await dialog.getByLabel(/event link/i).fill("https://meet.google.com/abc-defg-hij");
    await dialog.getByRole("button", { name: /publish event/i }).click();
    await expect(dialog.getByText(/between 1 and 500/i)).toBeVisible();

    await dialog.getByLabel(/max participants/i).fill("40");
    await dialog.getByRole("button", { name: /publish event/i }).click();
    await expect(page.getByText(/event published/i).first()).toBeVisible();
    await expect(page.getByText("Student Visa Clinic")).toBeVisible();

    const activeRow = page
      .getByRole("row")
      .filter({ hasText: "Blue Card Live Q&A" });
    await activeRow.getByRole("button", { name: /^edit$/i }).click();
    dialog = page.getByRole("dialog");
    await dialog
      .getByLabel(/recording url/i)
      .fill("https://example.com/recording.mp4");
    await dialog.getByRole("button", { name: /^save/i }).click();
    await expect(page.getByText(/event updated/i).first()).toBeVisible();

    await activeRow.getByRole("button", { name: /^view$/i }).click();
    dialog = page.getByRole("dialog");
    await expect(dialog.getByText(/https:\/\/example\.com\/recording\.mp4/)).toBeVisible();
    await dialog.getByRole("button", { name: /mark completed/i }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /^confirm$/i }).click();
    await expect(page.getByText(/event marked completed/i).first()).toBeVisible();
    await expect(activeRow.getByText(/^recording available$/i)).toBeVisible();

    await activeRow.getByRole("button", { name: /^view$/i }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /^archive$/i }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /^confirm$/i }).click();
    await expect(page.getByText(/event marked archived/i).first()).toBeVisible();
    await expect(activeRow.getByText(/^archived$/i)).toBeVisible();

    await activeRow.getByRole("button", { name: /^view$/i }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /reactivate/i }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /^confirm$/i }).click();
    await expect(page.getByText(/event marked active/i).first()).toBeVisible();
    await expect(activeRow.getByText(/^upcoming$/i)).toBeVisible();
  });
});

test.describe("admin calls, profile and notifications", () => {
  test("calls filters query the admin call log", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/calls");

    await expect(page.getByText("Carla Client").first()).toBeVisible();
    await page.getByLabel(/search/i).fill("Carla");
    await expect(page.getByText("Carla Client").first()).toBeVisible();
    await page.getByLabel(/search/i).fill("nobody");
    await expect(page.getByText(/no calls/i).first()).toBeVisible();
    await page.getByLabel(/search/i).fill("");
    await page.getByLabel(/status/i).selectOption("missed");
    await expect(page.getByText(/no calls/i).first()).toBeVisible();
    await page.getByLabel(/status/i).selectOption("ended");
    await page.getByLabel(/recorded only/i).check();
    await expect(page.getByText("Carla Client").first()).toBeVisible();
  });

  test("admin uploads a profile photo and updates the header avatar", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/profile");

    await expect(page.getByText("Ada Admin").first()).toBeVisible();
    const fileInput = page.getByLabel(/change profile photo/i);
    await fileInput.setInputFiles({
      name: "avatar.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(page.getByText(/profile photo updated/i)).toBeVisible();
    const profilePhoto = page.locator('img[alt="Ada Admin profile photo"]');
    await expect(profilePhoto).toBeVisible();
    await expect(profilePhoto).toHaveAttribute("src", /^data:image\/svg\+xml/);
  });

  test("admin sees notifications and can mark one as read", async ({ page }) => {
    const created = new Date().toISOString();
    await installApiMocks(page, {
      role: "admin",
      notifications: [
        {
          id: 1,
          message: "Your order was updated.",
          type: "order",
          category: "orders",
          isRead: false,
          createdAt: created,
          url: "",
          link: "/dashboard/orders/ord_1",
          linkType: "order",
        },
        {
          id: "notif_analytics_alert",
          title: "Analytics threshold alert",
          message: "Traffic jumped above the daily threshold.",
          type: "alert",
          category: "system",
          tag: "analytics_alert",
          isRead: false,
          isUrgent: true,
          createdAt: created,
          link: "/dashboard/analytics",
          linkType: "system",
        },
        {
          id: "notif_analytics_digest",
          title: "Weekly analytics digest",
          message: "Your weekly operations summary is ready.",
          type: "info",
          category: "system",
          tag: "analytics_digest",
          isRead: false,
          createdAt: created,
          link: "/dashboard/analytics",
          linkType: "system",
        },
      ],
    });
    await page.goto("/dashboard");

    const bell = page
      .locator("header")
      .getByRole("link", { name: /notifications/i });
    await expect(bell).toBeVisible();
    await bell.click();
    await expect(page).toHaveURL(/\/dashboard\/notifications$/);
    await expect(
      page.getByRole("heading", { name: /^notifications$/i }).first(),
    ).toBeVisible();
    await expect(page.getByText(/shared operations inbox/i)).toBeVisible();
    await expect(
      page.getByText(/read state is shared with every admin and super admin/i),
    ).toBeVisible();
    await expect(page.getByText("Your order was updated.")).toBeVisible();
    await expect(page.getByText(/^1 unread$/i).first()).toBeVisible();
    const main = page.getByRole("main");
    await expect(
      main.getByText(/analytics threshold alert/i),
    ).toHaveCount(0);
    await expect(main.getByText(/weekly analytics digest/i)).toHaveCount(0);
    await expect(
      main.locator('a[href="/dashboard/analytics"]'),
    ).toHaveCount(0);

    const statusTabs = page.locator(".ga-status-tabs");
    if (await statusTabs.count()) {
      await expect(
        statusTabs.getByRole("button", { name: /^unread/i }),
      ).toHaveAttribute("aria-pressed", "true");
    } else {
      await expect(
        page.getByRole("combobox", { name: /filter notifications/i }),
      ).toHaveValue("unread");
    }

    const chooseStatus = async (status) => {
      const tabs = page.locator(".ga-status-tabs");
      if (await tabs.count()) {
        await tabs
          .getByRole("button", { name: new RegExp(`^${status}$`, "i") })
          .click();
      } else {
        await page
          .getByRole("combobox", { name: /filter notifications/i })
          .selectOption(status);
      }
    };

    const card = page.locator(".ga-notif-card").first();
    await card.getByRole("button", { name: /^mark as read$/i }).click();
    await expect(page.getByText("Your order was updated.")).toHaveCount(0);
    await expect(page.getByText(/no admin notifications/i)).toBeVisible();
    await expect(page.getByText(/^0 unread$/i).first()).toBeVisible();

    await chooseStatus("read");
    await expect(page.getByText("Your order was updated.")).toBeVisible();
    const readCard = page.locator(".ga-notif-card").first();
    await expect(readCard).not.toHaveClass(/is-unread/);
    await expect(
      readCard.getByRole("button", { name: /^mark as unread$/i }),
    ).toBeVisible();

    await chooseStatus("all");
    await expect(page.getByText("Your order was updated.")).toBeVisible();
    const allCard = page.locator(".ga-notif-card").first();
    await expect(allCard).not.toHaveClass(/is-unread/);
    await allCard.getByRole("button", { name: /^mark as unread$/i }).click();
    await expect(page.locator(".ga-notif-card").first()).toHaveClass(
      /is-unread/,
    );
    await expect(
      page
        .locator(".ga-notif-card")
        .first()
        .getByRole("button", { name: /^mark as read$/i }),
    ).toBeVisible();
    await expect(page.getByText(/^1 unread$/i).first()).toBeVisible();
  });
});

test.describe("super admin analytics", () => {
  test("all analytics tabs render mock data and can change date range", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.goto("/dashboard/analytics");

    await expect(
      page.getByRole("heading", { name: /^analytics$/i }).last(),
    ).toBeVisible();
    await expect(page.getByText(/monthly successful relocation journeys/i)).toBeVisible();
    await expect(page.getByText("1,234").first()).toBeVisible();

    const tabs = [
      ["Traffic & Geography", /visitors over time/i],
      ["Registrations", /registrations and activation/i],
      ["Marketplace", /provider concentration/i],
      ["Revenue", /revenue over time/i],
      ["Retention", /client cohorts/i],
      ["Trust & Ops", /pending verifications/i],
      ["Guided Paths", /starts by path/i],
    ];
    for (const [tab, heading] of tabs) {
      const tabButton = page.getByRole("button", { name: tab });
      await tabButton.click();
      await expect(tabButton).toHaveAttribute("aria-current", "page");
      await expect(page.getByText(heading).first()).toBeVisible();
      await expect(page.getByText(/no data for this period yet/i)).toHaveCount(0);
    }

    await page.getByRole("button", { name: "Overview" }).click();
    await page.getByRole("button", { name: /^7 days$/i }).click();
    await expect(
      page.getByRole("button", { name: /^7 days$/i }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /refresh/i }).click();
    await expect(page.getByText(/monthly successful relocation journeys/i)).toBeVisible();
  });

  test("super_admin routes fit 320px and stay localized", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.setViewportSize({ width: 320, height: 760 });
    for (const route of [
      "/dashboard/analytics",
      "/dashboard/documentation",
      "/dashboard/notifications",
      "/dashboard/service-providers/new",
      "/dashboard/users/create",
    ]) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await expectNoHorizontalScroll(page);
    }
  });
});
