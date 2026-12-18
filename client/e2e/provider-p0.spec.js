import fs from "node:fs";
import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  providerService,
} from "./support/mocks.js";

test("provider portal no longer inherits centered text", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/orders");

  const rootAlign = await page.evaluate(
    () => getComputedStyle(document.querySelector("#root")).textAlign,
  );
  expect(rootAlign).not.toBe("center");
});

test("provider mobile screens use cards instead of wide tables", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/dashboard/orders");
  await expect(page.locator("table")).toBeHidden();
  await expect(page.getByRole("button", { name: /^deliver$/i }).first()).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.goto("/dashboard/services");
  await expect(page.locator("table")).toBeHidden();
  await expect(page.getByRole("button", { name: /^pause$/i }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /^archive$/i })).toHaveCount(0);
  await expectNoHorizontalScroll(page);

  await page.goto("/dashboard/finance");
  await expect(page.locator("table")).toBeHidden();
  await expect(
    page.getByRole("button", { name: /print receipt/i }).first(),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("provider dashboard action rows stay inside a 390px viewport", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");

  const clipped = await page.evaluate(() =>
    [...document.querySelectorAll('a[href^="/dashboard/orders/"]')]
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          href: el.getAttribute("href"),
          left: rect.left,
          right: rect.right,
        };
      })
      .filter((item) => item.left < -1 || item.right > window.innerWidth + 1),
  );
  expect(clipped).toEqual([]);
  await expectNoHorizontalScroll(page);
});

test("provider messages uses a single-panel flow on mobile", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/messages");

  await page.getByRole("button", { name: /carla client/i }).first().click();
  await expect(
    page.getByRole("button", { name: /back to conversations/i }),
  ).toBeVisible();
  await expect(page.getByPlaceholder(/write a message/i)).toBeVisible();
  await expect(page.getByPlaceholder(/search conversations/i)).toBeHidden();
  await expectNoHorizontalScroll(page);

  await page.getByRole("button", { name: /back to conversations/i }).click();
  await expect(page.getByPlaceholder(/search conversations/i)).toBeVisible();
});

test("provider can create and archive a course timeline", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_timeline/timelines");

  await page.getByRole("button", { name: /create a timeline/i }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/batch label/i).fill("Summer Sprint");
  await dialog.getByLabel(/^price/i).fill("179");
  await dialog.getByLabel(/^capacity/i).fill("12");
  await dialog.getByLabel(/registration deadline/i).fill("2027-05-01");
  await dialog.getByLabel(/start date/i).fill("2027-05-10");
  await dialog.getByLabel(/end date/i).fill("2027-06-10");

  const createRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/service/timeline/provider/createNewTimeline") &&
      request.method() === "POST",
  );
  await dialog.getByRole("button", { name: /create timeline/i }).click();
  const created = await createRequest;
  expect(created.postDataJSON()).toMatchObject({
    serviceId: "srv_timeline",
    label: "Summer Sprint",
    price: 179,
    maxParticipants: 12,
  });
  await expect(page.getByText(/timeline created/i).first()).toBeVisible();

  await page.getByRole("button", { name: /^archive$/i }).first().click();
  const archiveDialog = page.getByRole("dialog");
  await expect(archiveDialog.getByText(/archive this timeline/i)).toBeVisible();
  const archiveRequest = page.waitForRequest(
    (request) =>
      request.url().includes("/service/timeline/provider/archiveTimeline/") &&
      request.method() === "PUT",
  );
  await archiveDialog.getByRole("button", { name: /archive timeline/i }).click();
  await archiveRequest;
  await expect(page.getByText(/timeline archived/i).first()).toBeVisible();
});

test("provider team invite sends an email with a one-time join link", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/clients");
  await expect(page).toHaveURL(/\/dashboard\/team$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /^team$/i }),
  ).toBeVisible();

  await page.getByRole("button", { name: /invite team member/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/invite a team member/i)).toBeVisible();
  await dialog.getByLabel(/work email/i).fill("new.staff@example.com");
  await expect(
    dialog.locator('input[type="radio"][value="operations"]'),
  ).toBeChecked();
  const inviteRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/team/invites") &&
      request.method() === "POST",
  );
  await dialog.getByRole("button", { name: /send invitation/i }).click();
  const request = await inviteRequest;
  expect(request.postDataJSON()).toEqual({
    email: "new.staff@example.com",
    accessLevel: "operations",
  });

  const result = page.getByRole("dialog");
  await expect(result.getByText(/invitation sent/i)).toBeVisible();
  await expect(
    result.getByText(
      /we sent an invitation to new\.staff@example\.com\. access: team member/i,
    ),
  ).toBeVisible();
  await expect(
    result.getByLabel(/one-time invitation link/i),
  ).toHaveValue(/https:\/\/germany-assist\.com\/join\/team\//);
  await expect(
    result.getByRole("button", { name: /copy link/i }),
  ).toBeVisible();
  await result.getByRole("button", { name: /^done$/i }).click();
  await expect(result).toHaveCount(0);
});

test("settings load failure blocks payout editing", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/settings/provider", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ message: "Settings unavailable" }),
    });
  });
  await page.goto("/dashboard/settings");

  await expect(page.getByText(/could not load settings/i)).toBeVisible();
  await expect(page.getByText(/settings unavailable/i).first()).toBeVisible();
  await expect(page.getByLabel(/iban/i)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /save payout details/i }),
  ).toHaveCount(0);
});

