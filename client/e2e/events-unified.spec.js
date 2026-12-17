import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  event,
  pastRecordingEvent,
  providerOwnedEvent,
} from "./support/mocks.js";

test.use({ timezoneId: "America/New_York" });

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const clone = (value) => JSON.parse(JSON.stringify(value));
const NOW_ISO = "2026-12-15T10:00:00.000Z";

const makeEvent = (overrides = {}) => ({
  id: "evt_a1",
  title: "Blue Card Live Q&A",
  description:
    "A free live session walking through the Blue Card process, required documents and common questions from international candidates preparing to move to Germany.",
  thumbnail: null,
  eventDate: "2027-01-20",
  startTime: "18:00",
  endTime: "19:00",
  timezone: "Europe/Berlin",
  registrationDeadline: "2027-01-18",
  eventLink: "https://meet.example.com/room",
  capacity: 100,
  registeredCount: 12,
  spotsLeft: 88,
  registrationOpen: true,
  registrationClosedReason: null,
  status: "active",
  hostName: "Germany Assist",
  host: {
    id: null,
    name: "Germany Assist",
    image: null,
    isVerified: true,
    type: "platform",
  },
  recordingUrl: null,
  recordingPublishedAt: null,
  recordingAvailable: false,
  notes: "Bring your questions.",
  ...overrides,
});

test("public events are truthful, normalize the platform host, and keep date-only calendar dates", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("ga_language", "en");
  });
  await installApiMocks(page, { role: "guest" });
  const searchQueries = [];
  await page.route("**/api/events**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/api/events" || route.request().method() !== "GET") {
      return route.fallback();
    }
    if (url.searchParams.get("search")) {
      searchQueries.push(url.searchParams.get("search"));
    }
    const withTypo = {
      ...clone(event),
      hostName: "Germany Assists",
      host: { ...clone(event).host, name: "Germany Assists" },
    };
    return json(route, {
      data: url.searchParams.get("past") === "true" ? [clone(pastRecordingEvent)] : [withTypo],
    });
  });

  await page.goto("/events");
  await expect(page.getByText("Blue Card Q&A").first()).toBeVisible();
  await expect(page.getByText("Hosted by Germany Assist").first()).toBeVisible();
  await expect(page.getByText("Germany Assists")).toHaveCount(0);
  await expect(page.getByText("20 Jan 2027").first()).toBeVisible();
  await expect(page.getByText(/^Recorded$/i)).toHaveCount(0);
  await expect(page.getByText(/^Always recorded$/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^blue card q&a$/i })).toHaveAttribute(
    "href",
    "/events/evt_1",
  );
  await expectNoHorizontalScroll(page);

  await page.getByRole("button", { name: /past sessions/i }).click();
  await expect(page.getByText("Anmeldung Workshop Recording")).toBeVisible();
  const watch = page.getByRole("link", { name: /watch recording/i }).first();
  await expect(watch).toHaveAttribute(
    "href",
    "https://example.com/recordings/anmeldung.mp4",
  );
  await expect(page.getByText("Recording pending")).toHaveCount(0);

  await page.getByLabel(/search events/i).fill("visa");
  await expect
    .poll(() => searchQueries.includes("visa"))
    .toBe(true);
});

test("date-only dates render the same calendar day in German and Arabic locales", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.route("**/api/events**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/api/events" || route.request().method() !== "GET") {
      return route.fallback();
    }
    return json(route, {
      data: url.searchParams.get("past") === "true" ? [] : [clone(event)],
    });
  });
  for (const language of ["de", "ar"]) {
    await page.addInitScript((lang) => {
      window.localStorage.setItem("ga_language", lang);
    }, language);
    await page.goto("/events");
    await page.waitForLoadState("networkidle");
    const expected = new Intl.DateTimeFormat(
      language === "de" ? "de-DE" : "ar-DE",
      { day: "2-digit", month: "short", year: "numeric" },
    ).format(new Date(2027, 0, 20));
    const body = await page.locator("body").innerText();
    expect(body).toContain("2027");
    expect(body).not.toContain(
      new Intl.DateTimeFormat(language === "de" ? "de-DE" : "ar-DE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(2027, 0, 19)),
    );
    expect(body.replace(/\s+/g, " ")).toContain(
      expected.replace(/\s+/g, " ").trim(),
    );
  }
});

