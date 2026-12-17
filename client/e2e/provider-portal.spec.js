import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

test("provider dashboard is live and honest", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard");

  await expect(
    page.getByRole("heading", { name: /welcome back, pia/i }),
  ).toBeVisible();
  await expect(page.getByText(/available balance/i).first()).toBeVisible();
  await expect(page.getByText(/protected until completion/i).first()).toBeVisible();
});

test("provider creating a one-time service does not see the session calendar", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/new");

  await page
    .getByRole("button", { name: /^service/i })
    .first()
    .click();
  await page
    .getByRole("button", { name: /^continue/i })
    .first()
    .click();

  await expect(page.getByText(/packages and pricing/i).first()).toBeVisible();
  await expect(page.getByText(/session calendar/i)).toHaveCount(0);
  await expect(page.getByText(/no sessions scheduled/i)).toHaveCount(0);
  await expect(page.getByPlaceholder(/meet\.example\.com/i)).toHaveCount(0);
});

test("provider can schedule course sessions and sees the total hours", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/new");

  await page
    .getByRole("button", { name: /^course/i })
    .first()
    .click();
  await page
    .getByRole("button", { name: /^continue/i })
    .first()
    .click();

  await expect(
    page.getByText(/session calendar/i).first(),
  ).toBeVisible();

  const calendar = page
    .getByRole("group", { name: /session calendar/i })
    .first();
  const firstDay = calendar.locator("[data-date]").first();

  await firstDay.click();
  await expect(
    page.getByText(/1 session · 1 h total/i).first(),
  ).toBeVisible();

  // Clicking the selected date again unselects the day.
  await firstDay.click();
  await expect(
    page.getByText(/no sessions scheduled/i).first(),
  ).toBeVisible();

  await firstDay.click();
  await expect(
    page.getByText(/1 session · 1 h total/i).first(),
  ).toBeVisible();
});

test("provider can apply one time range to every scheduled day", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/new");

  await page
    .getByRole("button", { name: /^course/i })
    .first()
    .click();
  await page
    .getByRole("button", { name: /^continue/i })
    .first()
    .click();

  const calendar = page
    .getByRole("group", { name: /session calendar/i })
    .first();
  const days = calendar.locator("[data-date]");

  // One session per day: three different days, three sessions.
  await days.nth(0).click();
  await days.nth(1).click();
  await days.nth(2).click();
  await expect(
    page.getByText(/3 sessions · 3 h total/i).first(),
  ).toBeVisible();

  await page.locator("#cohort-0-bulk-start").fill("08:15");
  await page.locator("#cohort-0-bulk-end").fill("09:45");
  await page.getByRole("button", { name: /apply to all days/i }).click();

  await expect(
    page.getByText(/applied 08:15 – 09:45 to 3 days/i).first(),
  ).toBeVisible();
  await expect(page.locator("#cohort-0-bulk-start")).toHaveValue("08:15");
  await expect(
    page.locator('input[id^="cohort-0-session-start-"]'),
  ).toHaveValue("08:15");

  // Selecting another day keeps its single session; clicking it again removes
  // that day without touching the others.
  await days.nth(0).click();
  await expect(
    page.locator('input[id^="cohort-0-session-start-"]'),
  ).toHaveValue("08:15");
  await days.nth(0).click();
  await expect(
    page.getByText(/2 sessions · 3 h total/i).first(),
  ).toBeVisible();

  // The removed day can be scheduled again without creating a duplicate.
  await days.nth(0).click();
  await expect(
    page.getByText(/3 sessions · 4\.5 h total/i).first(),
  ).toBeVisible();
  await days.nth(0).click();
  await expect(
    page.getByText(/2 sessions · 3 h total/i).first(),
  ).toBeVisible();
});