test("finance history paginates and exports every page", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  const tx = (id, title) => ({
    id,
    service: { title },
    client: { name: "Carla Client" },
    orderId: `ord_${id}`,
    date: new Date("2026-11-30T10:00:00.000Z").toISOString(),
    gross: 100,
    net: 90,
    status: "paid",
  });
  await page.route("**/api/payouts/provider/transactions*", async (route) => {
    const url = new URL(route.request().url());
    const pageNumber = Number(url.searchParams.get("page") || 1);
    const limit = Number(url.searchParams.get("limit") || 20);
    const rows =
      pageNumber === 1 ? [tx("tx_1", "First payout")] : [tx("tx_2", "Second payout")];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: rows,
        meta: { page: pageNumber, limit, total: 2, totalPages: 2 },
      }),
    });
  });
  await page.goto("/dashboard/finance");

  await expect(
    page.getByText("First payout").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /export transactions \(csv\)/i }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect(
    page.getByText("Second payout").filter({ visible: true }).first(),
  ).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /export csv/i }).click();
  const download = await downloadPromise;
  const filePath = await download.path();
  const csv = fs.readFileSync(filePath, "utf8");
  expect(csv).toContain("First payout");
  expect(csv).toContain("Second payout");
});

test("event ownership hides invalid edit actions and allows status/field updates", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/events");

  await expect(page.getByText("Blue Card Q&A")).toBeVisible();
  await expect(page.getByText("Provider Career Clinic")).toBeVisible();
  await expect(page.getByRole("button", { name: /^edit$/i })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^cancel event$/i })).toHaveCount(0);
  // Every publicly visible card now offers the overflow menu (Copy event link
  // was added in ADR-DESIGN-EVENTS-02 D7.1); only the owned card also shows
  // Create similar and Cancel event inside it.
  await expect(page.getByRole("button", { name: /^more actions:/i })).toHaveCount(3);

  await page.getByRole("button", { name: /^edit$/i }).click();
  const editDialog = page.getByRole("dialog");
  await expect(editDialog.getByLabel(/^join link/i)).toHaveValue(
    "https://meet.example.com/provider-clinic",
  );
  await editDialog
    .getByLabel(/^join link/i)
    .fill("https://meet.example.com/updated-clinic");
  await editDialog.getByRole("button", { name: /remove image/i }).click();
  const updateRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/events/provider/evt_own") &&
      request.method() === "PUT",
  );
  await editDialog.getByRole("button", { name: /save changes/i }).click();
  const update = await updateRequest;
  expect(update.postDataJSON()).toMatchObject({
    eventLink: "https://meet.example.com/updated-clinic",
    thumbnail: null,
  });

  await page
    .locator(".ga-card", { hasText: "Provider Career Clinic" })
    .getByRole("button", { name: /^more actions:/i })
    .click();
  const cancelItem = page.getByRole("menuitem", { name: /^cancel event$/i });
  await expect(cancelItem).toBeVisible();
  await cancelItem.click();
  const statusDialog = page.getByRole("dialog");
  const statusRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/events/provider/evt_own/status") &&
      request.method() === "PATCH",
  );
  await statusDialog.getByRole("button", { name: /^cancel event$/i }).click();
  const status = await statusRequest;
  expect(status.postDataJSON()).toEqual({ action: "cancel" });
});

test("service variant price can be cleared before typing a new amount", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_1/edit");

  const priceInput = page
    .locator('input[type="number"][placeholder="€ 0"]')
    .first();
  await priceInput.fill("");
  await expect(priceInput).toHaveValue("");
  await priceInput.fill("79");
  await expect(priceInput).toHaveValue("79");
});

test("editing a live listing explains save vs review and locks purchased prices", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const completeService = {
    ...providerService,
    priceLocked: true,
    subCategory: { id: 11, label: "Relocation" },
    assets: [
      {
        name: "cover.jpg",
        url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'%3E%3Crect width='1200' height='800' fill='%23d4d4d4'/%3E%3C/svg%3E",
        mediaType: "image",
      },
    ],
    description:
      "End-to-end relocation support covering visa guidance, city registration, housing search and practical settling-in help for newcomers in Germany.",
    requirements: [],
  };
  await page.route("**/api/service/provider/services/srv_1", async (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(completeService),
      });
    }
    if (route.request().method() === "PUT") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { id: "srv_1" } }),
      });
    }
    return route.fallback();
  });
  await page.route("**/api/meta", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        categories: [
          {
            id: 1,
            title: "relocation",
            label: "Relocation",
            subcategories: [{ id: 11, label: "Relocation" }],
          },
        ],
        serviceProviderTypes: ["freelancer", "company"],
      }),
    });
  });

  await page.goto("/dashboard/services/srv_1/edit");
  await expect(page.getByText(/already has an order/i).first()).toBeVisible();
  await expect(page.locator('input[type="number"][disabled]').first()).toBeVisible();
  await page.getByRole("button", { name: /continue to review/i }).click();

  await expect(
    page.getByRole("button", { name: /save changes \(stays live\)/i }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /submit changes for review/i })
    .click();
  const confirm = page.getByRole("dialog");
  await expect(
    confirm.getByText(/take this listing offline for review/i),
  ).toBeVisible();
  await confirm.getByRole("button", { name: /keep it live/i }).click();

  const updateRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/service/provider/services/update/srv_1") &&
      request.method() === "PUT",
  );
  await page
    .getByRole("button", { name: /save changes \(stays live\)/i })
    .click();
  const update = await updateRequest;
  expect(update.postData()).toContain('name="status"');
  expect(update.postData()).toContain("draft");
  await expect(page.getByText(/changes saved/i).first()).toBeVisible();
});