test("public event detail supports direct links, recordings, calendar, share fallback and 404", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.addInitScript(() => {
    try {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: undefined,
      });
    } catch {
      // ignore
    }
  });

  await page.goto("/events/evt_recorded");
  await expect(
    page.getByRole("heading", { level: 1, name: "Anmeldung Workshop Recording" }),
  ).toBeVisible();
  await expect(page.getByText("Recording available").first()).toBeVisible();
  await expect(page.getByText("10 Nov 2026").first()).toBeVisible();
  await expect(
    page.getByRole("link", { name: /watch recording/i }).first(),
  ).toHaveAttribute("href", "https://example.com/recordings/anmeldung.mp4");
  const calendar = page.getByRole("link", { name: /add to calendar/i }).first();
  await expect(calendar).toHaveAttribute(
    "href",
    "/api/events/evt_recorded/calendar.ics",
  );
  await expect(page.getByText(/Contact details and links are hidden automatically/i)).toBeVisible();
  await page.getByRole("button", { name: /share event/i }).click();
  await expect(page.getByText(/Link copied|Shared/i).first()).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.goto("/events/evt_missing");
  await expect(
    page.getByRole("heading", { level: 1, name: /this session isn’t available/i }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /back to events/i })).toBeVisible();
});

test("admin events search, server counts, pagination, confirmation and timezone preservation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  const listRequests = [];
  let patchPayload = null;
  let putPayload = null;
  const tokyoEvent = makeEvent({
    id: "evt_tz",
    title: "Tokyo session",
    timezone: "Asia/Tokyo",
    eventDate: "2027-02-20",
  });

  await page.route("**/api/events/admin**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (path === "/api/events/admin" && request.method() === "GET") {
      const params = Object.fromEntries(url.searchParams);
      listRequests.push(params);
      const pageNumber = Number(params.page || 1);
      const limit = Number(params.limit || 20);
      const search = params.search || "";
      const rows = search
        ? [makeEvent({ id: "evt_search", title: "Visa search result" })]
        : pageNumber === 2
          ? [makeEvent({ id: "evt_p2", title: "Second page session" })]
          : [tokyoEvent];
      return json(route, {
        data: rows,
        stats: { active: 30, completed: 10, totalRegistrations: 500 },
        meta: {
          page: pageNumber,
          limit,
          total: 45,
          totalPages: 3,
          counts: { all: 45, active: 30, completed: 10, cancelled: 3, archived: 2 },
        },
      });
    }
    if (path === "/api/events/admin/evt_tz" && request.method() === "PUT") {
      putPayload = request.postDataJSON();
      return json(route, { ...tokyoEvent, ...putPayload });
    }
    if (
      path === "/api/events/admin/evt_tz/status" &&
      request.method() === "PATCH"
    ) {
      patchPayload = request.postDataJSON();
      return json(route, {
        ...tokyoEvent,
        status: "cancelled",
        registrationOpen: false,
      });
    }
    if (
      /\/registrations$/.test(path) &&
      request.method() === "GET"
    ) {
      return json(route, {
        data: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
      });
    }
    if (/\/comments$/.test(path) && request.method() === "GET") {
      return json(route, {
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
      });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/events");
  await expect(page.getByText("Tokyo session")).toBeVisible();
  await expect(page.getByRole("button", { name: /all \(45\)/i })).toBeVisible();

  await page.getByLabel(/search events/i).fill("visa");
  await expect
    .poll(() => listRequests.some((params) => params.search === "visa"))
    .toBe(true);
  await expect(page.getByText("Visa search result")).toBeVisible();

  await page.getByLabel(/search events/i).fill("");
  await expect
    .poll(() =>
      listRequests.some(
        (params) => !params.search && Number(params.page || 1) === 1,
      ),
    )
    .toBe(true);
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect
    .poll(() => listRequests.some((params) => Number(params.page) === 2))
    .toBe(true);
  await expect(page.getByText("Second page session")).toBeVisible();

  await page.getByRole("button", { name: /^previous$/i }).click();
  await expect(page.getByText("Tokyo session")).toBeVisible();

  const tokyoRow = page
    .locator("tr, li")
    .filter({ hasText: "Tokyo session" })
    .first();
  await tokyoRow.getByRole("button", { name: /^edit$/i }).click();
  let dialog = page.getByRole("dialog");
  const timezone = dialog.getByLabel(/^timezone/i);
  await expect(timezone).toHaveValue("Asia/Tokyo");
  await expect(timezone.locator('option[value="Asia/Tokyo"]')).toHaveCount(1);
  await dialog.getByRole("button", { name: /^save/i }).click();
  await expect.poll(() => putPayload?.timezone).toBe("Asia/Tokyo");

  await tokyoRow.getByRole("button", { name: /^view$/i }).click();
  dialog = page.getByRole("dialog");
  expect(await page.evaluate(() => document.querySelectorAll("a button").length)).toBe(0);
  await dialog.getByRole("button", { name: /cancel event/i }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /^confirm$/i })).toBeVisible();
  expect(patchPayload).toBeNull();
  await dialog.getByRole("button", { name: /^confirm$/i }).click();
  await expect.poll(() => patchPayload?.action).toBe("cancel");
  await expect(page.getByText(/event marked cancelled/i).first()).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("provider events and past sessions share one navigation entry and one page", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const libraryParams = [];
  let failLibrary = false;
  await page.route("**/api/events/provider/mine**", async (route) => {
    const url = new URL(route.request().url());
    const params = Object.fromEntries(url.searchParams);
    if (params.past !== "true") return route.fallback();
    libraryParams.push(params);
    if (failLibrary) {
      return json(route, { message: "Library unavailable" }, 500);
    }
    const recorded = {
      ...clone(pastRecordingEvent),
      description: `Long description ${"for the library card ".repeat(40)}`,
    };
    const pending = {
      ...clone(pastRecordingEvent),
      id: "evt_pending",
      title: "Pending session",
      recordingUrl: null,
      recordingPublishedAt: null,
      recordingAvailable: false,
    };
    let rows = [recorded, pending];
    if (params.search) {
      rows = rows.filter((item) =>
        item.title.toLowerCase().includes(params.search.toLowerCase()),
      );
    }
    if (params.recorded === "true") rows = rows.filter((item) => item.recordingUrl);
    if (params.recorded === "false") rows = rows.filter((item) => !item.recordingUrl);
    return json(route, {
      data: rows,
      meta: { page: Number(params.page || 1), limit: 12, total: rows.length, totalPages: 1 },
    });
  });

  await page.goto("/dashboard/event-library");
  await expect(page).toHaveURL(/\/dashboard\/events\?view=library/);
  await expect(
    page.getByRole("heading", { name: /^past sessions$/i }).first(),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /event library/i })).toHaveCount(0);
  await expect(page.getByText("Anmeldung Workshop Recording")).toBeVisible();
  await expect(page.getByText(/Long description/).first()).toHaveClass(/line-clamp-2/);
  expect(await page.evaluate(() => document.querySelectorAll("a button").length)).toBe(0);

  await page.getByLabel(/search past sessions/i).fill("pending");
  await expect
    .poll(() => libraryParams.some((params) => params.search === "pending"))
    .toBe(true);
  await expect(page.getByText("Pending session")).toBeVisible();
  await expect(page.getByText(/^Recording pending$/)).toBeVisible();

  await page.getByLabel(/search past sessions/i).fill("");
  await page.getByRole("button", { name: /^recorded$/i }).click();
  await expect
    .poll(() => libraryParams.some((params) => params.recorded === "true"))
    .toBe(true);
  await page.getByRole("button", { name: /^your events$/i }).click();
  await expect
    .poll(() => libraryParams.some((params) => params.scope === "own"))
    .toBe(true);
  await page.getByRole("button", { name: /^platform$/i }).click();
  await expect
    .poll(() => libraryParams.some((params) => params.scope === "platform"))
    .toBe(true);

  failLibrary = true;
  await page.getByRole("button", { name: /^refresh$/i }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(
    page.getByText(/no sessions match these filters|no past sessions yet/i),
  ).toHaveCount(0);

  await page.getByRole("button", { name: /^events$/i }).first().click();
  await expect(page.getByText("Your events", { exact: true })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("provider events show time-aware status, scope filters and owner detail actions", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const paramsSeen = [];
  const near = {
    ...clone(providerOwnedEvent),
    id: "evt_near",
    title: "Near session",
    eventStartAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    eventEndAt: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    status: "active",
    recordingUrl: null,
    recordingPublishedAt: null,
    eventLink: "https://meet.example.com/near",
  };
  const far = {
    ...clone(providerOwnedEvent),
    id: "evt_far",
    title: "Far session",
    eventStartAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    eventEndAt: new Date(Date.now() + 73 * 60 * 60 * 1000).toISOString(),
    status: "active",
    recordingUrl: null,
    recordingPublishedAt: null,
    eventLink: "https://meet.example.com/far",
  };
  const archived = {
    ...clone(providerOwnedEvent),
    id: "evt_old",
    title: "Archived old session",
    status: "archived",
    eventDate: "2026-01-01",
    recordingUrl: null,
    recordingPublishedAt: null,
    eventLink: "https://meet.example.com/old",
  };
  const stats = {
    active: 2,
    completed: 0,
    totalRegistrations: 24,
    own: { active: 2, completed: 0, totalRegistrations: 24, total: 3 },
    platform: { active: 0, completed: 0, totalRegistrations: 0, total: 3 },
  };
  const counts = { all: 3, active: 2, completed: 0, cancelled: 0, archived: 1 };

  await page.route("**/api/events/provider/mine**", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("past") === "true") return route.fallback();
    paramsSeen.push(Object.fromEntries(url.searchParams));
    return json(route, {
      data: [near, far, archived],
      stats,
      meta: { page: 1, limit: 12, total: 3, totalPages: 1, counts },
    });
  });

  await page.goto("/dashboard/events");
  await expect(page.getByText("Near session")).toBeVisible();
  const nearCard = page.locator(".ga-card").filter({ hasText: "Near session" });
  const farCard = page.locator(".ga-card").filter({ hasText: "Far session" });
  const archivedCard = page
    .locator(".ga-card")
    .filter({ hasText: "Archived old session" });
  await expect(nearCard.getByText("Live soon")).toBeVisible();
  await expect(farCard.getByText("Live soon")).toHaveCount(0);
  await expect(farCard.getByText("Upcoming")).toBeVisible();
  await expect(archivedCard.getByText(/No recording yet/i)).toHaveCount(0);

  await page.getByLabel(/^show$/i).selectOption("own");
  await expect
    .poll(() => paramsSeen.some((params) => params.scope === "own"))
    .toBe(true);
  await page.getByLabel(/^show$/i).selectOption("platform");
  await expect
    .poll(() => paramsSeen.some((params) => params.scope === "platform"))
    .toBe(true);

  await page.getByRole("button", { name: /^details$/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("link", { name: /open join link/i }),
  ).toHaveAttribute("href", "https://meet.example.com/near");
  await expect(
    dialog.getByRole("link", { name: /view public page/i }),
  ).toHaveAttribute("href", "/events/evt_near");
  expect(await page.evaluate(() => document.querySelectorAll("a button").length)).toBe(0);
});

