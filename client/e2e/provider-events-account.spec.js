import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const baseSettings = {
  language: "en",
  timezone: "Europe/Berlin",
  notificationPreferences: {
    disputeAlerts: true,
    orderUpdates: true,
    payoutNotifications: true,
    verificationReminders: true,
    clientMessages: true,
    performanceReports: false,
  },
  twoFactorEnabled: false,
  twoFactorMethod: "none",
  payoutMethod: { bank: "", iban: "", holder: "" },
};

const providerBusinessProfile = (overrides = {}) => ({
  id: 7,
  name: "Pia Provider",
  about: "Relocation advice for newcomers in Germany.",
  description: "Relocation advice for newcomers in Germany.",
  phoneNumber: "+49 30 1234567",
  email: "studio@provider.example",
  image: null,
  isVerified: true,
  rating: 4.8,
  totalReviews: 2,
  type: "company",
  legalName: "Pia Provider GmbH",
  registrationNumber: "HRB 12345",
  vatId: "DE123456789",
  legalAddress: "Musterstraße 1",
  city: "Berlin",
  country: "Germany",
  timezone: "Europe/Berlin",
  badges: [],
  ...overrides,
});

test("archived provider events offer no invalid status actions", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/events/provider/mine**", (route) =>
    json(route, {
      data: [
        {
          id: "evt_archived",
          title: "Archived provider clinic",
          description: "An archived event that must stay read-only.",
          eventDate: "2026-01-20",
          startTime: "18:00",
          timezone: "Europe/Berlin",
          status: "archived",
          isRecorded: true,
          registeredCount: 4,
          capacity: 20,
          registrationOpen: false,
          hostName: "Pia Provider",
          canManage: true,
        },
        {
          id: "evt_cancelled",
          title: "Cancelled provider clinic",
          description: "A cancelled event that can only be archived.",
          eventDate: "2027-01-20",
          startTime: "18:00",
          timezone: "Europe/Berlin",
          status: "cancelled",
          isRecorded: true,
          registeredCount: 2,
          capacity: 20,
          registrationOpen: false,
          hostName: "Pia Provider",
          canManage: true,
        },
      ],
      stats: {
        active: 0,
        completed: 0,
        totalRegistrations: 6,
        own: {
          active: 0,
          completed: 0,
          totalRegistrations: 6,
          cancelled: 1,
          archived: 1,
          total: 2,
        },
        platform: {
          active: 0,
          completed: 0,
          totalRegistrations: 0,
          cancelled: 0,
          archived: 0,
          total: 0,
        },
      },
      meta: {
        page: 1,
        limit: 12,
        total: 2,
        totalPages: 1,
        counts: {
          all: 2,
          active: 0,
          completed: 0,
          cancelled: 1,
          archived: 1,
        },
      },
    }),
  );

  await page.goto("/dashboard/events");

  const archivedCard = page
    .locator(".ga-card")
    .filter({ hasText: "Archived provider clinic" });
  await expect(archivedCard).toBeVisible();
  await expect(
    archivedCard.getByRole("button", { name: /^details$/i }),
  ).toBeVisible();
  await expect(archivedCard.getByRole("button", { name: /^edit$/i })).toHaveCount(0);
  await expect(
    archivedCard.getByRole("button", { name: /reactivate/i }),
  ).toHaveCount(0);
  await expect(
    archivedCard.getByRole("button", { name: /^archive$/i }),
  ).toHaveCount(0);
  await expect(
    archivedCard.getByRole("button", { name: /cancel event/i }),
  ).toHaveCount(0);
  await expect(
    archivedCard.getByRole("button", { name: /mark completed/i }),
  ).toHaveCount(0);

  const cancelledCard = page
    .locator(".ga-card")
    .filter({ hasText: "Cancelled provider clinic" });
  await expect(cancelledCard).toBeVisible();
  await expect(
    cancelledCard.getByRole("button", { name: /^archive$/i }),
  ).toBeVisible();
  await expect(
    cancelledCard.getByRole("button", { name: /reactivate/i }),
  ).toHaveCount(0);
  await expect(
    cancelledCard.getByRole("button", { name: /^edit$/i }),
  ).toHaveCount(0);
});