test("provider editing a one-time service has no calendar and a course keeps its timetable", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_1/edit");

  await expect(page.getByText(/session calendar/i)).toHaveCount(0);

  await page.goto("/dashboard/services/srv_timeline/edit");

  const calendar = page
    .getByRole("group", { name: /session calendar/i })
    .first();
  await expect(calendar).toBeVisible();
  await expect(
    page.getByText(/2 sessions · 3 h total/i).first(),
  ).toBeVisible();
  await expect(page.getByText(/january 2027/i).first()).toBeVisible();

  await expect(
    page.locator('input[id^="cohort-0-session-start-"]'),
  ).toHaveValue("09:00");
  await expect(
    page.getByRole("button", { name: /apply to all days/i }),
  ).toBeVisible();

  // The first stored day is selected on load; clicking it again removes it.
  const firstScheduledDay = calendar
    .locator('[data-date][aria-current="true"]')
    .first();
  await firstScheduledDay.click();
  await expect(
    page.getByText(/1 session · 1\.5 h total/i).first(),
  ).toBeVisible();
});

test("date and time fields open their picker from anywhere in the field", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__pickerCalls = 0;
    HTMLInputElement.prototype.showPicker = function showPicker() {
      window.__pickerCalls += 1;
    };
  });
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/new");

  await page
    .getByRole("button", { name: /^course/i })
    .first()
    .click();
  await page
    .getByRole("button", { name: /^continue/i })
    .first()
    .click();

  const pickerCalls = () =>
    page.evaluate(() => window.__pickerCalls ?? 0);

  // A cohort date field opens from a click in the middle of the field.
  await page.locator('input[type="date"]').first().click();
  await expect.poll(pickerCalls).toBe(1);

  // The per-day time field behaves the same way.
  const calendar = page
    .getByRole("group", { name: /session calendar/i })
    .first();
  await calendar.locator("[data-date]").first().click();
  await page.locator('input[id^="cohort-0-session-start-"]').click();
  await expect.poll(pickerCalls).toBe(2);
});

test("provider can schedule the exact course days and sees the course hours", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/new");

  await page
    .getByRole("button", { name: /^course/i })
    .first()
    .click();
  await page
    .getByRole("button", { name: /^continue/i })
    .first()
    .click();

  await expect(page.getByText(/session calendar/i).first()).toBeVisible();
  await expect(
    page.getByText(/no sessions scheduled/i).first(),
  ).toBeVisible();

  const calendar = page
    .getByRole("group", { name: /session calendar/i })
    .first();
  await calendar.locator("[data-date]").first().click();

  await expect(
    page.getByText(/1 session · 1 h total/i).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/across all cohorts/i).first(),
  ).toBeVisible();

  // The cohort start/end dates follow the scheduled days.
  const dateInputs = page.locator('input[type="date"]');
  await expect(dateInputs.nth(0)).not.toHaveValue("");
  await expect(dateInputs.nth(1)).not.toHaveValue("");

  // The registration deadline defaults to the day before the start and cannot
  // be set on or after it.
  const startValue = await dateInputs.nth(0).inputValue();
  const dayBeforeStart = new Date(`${startValue}T00:00:00Z`);
  dayBeforeStart.setUTCDate(dayBeforeStart.getUTCDate() - 1);
  const expectedDeadline = dayBeforeStart.toISOString().slice(0, 10);
  await expect(dateInputs.nth(2)).toHaveValue(expectedDeadline);
  await expect(dateInputs.nth(2)).toHaveAttribute("max", expectedDeadline);
});

test("verification centre uses real data instead of mock documents", async ({ page }) => {
  await installApiMocks(page, { role: "provider", verificationRequests: [] });
  await page.goto("/dashboard/verification");

  await expect(
    page.getByRole("heading", { name: /verification centre/i }),
  ).toBeVisible();
  await expect(page.getByText(/nothing submitted yet/i)).toBeVisible();
  await expect(page.getByText(/passport_2024\.pdf/i)).toHaveCount(0);
  await expect(page.getByText(/proof of residence expired/i)).toHaveCount(0);
});

test("finance does not show a fabricated bank account", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/finance");

  await expect(page.getByRole("heading", { name: /^finance$/i })).toBeVisible();
  await expect(page.getByText(/1\.200,00\s*€/).first()).toBeVisible();
  await expect(page.getByText(/Deutsche Bank ···4821/i)).toHaveCount(0);
  await expect(page.getByText(/no payout account is saved/i)).toBeVisible();

  await page
    .getByRole("link", { name: /settings.*payment & billing/i })
    .click();
  await expect(page).toHaveURL(/\/dashboard\/settings\?section=billing$/);
  await expect(page.getByText(/payout details/i).first()).toBeVisible();
  await expect(page.getByPlaceholder("DE89 3704 0044 0532 0130 00")).toBeVisible();
});