test("provider can manage registrants, export CSV and moderate comments from event details", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const owned = {
    ...clone(providerOwnedEvent),
    id: "evt_own",
    title: "Registrant Clinic",
    status: "active",
    eventLink: "https://meet.example.com/registrant",
    recordingUrl: null,
    recordingPublishedAt: null,
  };
  let registrations = [
    {
      id: "reg_1",
      eventId: "evt_own",
      name: "Carla Client",
      email: "client@example.com",
      profession: "Student",
      status: "confirmed",
      createdAt: NOW_ISO,
      confirmationSentAt: NOW_ISO,
    },
    {
      id: "reg_2",
      eventId: "evt_own",
      name: "Omar Haddad",
      email: "omar@example.com",
      profession: "Engineer",
      status: "confirmed",
      createdAt: NOW_ISO,
      confirmationSentAt: NOW_ISO,
    },
  ];
  let cancelAction = null;
  let exportCalled = false;
  let deletedComment = null;
  const registrationSearches = [];

  await page.route("**/api/events/provider/mine**", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("past") === "true") return route.fallback();
    return json(route, {
      data: [owned],
      stats: {
        active: 1,
        completed: 0,
        totalRegistrations: 2,
        own: { active: 1, completed: 0, totalRegistrations: 2, total: 1 },
        platform: { active: 0, completed: 0, totalRegistrations: 0, total: 0 },
      },
      meta: {
        page: 1,
        limit: 12,
        total: 1,
        totalPages: 1,
        counts: { all: 1, active: 1, completed: 0, cancelled: 0, archived: 0 },
      },
    });
  });
  await page.route(
    /\/api\/events\/provider\/evt_own\/registrations.*$/,
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === "GET" && url.pathname.endsWith("/export")) {
        exportCalled = true;
        return route.fulfill({
          status: 200,
          contentType: "text/csv; charset=utf-8",
          body: 'Name,Email\r\n"Carla Client","client@example.com"',
        });
      }
      if (request.method() === "GET") {
        const params = Object.fromEntries(url.searchParams);
        registrationSearches.push(params);
        let rows = registrations;
        if (params.search) {
          rows = rows.filter((row) =>
            `${row.name} ${row.email} ${row.profession}`
              .toLowerCase()
              .includes(params.search.toLowerCase()),
          );
        }
        if (params.status) rows = rows.filter((row) => row.status === params.status);
        return json(route, {
          data: rows,
          meta: { page: 1, limit: 10, total: rows.length, totalPages: 1 },
        });
      }
      if (request.method() === "PATCH") {
        const id = url.pathname.split("/").pop();
        cancelAction = request.postDataJSON();
        registrations = registrations.map((row) =>
          row.id === id ? { ...row, status: "cancelled" } : row,
        );
        return json(route, {
          ...registrations.find((row) => row.id === id),
        });
      }
      return route.fallback();
    },
  );
  await page.route(/\/api\/events\/evt_own\/comments/, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "GET") {
      return json(route, {
        data: [
          {
            id: "cmt_1",
            body: "Need help with the recording",
            createdAt: NOW_ISO,
            author: { id: "usr_other", name: "Carla Client" },
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      });
    }
    if (request.method() === "DELETE") {
      deletedComment = url.pathname;
      return json(route, { success: true });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /^details$/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Registrant Clinic").first()).toBeVisible();
  await dialog.getByRole("tab", { name: /registrations/i }).click();
  await expect(dialog.getByText("Carla Client").first()).toBeVisible();

  await dialog.getByLabel(/search registrations/i).fill("omar");
  await expect
    .poll(() => registrationSearches.some((params) => params.search === "omar"))
    .toBe(true);
  await expect(dialog.getByText("Omar Haddad").first()).toBeVisible();

  await dialog.getByLabel(/search registrations/i).fill("");
  await expect(dialog.getByText("Carla Client").first()).toBeVisible();
  await dialog
    .locator("tr, li")
    .filter({ hasText: "Carla Client" })
    .first()
    .getByRole("button", { name: /cancel registration/i })
    .click();
  await dialog.getByRole("button", { name: /confirm cancel/i }).click();
  await expect.poll(() => cancelAction?.action).toBe("cancel");
  await expect(dialog.getByText(/Registration cancelled/i).first()).toBeVisible();
  await expect(dialog.getByText("Cancelled").first()).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /restore registration/i }).first(),
  ).toBeVisible();

  await dialog.getByRole("button", { name: /export csv/i }).click();
  await expect.poll(() => exportCalled).toBe(true);
  await expect(dialog.getByText(/exported as CSV/i)).toBeVisible();

  await dialog.getByRole("tab", { name: /comments/i }).click();
  await expect(dialog.getByText("Need help with the recording")).toBeVisible();
  await dialog.getByRole("button", { name: /delete comment/i }).click();
  await dialog.getByRole("button", { name: /^delete$/i }).click();
  await expect.poll(() => deletedComment).toContain("cmt_1");
  await expect(dialog.getByText("Need help with the recording")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
});

