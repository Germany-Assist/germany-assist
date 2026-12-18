import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  event,
} from "./support/mocks.js";

test.use({ timezoneId: "America/New_York" });

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const clone = (value) => JSON.parse(JSON.stringify(value));

// A session inside the join window (starts in ~2h) relative to the real clock.
// The ISO eventStartAt/eventEndAt fields drive isLiveSoon, so day boundaries
// do not matter here.
const liveEvent = (overrides = {}) => {
  const start = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    ...clone(event),
    id: "evt_live",
    title: "Live Soon Session",
    eventDate: start.toISOString().slice(0, 10),
    startTime: start.toISOString().slice(11, 16),
    endTime: end.toISOString().slice(11, 16),
    eventStartAt: start.toISOString(),
    eventEndAt: end.toISOString(),
    registrationDeadline: start.toISOString().slice(0, 10),
    status: "active",
    ...overrides,
  };
};

const stubWindowOpen = async (page) => {
  await page.addInitScript(() => {
    window.__openedUrls = [];
    window.open = (url) => {
      window.__openedUrls.push(String(url));
      return null;
    };
  });
};

const confirmedRegistrationRoute = (page, live) =>
  page.route("**/api/events/client/registrations**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (
      url.pathname === "/api/events/client/registrations" &&
      request.method() === "GET"
    ) {
      return json(route, {
        data: [
          {
            id: "reg_live",
            status: "confirmed",
            profession: "Student",
            createdAt: "2026-12-01T10:00:00.000Z",
            confirmationSentAt: "2026-12-01T10:01:00.000Z",
            event: live,
          },
        ],
      });
    }
    return route.fallback();
  });

test("client dashboard offers Join session on the next session card and registration rows", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await stubWindowOpen(page);
  const live = liveEvent();
  await confirmedRegistrationRoute(page, live);
  await page.route("**/api/events/evt_live/join", async (route) =>
    json(route, { url: "https://meet.example.com/live-room" }),
  );

  await page.goto("/dashboard/events?tab=registrations");

  const joinButtons = page.getByRole("button", { name: /join session/i });
  // Next session card + registration row both offer the action.
  await expect(joinButtons.first()).toBeVisible();
  await expect(joinButtons.nth(1)).toBeVisible();

  await joinButtons.first().click();
  await expect
    .poll(() => page.evaluate(() => window.__openedUrls))
    .toContain("https://meet.example.com/live-room");
  await expectNoHorizontalScroll(page);
});

test("client dashboard shows the join-window note instead of the button before the window", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  const soon = liveEvent({
    id: "evt_soon",
    title: "Later Session",
    eventStartAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    eventEndAt: new Date(Date.now() + 73 * 60 * 60 * 1000).toISOString(),
  });
  await confirmedRegistrationRoute(page, soon);

  await page.goto("/dashboard/events?tab=registrations");
  await expect(
    page.getByText(/join link available 24h before start/i).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /join session/i }),
  ).not.toBeVisible();
});