test("provider service console shows enrollees and a way to reach them", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const ordersRequest = page.waitForRequest(
    (request) =>
      request.url().includes("/order/serviceProvider/getAll") &&
      request.url().includes("serviceId=srv_1") &&
      request.url().includes("limit=8"),
  );
  await page.goto("/dashboard/services/srv_1");
  await ordersRequest;

  await expect(
    page.getByRole("heading", { level: 1, name: /relocation package/i }),
  ).toBeVisible();
  await expect(page.getByText(/^bookings$/i)).toBeVisible();
  await expect(page.getByText(/^3$/).first()).toBeVisible();
  await expect(page.getByText(/3 booked/i).first()).toBeVisible();
  await expect(page.getByText(/2 sessions · 3 h total/i)).toHaveCount(0);
  await expect(page.locator("table tbody tr")).toHaveCount(3);

  await page.getByRole("button", { name: /^completed$/i }).click();
  await expect(page.locator("table tbody tr")).toHaveCount(1);
  await page.getByRole("button", { name: /^all$/i }).click();
  await expect(page.locator("table tbody tr")).toHaveCount(3);

  const thumbnail = await page.locator('img[alt=""]').first().boundingBox();
  expect(thumbnail?.height || 0).toBeLessThan(200);

  await expect(
    page.getByText(/carla client/i).filter({ visible: true }).first(),
  ).toBeVisible();
  const messageLink = page
    .getByRole("link", { name: /message carla client/i })
    .filter({ visible: true })
    .first();
  await expect(messageLink).toBeVisible();
  await expect(
    page.getByRole("link", { name: /view public page/i }),
  ).toBeVisible();

  await messageLink.click();
  await expect(page).toHaveURL(/\/dashboard\/messages\?order=ord_1$/);
});

test("provider can pause a listing from the service console", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_1");

  const pauseRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/service/provider/services/srv_1/status") &&
      request.method() === "PUT",
  );
  await page.getByRole("button", { name: /pause listing/i }).click();
  await pauseRequest;

  await expect(page.getByText(/listing paused/i).first()).toBeVisible();
  await expect(page.getByText(/^offline$/i).first()).toBeVisible();
  await expect(
    page.getByRole("link", { name: /view public page/i }),
  ).toHaveCount(0);
});

test("legacy provider service URL redirects into the console", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/provider/service/srv_1");

  await expect(page).toHaveURL(/\/dashboard\/services\/srv_1$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /relocation package/i }),
  ).toBeVisible();
});

test("provider order detail shows client and EUR amount", async ({ page }) => {  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/orders");

  await expect(page.getByRole("heading", { name: /^orders$/i }).first()).toBeVisible();
  await page.getByRole("link", { name: /#ord_1/i }).first().click();

  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
  await expect(
    page.getByRole("heading", { name: /order #ord_1/i }),
  ).toBeVisible();
  await expect(page.getByText(/carla client/i).first()).toBeVisible();
  await expect(page.getByText(/49,00\s*€/).first()).toBeVisible();
});

test("provider notifications open the related item", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/notifications");

  await expect(
    page.getByRole("heading", { name: /^notifications$/i }).first(),
  ).toBeVisible();
  const statusTab = page.locator(".ga-status-tabs .ga-tab.active");
  if (await statusTab.count()) {
    await expect(statusTab).toContainText(/unread/i);
  } else {
    await expect(
      page
        .getByRole("combobox", { name: /filter notifications/i })
        .first(),
    ).toHaveValue("unread");
  }
  await page
    .getByRole("link", { name: /your order was updated/i })
    .first()
    .click();

  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
});

test("provider can enrol a real TOTP authenticator", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/settings");

  await expect(
    page.getByRole("heading", { name: /^settings$/i }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: /set up authenticator app/i }).click();

  await expect(page.getByText(/setup secret/i)).toBeVisible();
  await expect(
    page.getByText("JBSWY3DPEHPK3PXP", { exact: true }),
  ).toBeVisible();
  await page.getByLabel(/6-digit code/i).fill("123456");
  await page.getByRole("button", { name: /verify and enable/i }).click();

  await expect(
    page.getByText(/two-factor authentication is now enabled/i),
  ).toBeVisible();
  await expect(page.getByText(/AAAA-BBBB/)).toBeVisible();
});

test("provider can update the public profile photo from Edit profile", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/serviceProvider", async (route) => {
    if (route.request().method() !== "PUT") return route.fallback();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ image: "https://example.com/photo.webp" }),
    });
  });

  await page.goto("/dashboard/profile");
  await expect(
    page.getByRole("heading", { name: /my profile/i }),
  ).toBeVisible();

  await page.getByRole("button", { name: /edit profile/i }).click();
  await expect(page.getByText(/^profile photo$/i)).toBeVisible();
  await page.setInputFiles("#provider-profile-photo", {
    name: "photo.png",
    mimeType: "image/png",
    buffer: Buffer.from("fake-image"),
  });
  await page.getByRole("button", { name: /save changes/i }).click();

  await expect(page.getByText(/profile updated/i)).toBeVisible();
});