test("client events hub has upcoming, my registrations and past recordings with self-cancel", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  const upcoming = makeEvent({
    id: "evt_client_up",
    title: "Client Upcoming",
    spotsLeft: 5,
    hostName: "Germany Assist",
  });
  const record = makeEvent({
    ...clone(pastRecordingEvent),
    id: "evt_client_rec",
    title: "Client Recorded Session",
  });
  const registeredEvent = makeEvent({
    id: "evt_reg",
    title: "Registered Session",
  });
  let registrationStatus = "confirmed";
  let cancelledId = null;

  await page.route("**/api/events**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/api/events" || route.request().method() !== "GET") {
      return route.fallback();
    }
    return json(route, {
      data:
        url.searchParams.get("past") === "true" ? [record] : [upcoming],
    });
  });
  await page.route("**/api/events/client/registrations**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === "/api/events/client/registrations" && request.method() === "GET") {
      return json(route, {
        data: [
          {
            id: "reg_1",
            status: registrationStatus,
            profession: "Student",
            createdAt: NOW_ISO,
            confirmationSentAt: NOW_ISO,
            event: registeredEvent,
          },
        ],
      });
    }
    if (request.method() === "PATCH") {
      cancelledId = url.pathname.split("/").pop();
      registrationStatus = "cancelled";
      return json(route, { id: cancelledId, status: "cancelled" });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/events");
  await expect(page.getByText("Client Upcoming")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^client upcoming$/i }),
  ).toHaveAttribute("href", "/events/evt_client_up");
  await expect(page.getByText(/^Recorded$/i)).toHaveCount(0);

  await page.getByRole("button", { name: /my registrations/i }).click();
  await expect(
    page.getByRole("article").getByText("Registered Session"),
  ).toBeVisible();
  await page.getByRole("button", { name: /cancel registration/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/Cancel your registration/i)).toBeVisible();
  await dialog.getByRole("button", { name: /cancel registration/i }).click();
  await expect.poll(() => cancelledId).toBe("reg_1");
  await expect(page.getByText(/Registration cancelled/i).first()).toBeVisible();
  await expect(
    page.getByText("Registration cancelled", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /register again/i })).toBeVisible();

  await page.getByRole("button", { name: /past & recordings/i }).click();
  await expect(page.getByText("Client Recorded Session")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /watch recording/i }).first(),
  ).toHaveAttribute("href", "https://example.com/recordings/anmeldung.mp4");
  await expectNoHorizontalScroll(page);

  await page.goto("/events");
  await expect(page.getByRole("link", { name: /^my events$/i })).toHaveAttribute(
    "href",
    "/dashboard/events",
  );
  await expect(page.getByText(/Create a free account/i)).toHaveCount(0);
});