test("public event detail shows social proof, registered state, join action and the calendar dropdown", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await stubWindowOpen(page);
  const live = liveEvent({ registeredCount: 23, capacity: 60, spotsLeft: 37 });
  await page.route("**/api/events/evt_live", async (route) => {
    if (route.request().method() === "GET") {
      const { eventLink, ...publicEvent } = live;
      return json(route, publicEvent);
    }
    return route.fallback();
  });
  await confirmedRegistrationRoute(page, live);
  await page.route("**/api/events/evt_live/join", async (route) =>
    json(route, { url: "https://meet.example.com/live-room" }),
  );

  await page.goto("/events/evt_live");
  await expect(
    page.getByRole("heading", { name: "Live Soon Session" }),
  ).toBeVisible();

  // Anonymised social proof (count only, no attendee identities).
  await expect(page.getByText("23 registered")).toBeVisible();

  // Confirmed registrant: Registered state + Join session in the aside.
  await expect(page.getByText("Registered", { exact: true }).first()).toBeVisible();
  const joinButton = page.getByRole("button", { name: /join session/i }).first();
  await expect(joinButton).toBeVisible();
  await joinButton.click();
  await expect
    .poll(() => page.evaluate(() => window.__openedUrls))
    .toContain("https://meet.example.com/live-room");

  // Add to calendar dropdown: .ics + Google + Outlook.
  await page.getByRole("button", { name: /add to calendar/i }).first().click();
  await expect(
    page.getByRole("menuitem", { name: /calendar file/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: /google calendar/i }),
  ).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /outlook/i })).toBeVisible();
  await page.keyboard.press("Escape");

  // Sticky mobile action bar keeps the join action reachable at 390px.
  await page.setViewportSize({ width: 390, height: 844 });
  const stickyBar = page.locator("div.fixed.bottom-0");
  await expect(
    stickyBar.getByRole("button", { name: /join session/i }),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("public events page paginates with Load more", async ({ page }) => {
  await installApiMocks(page);
  const all = Array.from({ length: 15 }, (_, index) => ({
    ...clone(event),
    id: `evt_page_${index + 1}`,
    title: `Session ${index + 1}`,
  }));
  await page.route("**/api/events**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname !== "/api/events" || request.method() !== "GET") {
      return route.fallback();
    }
    if (url.searchParams.get("past") === "true") {
      return json(route, {
        data: [],
        meta: { page: 1, limit: 12, total: 0, totalPages: 1 },
      });
    }
    const pageNumber = Math.max(Number(url.searchParams.get("page") || 1), 1);
    const limit = Number(url.searchParams.get("limit") || 12);
    const total = all.length;
    return json(route, {
      data: all.slice((pageNumber - 1) * limit, pageNumber * limit),
      meta: {
        page: pageNumber,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  });

  await page.goto("/events");
  await expect(
    page.getByRole("heading", { name: "Session 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Session 12", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Session 13", exact: true }),
  ).not.toBeVisible();

  await page.getByRole("button", { name: /load more/i }).click();
  await expect(
    page.getByRole("heading", { name: "Session 13", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Session 15", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /load more/i }),
  ).not.toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("provider cards expose a fill-rate bar plus copy link and create similar in the overflow menu", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/events");

  await expect(page.getByRole("progressbar").first()).toBeVisible();

  const ownCard = page.locator(".ga-card", {
    hasText: "Provider Career Clinic",
  });
  await ownCard
    .getByRole("button", { name: /more actions: provider career clinic/i })
    .click();
  await expect(
    page.getByRole("menuitem", { name: /copy event link/i }),
  ).toBeVisible();

  await page.getByRole("menuitem", { name: /create similar/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // The create form opens pre-filled from the existing event.
  await expect(dialog.locator("input").first()).toHaveValue(
    "Provider Career Clinic",
  );
  await expectNoHorizontalScroll(page);
});

test("registrations panel shows confirmation and reminder mail status", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/events");

  const ownCard = page.locator(".ga-card", {
    hasText: "Provider Career Clinic",
  });
  await ownCard.getByRole("button", { name: "Details" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: /registrations/i }).click();
  await expect(dialog.getByText(/confirmation sent/i).first()).toBeVisible();
  await expect(dialog.getByText(/reminder 24h sent/i).first()).toBeVisible();
});

test("admin events shows the summary strip, fill-rate bars and bulk export", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  await page.goto("/dashboard/events");

  const strip = page.getByTestId("admin-events-summary-strip");
  await expect(strip).toBeVisible();
  await expect(strip).toContainText("Upcoming:");
  await expect(strip).toContainText("Registrations:");
  await expect(strip).toContainText("Average fill rate:");
  await expect(strip).toContainText("Recordings pending:");

  await expect(page.getByRole("progressbar").first()).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: /export all registrations/i })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("event-registrations-all.csv");
  await expectNoHorizontalScroll(page);
});