test("provider profile links to the public page and separates private details", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/profile");

  const publicLink = page.getByRole("link", { name: /view public profile/i });
  await expect(publicLink).toBeVisible();
  await expect(publicLink).toHaveAttribute("href", "/service-provider/7");

  const aboutCard = page
    .locator(".ga-card")
    .filter({ has: page.getByRole("heading", { name: /about you/i }) });
  await expect(aboutCard).toBeVisible();
  await expect(
    aboutCard.getByText(/verified relocation specialist/i),
  ).toBeVisible();
  await expect(aboutCard.getByText(/business email/i)).toHaveCount(0);
  await expect(aboutCard.getByText(/provider@example\.com/i)).toHaveCount(0);
  await expect(aboutCard.getByText(/hrb 12345/i)).toHaveCount(0);
  await expect(aboutCard.getByText(/de123456789/i)).toHaveCount(0);

  const privateCard = page
    .locator(".ga-card")
    .filter({
      has: page.getByRole("heading", { name: /private business details/i }),
    });
  await expect(privateCard).toBeVisible();
  await expect(privateCard.getByText(/business email/i)).toBeVisible();
  await expect(privateCard.getByText("provider@example.com")).toBeVisible();
  await expect(privateCard.getByText(/\+49 30 1234567/)).toBeVisible();
  await expect(privateCard.getByText(/pia provider gmbh/i)).toBeVisible();
  await expect(privateCard.getByText(/hrb 12345/i)).toBeVisible();
  await expect(privateCard.getByText(/de123456789/i)).toBeVisible();
  await expect(privateCard.getByText(/musterstraße 1/i)).toBeVisible();

  // The loaded page no longer exposes a low-value refresh action.
  await expect(page.getByRole("button", { name: /^refresh$/i })).toHaveCount(0);

  // The live-services count stays visible without overflowing at 320px.
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(page.getByText("Live services", { exact: true })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("provider portal has an accessible mobile drawer", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");

  const trigger = page.getByRole("button", { name: /open navigation menu/i });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(
    page.getByRole("complementary", { name: /provider portal navigation/i }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("public provider profile shows verification and services", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/service-provider/7");

  await expect(
    page.getByRole("heading", { level: 1, name: /pia provider/i }),
  ).toBeVisible();
  await expect(page.getByText(/verified/i).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /relocation package/i }).first()).toBeVisible();
});

test("guest booking redirects to sign-in and prices are EUR", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/service/srv_1");

  await expect(page.getByText(/49,00\s*€/).first()).toBeVisible();
  await expect(page.getByText(/\$/)).toHaveCount(0);
  await page.getByRole("button", { name: /^book now$/i }).filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/signin\?next=%2Fservice%2Fsrv_1/);
});