test("provider events page separates own-event stats from platform stats", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/events/provider/mine**", (route) =>
    json(route, {
      data: [
        {
          id: "evt_own",
          title: "Provider Career Clinic",
          description: "A provider-hosted clinic.",
          eventDate: "2027-02-20",
          startTime: "18:00",
          timezone: "Europe/Berlin",
          status: "active",
          isRecorded: true,
          registeredCount: 5,
          capacity: 50,
          registrationOpen: true,
          hostName: "Pia Provider",
          canManage: true,
        },
      ],
      stats: {
        active: 4,
        completed: 6,
        totalRegistrations: 35,
        own: {
          active: 1,
          completed: 2,
          totalRegistrations: 5,
          cancelled: 0,
          archived: 0,
          total: 3,
        },
        platform: {
          active: 3,
          completed: 4,
          totalRegistrations: 30,
          cancelled: 0,
          archived: 0,
          total: 7,
        },
      },
      meta: {
        page: 1,
        limit: 12,
        total: 1,
        totalPages: 1,
        counts: {
          all: 1,
          active: 1,
          completed: 0,
          cancelled: 0,
          archived: 0,
        },
      },
    }),
  );

  await page.goto("/dashboard/events");
  await expect(page.getByText("Provider Career Clinic")).toBeVisible();

  const cardForLabel = (label) =>
    page.getByText(label, { exact: true }).locator("..");

  await expect(page.getByText("Your events", { exact: true })).toBeVisible();
  await expect(cardForLabel("Your active events")).toContainText("1");
  await expect(cardForLabel("Registrations for your events")).toContainText("5");
  await expect(cardForLabel("Your completed events")).toContainText("2");

  await expect(page.getByText("Platform events", { exact: true })).toBeVisible();
  await expect(cardForLabel("Platform active events")).toContainText("3");
  await expect(cardForLabel("Platform registrations")).toContainText("30");
  await expect(cardForLabel("Platform completed events")).toContainText("4");
});

test("profile and settings share one saved timezone across both saves", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const state = {
    setting: { ...baseSettings, timezone: "Asia/Tokyo" },
    provider: providerBusinessProfile({ timezone: "Europe/Berlin" }),
  };

  await page.route(/\/api\/settings\/provider$/, async (route) => {
    const method = route.request().method();
    if (method === "GET") return json(route, state.setting);
    if (method === "PUT") {
      const payload = route.request().postDataJSON() || {};
      state.setting = { ...state.setting, ...payload };
      if (payload.timezone) {
        state.provider = { ...state.provider, timezone: payload.timezone };
      }
      return json(route, state.setting);
    }
    return route.fallback();
  });
  await page.route(/\/api\/serviceProvider\/me\/profile$/, (route) =>
    json(route, state.provider),
  );
  await page.route(/\/api\/serviceProvider$/, async (route) => {
    if (route.request().method() !== "PUT") return route.fallback();
    const payload = route.request().postDataJSON() || {};
    state.provider = { ...state.provider, ...payload };
    if (payload.timezone) {
      state.setting = { ...state.setting, timezone: payload.timezone };
    }
    return json(route, state.provider);
  });

  await page.goto("/dashboard/profile");
  // The stale profile value (Europe/Berlin) must be hydrated from settings.
  await expect(page.getByText("Asia/Tokyo").first()).toBeVisible();

  await page.getByRole("button", { name: /edit profile/i }).click();
  const editDialog = page.getByRole("dialog");
  await expect(editDialog.getByLabel(/^timezone/i)).toHaveValue("Asia/Tokyo");
  await editDialog.getByLabel(/^timezone/i).selectOption("America/New_York");

  const profilePut = page.waitForRequest(
    (request) =>
      request.method() === "PUT" &&
      /\/api\/serviceProvider$/.test(new URL(request.url()).pathname),
  );
  await editDialog.getByRole("button", { name: /save changes/i }).click();
  const profilePayload = (await profilePut).postDataJSON();
  expect(profilePayload.timezone).toBe("America/New_York");
  await expect(page.getByText("America/New_York").first()).toBeVisible();

  await page.goto("/dashboard/settings");
  await page.getByRole("button", { name: /language & region/i }).click();
  const timezoneSelect = page.getByLabel(/^timezone/i);
  await expect(timezoneSelect).toHaveValue("America/New_York");
  await expect(
    timezoneSelect.locator('option[value="America/New_York"]'),
  ).toHaveCount(1);

  await timezoneSelect.selectOption("Europe/Paris");
  const settingsPut = page.waitForRequest(
    (request) =>
      request.method() === "PUT" &&
      /\/api\/settings\/provider$/.test(new URL(request.url()).pathname),
  );
  await page.getByRole("button", { name: /save timezone/i }).click();
  const settingsPayload = (await settingsPut).postDataJSON();
  expect(settingsPayload.timezone).toBe("Europe/Paris");
  await expect.poll(() => state.provider.timezone).toBe("Europe/Paris");

  await page.goto("/dashboard/profile");
  await expect(page.getByText("Europe/Paris").first()).toBeVisible();
  await page.getByRole("button", { name: /edit profile/i }).click();
  await expect(
    page.getByRole("dialog").getByLabel(/^timezone/i),
  ).toHaveValue("Europe/Paris");
});