test("duplicate registration returns the same generic confirmation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.route("**/api/events/evt_1/register", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return json(route, {
      success: true,
      email: "carla@example.com",
    });
  });

  await page.goto("/events");
  await page.getByRole("button", { name: /^register free$/i }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/full name/i).fill("Carla Client");
  await dialog.getByLabel(/profession/i).fill("Student");
  await dialog.getByLabel(/email/i).fill("carla@example.com");
  await dialog.getByRole("button", { name: /^register free$/i }).click();

  await expect(dialog.getByText(/Registration confirmed/i)).toBeVisible();
  await expect(
    dialog.getByText(/The session join link is sent by email after registration/i),
  ).toBeVisible();
  await expect(dialog.getByText(/already registered/i)).toHaveCount(0);
  await expect(dialog.getByText(/Google Meet/i)).toHaveCount(0);
});

test("provider event form submits start/end time and timezone and keeps date min on create", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  let payload = null;
  await page.route("**/api/events/provider", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    payload = route.request().postDataJSON();
    return json(route, { id: "evt_new", ...payload, status: "active" }, 201);
  });
  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /create event/i }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^title/i).fill("Timezone aware session");
  await dialog
    .getByLabel(/^description/i)
    .fill(
      "A detailed description that is definitely longer than one hundred characters so the server validation accepts this event without any issue at all.",
    );
  await dialog.getByLabel(/^event date/i).fill("2027-05-20");
  await dialog.getByLabel(/^start time/i).fill("09:30");
  await dialog.getByLabel(/^end time/i).fill("11:00");
  await dialog.getByLabel(/^timezone/i).selectOption("Asia/Tokyo");
  await dialog.getByLabel(/^registration deadline/i).fill("2027-05-18");
  await dialog.getByLabel(/^capacity/i).fill("30");
  await dialog.getByLabel(/^join link/i).fill("https://meet.example.com/tokyo");
  const minDate = await dialog.getByLabel(/^event date/i).getAttribute("min");
  expect(minDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await dialog.getByRole("button", { name: /publish event/i }).click();
  await expect.poll(() => payload?.timezone).toBe("Asia/Tokyo");
  expect(payload.startTime).toBe("09:30");
  expect(payload.endTime).toBe("11:00");
});