test("provider timeline console exposes the tier and opens its workspace", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_timeline");

  await expect(
    page.getByRole("heading", { level: 1, name: /scholarship application sprint/i }),
  ).toBeVisible();
  await expect(page.getByText(/^timelines$/i).first()).toBeVisible();
  await expect(
    page.getByText(/april sprint/i).filter({ visible: true }).first(),
  ).toBeVisible();

  await expect(
    page.getByRole("link", { name: /current timelines/i }),
  ).toBeVisible();
  await page.getByRole("link", { name: /previous timelines/i }).click();
  await expect(page).toHaveURL(/\?view=previous$/);
  await expect(
    page.getByText(/october sprint/i).filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/^archived$/i).filter({ visible: true }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: /^current/i }).click();
  await page.getByRole("link", { name: /open timeline/i }).first().click();
  await expect(page).toHaveURL(
    /\/dashboard\/services\/srv_timeline\/timelines\/tl_1$/,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: /april sprint/i }),
  ).toBeVisible();
});

test("provider can post updates, reply to comments and see timeline members", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_timeline/timelines/tl_1");

  await expect(
    page.getByRole("heading", { level: 1, name: /april sprint/i }),
  ).toBeVisible();
  await expect(page.getByText(/2 members/i).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^post update$/i }).filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(page.locator("article").first()).toContainText(
    /welcome to the april sprint/i,
  );
  await expect(
    page.locator("article").first().getByText(/^provider$/i),
  ).toBeVisible();

  await page.getByRole("button", { name: /1 comment/i }).click();
  await expect(page.getByText(/how do i prepare for the first session/i)).toBeVisible();
  await page
    .getByLabel(/write a comment/i)
    .fill("Bring your passport and transcript.");
  await page.getByRole("button", { name: /send message/i }).click();
  await expect(
    page.getByText(/bring your passport and transcript/i),
  ).toBeVisible();

  await page
    .getByLabel(/what should your members know/i)
    .fill("Session moved to 18:00.");
  await page.getByRole("button", { name: /^post update$/i }).click();
  await expect(page.getByText(/update posted to this timeline/i)).toBeVisible();
  await expect(page.getByText(/session moved to 18:00/i)).toBeVisible();

  await page.getByRole("button", { name: /^members/i }).first().click();
  await expect(
    page.getByText(/carla client/i).filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page
      .getByRole("link", { name: /message carla client/i })
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
});

test("provider can pin posts and delete a client comment after confirmation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_timeline/timelines/tl_1");

  const firstPost = page.locator("article").first();
  await expect(
    firstPost.getByRole("button", { name: /^pin post$/i }),
  ).toBeVisible();
  await firstPost.getByRole("button", { name: /^pin post$/i }).click();
  await expect(
    firstPost.getByRole("button", { name: /^unpin post$/i }),
  ).toBeVisible();
  await expect(firstPost.getByText(/^pinned$/i)).toBeVisible();

  await page.getByRole("button", { name: /1 comment/i }).click();
  await expect(
    page.getByText(/how do i prepare for the first session/i),
  ).toBeVisible();
  await page.getByRole("button", { name: /^delete$/i }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByText(/delete this comment/i),
  ).toBeVisible();
  await dialog.getByRole("button", { name: /^delete comment$/i }).click();

  await expect(
    page.getByText(/how do i prepare for the first session/i),
  ).toHaveCount(0);
});

test("legacy provider timeline URL redirects into the workspace", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/provider/timeline/tl_1");

  await expect(page).toHaveURL(
    /\/dashboard\/services\/srv_timeline\/timelines\/tl_1$/,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: /april sprint/i }),
  ).toBeVisible();
});

test("provider can attach evidence media to a dispute response", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/disputes");

  await expect(
    page.getByRole("heading", { name: /^disputes$/i }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: /^respond$/i }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/your response/i).fill("Here is my evidence.");

  await dialog
    .getByTestId("dispute-response-files")
    .setInputFiles({
      name: "proof.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("evidence"),
    });
  await expect(dialog.getByText("proof.txt")).toBeVisible();

  const responseRequest = page.waitForRequest(
    (request) =>
      request.url().includes("/dispute/provider/response/") &&
      request.method() === "POST",
  );
  await dialog.getByRole("button", { name: /send response/i }).click();
  const request = await responseRequest;

  expect(request.headers()["content-type"]).toContain("multipart/form-data");
  const body = request.postData() || "";
  expect(body).toContain("Here is my evidence.");
  expect(body).toContain("proof.txt");
});