test("provider account load hydrates the saved language into the interface", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route(/\/api\/settings\/provider$/, (route) =>
    json(route, { ...baseSettings, language: "de" }),
  );

  await page.goto("/dashboard/settings");

  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem("ga_language")))
    .toBe("de");

  await page.getByRole("button", { name: /sprache & region/i }).click();
  await expect(page.getByLabel(/oberflächensprache/i)).toHaveValue("de");
});

test("an explicit stored language is not overridden by a different saved setting", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.addInitScript(() => {
    window.localStorage.setItem("ga_language", "en");
  });
  await page.route(/\/api\/settings\/provider$/, (route) =>
    json(route, { ...baseSettings, language: "de" }),
  );

  await page.goto("/dashboard/settings");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem("ga_language")))
    .toBe("en");
});

test("profile labels the business email separately from the login email", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route(/\/api\/settings\/provider$/, (route) =>
    json(route, baseSettings),
  );
  await page.route(/\/api\/serviceProvider\/me\/profile$/, (route) =>
    json(
      route,
      providerBusinessProfile({ email: "studio@provider.example" }),
    ),
  );

  await page.goto("/dashboard/settings");
  await expect(
    page.getByText("Login email", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("provider@example.com").first()).toBeVisible();
  await expect(page.getByText(/cannot be edited here/i)).toBeVisible();
  await expect(page.getByLabel(/^login email$/i)).toHaveCount(0);
  await expect(page.getByText("studio@provider.example")).toHaveCount(0);

  await page.goto("/dashboard/profile");
  await expect(page.getByText("studio@provider.example").first()).toBeVisible();
  await expect(page.getByText("provider@example.com")).toHaveCount(0);
  await expect(page.getByText("Business email", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: /edit profile/i }).click();
  const dialog = page.getByRole("dialog");
  const businessEmail = dialog.getByLabel(/^business email/i);
  await expect(businessEmail).toHaveValue("studio@provider.example");
  await expect(
    dialog.getByText(/separate from the email you sign in with/i),
  ).toBeVisible();

  await businessEmail.fill("not-an-email");
  await dialog.getByRole("button", { name: /save changes/i }).click();
  await expect(
    dialog.getByText("Enter a valid business email address."),
  ).toBeVisible();

  await page.setViewportSize({ width: 320, height: 800 });
  await expectNoHorizontalScroll(page);
});
