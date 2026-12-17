import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  event as baseEvent,
  providerOwnedEvent,
  pastRecordingEvent,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
const clone = (value) => JSON.parse(JSON.stringify(value));
const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const today = new Date().toISOString().slice(0, 10);
const platformHost = {
  id: null,
  name: "Germany Assist",
  image: null,
  isVerified: true,
  type: "platform",
};
const providerHost = {
  id: "prov_7",
  name: "Pia Provider",
  image: null,
  isVerified: true,
  type: "company",
};

const makePlatformEvent = (overrides = {}) => ({
  ...clone(baseEvent),
  ...overrides,
  hostName: "Germany Assist",
  host: clone(platformHost),
  canManage: false,
  isOwner: false,
});

const makeOwnedEvent = (overrides = {}) => ({
  ...clone(providerOwnedEvent),
  ...overrides,
  hostName: "Pia Provider",
  host: clone(providerHost),
  canManage: true,
  isOwner: true,
});

const makeProviderEvent = (overrides = {}) => ({
  ...clone(providerOwnedEvent),
  ...overrides,
  hostName: "Pia Provider",
  host: clone(providerHost),
  canManage: false,
  isOwner: false,
});

test("events role surfaces keep one heading and fit 320px", async ({
  browser,
}) => {
  const roles = ["client", "provider", "provider_rep", "admin", "super_admin"];
  for (const role of roles) {
    const context = await browser.newContext({
      viewport: { width: 320, height: 720 },
    });
    const page = await context.newPage();
    await installApiMocks(page, { role });
    await page.goto("/dashboard/events");
    await expect(
      page.getByRole("heading", { level: 1, name: /^events$/i }).first(),
      `${role} heading`,
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
    await context.close();
  }
});

test("client events uses URL tabs, next session, registration states, search and load more", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  const registeredEvent = makePlatformEvent({
    id: "evt_reg",
    title: "Registered Blue Card Clinic",
    eventDate: "2027-01-20",
    eventStartAt: "2027-01-20T17:00:00.000Z",
    eventEndAt: "2027-01-20T18:00:00.000Z",
  });
  const openEvent = makePlatformEvent({
    id: "evt_open",
    title: "Open Visa Session",
    eventDate: "2027-02-10",
    eventStartAt: "2027-02-10T17:00:00.000Z",
    eventEndAt: "2027-02-10T18:00:00.000Z",
  });
  const cancelledSeatEvent = makePlatformEvent({
    id: "evt_seat_cancelled",
    title: "Seat Cancelled Clinic",
    eventDate: "2027-03-10",
    eventStartAt: "2027-03-10T17:00:00.000Z",
    eventEndAt: "2027-03-10T18:00:00.000Z",
  });
  const cancelledHostEvent = makePlatformEvent({
    id: "evt_host_cancelled",
    title: "Cancelled Host Session",
    status: "cancelled",
    eventDate: "2027-03-15",
    eventStartAt: "2027-03-15T17:00:00.000Z",
    eventEndAt: "2027-03-15T18:00:00.000Z",
  });
  const completedHiddenEvent = makePlatformEvent({
    id: "evt_completed_hidden",
    title: "Completed Without Recording",
    status: "completed",
    recordingUrl: null,
    recordingAvailable: false,
    eventDate: "2026-11-10",
    eventStartAt: "2026-11-10T16:00:00.000Z",
    eventEndAt: "2026-11-10T17:00:00.000Z",
  });
  const secondPageEvent = makePlatformEvent({
    id: "evt_page_2",
    title: "Second Page Session",
    eventDate: "2027-04-10",
    eventStartAt: "2027-04-10T17:00:00.000Z",
    eventEndAt: "2027-04-10T18:00:00.000Z",
  });
  const searchEvent = makePlatformEvent({
    id: "evt_search",
    title: "Advanced Search Session",
    eventDate: "2027-05-10",
    eventStartAt: "2027-05-10T17:00:00.000Z",
    eventEndAt: "2027-05-10T18:00:00.000Z",
  });
  const listParams = [];
  let forceEmpty = false;

  await page.route("**/api/events**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname !== "/api/events" || request.method() !== "GET") {
      return route.fallback();
    }
    const params = Object.fromEntries(url.searchParams);
    listParams.push(params);
    if (params.past === "true") {
      return json(route, {
        data: [clone(pastRecordingEvent)],
        meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
      });
    }
    if (forceEmpty) {
      return json(route, {
        data: [],
        meta: { page: 1, limit: 12, total: 0, totalPages: 1 },
      });
    }
    if (params.search === "missing") {
      return json(route, {
        data: [],
        meta: { page: 1, limit: 12, total: 0, totalPages: 1 },
      });
    }
    if (params.search === "advanced") {
      return json(route, {
        data: [searchEvent],
        meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
      });
    }
    if (Number(params.page || 1) === 2) {
      return json(route, {
        data: [secondPageEvent],
        meta: { page: 2, limit: 12, total: 13, totalPages: 2 },
      });
    }
    return json(route, {
      data: [registeredEvent, openEvent],
      meta: { page: 1, limit: 12, total: 13, totalPages: 2 },
    });
  });

  await page.route("**/api/events/client/registrations**", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, {
      data: [
        {
          id: "reg_confirmed",
          status: "confirmed",
          createdAt: "2026-12-01T10:00:00.000Z",
          confirmationSentAt: "2026-12-01T10:01:00.000Z",
          event: registeredEvent,
        },
        {
          id: "reg_seat_cancelled",
          status: "cancelled",
          createdAt: "2026-12-02T10:00:00.000Z",
          event: cancelledSeatEvent,
        },
        {
          id: "reg_host_cancelled",
          status: "confirmed",
          createdAt: "2026-12-03T10:00:00.000Z",
          event: cancelledHostEvent,
        },
        {
          id: "reg_completed_hidden",
          status: "confirmed",
          createdAt: "2026-12-04T10:00:00.000Z",
          event: completedHiddenEvent,
        },
      ],
    });
  });

  await page.goto("/dashboard/events");
  const nextHeading = page.getByRole("heading", { name: /^next session$/i });
  await expect(nextHeading).toBeVisible();
  await expect(
    page.getByText("Registered Blue Card Clinic").first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /manage registration/i }),
  ).toBeVisible();

  const registeredCard = page
    .locator("article")
    .filter({ hasText: "Registered Blue Card Clinic" });
  await expect(registeredCard.getByText("Registered", { exact: true })).toBeVisible();
  await expect(
    registeredCard.getByRole("button", { name: /manage registration/i }),
  ).toBeVisible();
  await expect(
    registeredCard.getByRole("button", { name: /register free/i }),
  ).toHaveCount(0);

  await registeredCard
    .getByRole("button", { name: /manage registration/i })
    .click();
  await expect(page).toHaveURL(/tab=registrations/);
  await expect(
    page.getByRole("button", { name: /my registrations/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(
    page.getByRole("button", { name: /my registrations/i }),
  ).toHaveAttribute("aria-pressed", "true");

  const cancelledHostArticle = page
    .locator("article")
    .filter({ hasText: "Cancelled Host Session" });
  await expect(
    cancelledHostArticle.getByText("Event cancelled", { exact: true }),
  ).toBeVisible();
  await expect(
    cancelledHostArticle.getByText(/This session was cancelled/i),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Cancelled Host Session" }),
  ).toHaveCount(0);
  await expect(page.getByText("Cancelled", { exact: true })).toHaveCount(0);

  const seatCancelledArticle = page
    .locator("article")
    .filter({ hasText: "Seat Cancelled Clinic" });
  await expect(
    seatCancelledArticle.getByText("Registration cancelled", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    seatCancelledArticle.getByRole("button", { name: /register again/i }),
  ).toBeVisible();

  const completedHiddenArticle = page
    .locator("article")
    .filter({ hasText: "Completed Without Recording" });
  await expect(
    completedHiddenArticle.getByText("Confirmed", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Completed Without Recording" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: /^upcoming/i }).click();
  await expect(page).toHaveURL(/tab=upcoming/);
  await page.getByRole("button", { name: /^load more$/i }).click();
  await expect(page.getByText("Second Page Session")).toBeVisible();
  await expect
    .poll(() => listParams.some((params) => Number(params.page) === 2))
    .toBe(true);

  await page.getByLabel(/^search events$/i).fill("advanced");
  await expect(
    page
      .locator("article")
      .filter({ hasText: "Advanced Search Session" }),
  ).toBeVisible();
  await expect
    .poll(() => listParams.some((params) => params.search === "advanced"))
    .toBe(true);

  await page.getByLabel(/^search events$/i).fill("missing");
  await expect(
    page.getByText(/No events match your search/i),
  ).toBeVisible();

  await page.goto("/dashboard/events?tab=bogus");
  await expect(
    page.getByRole("button", { name: /^upcoming/i }),
  ).toHaveAttribute("aria-pressed", "true");

  forceEmpty = true;
  await page.goto("/dashboard/events");
  await expect(
    page.getByText(/New free sessions from Germany Assist and verified providers/i),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /browse past recordings/i })
    .click();
  await expect(page).toHaveURL(/tab=past/);
  await expect(page.getByText("Anmeldung Workshop Recording")).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("provider events hub uses labelled controls, truthful lifecycle copy and safe cancel confirmation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const paramsSeen = [];
  const platformPast = makePlatformEvent({
    id: "evt_platform_past",
    title: "Platform Past Clinic",
    status: "active",
    eventDate: "2026-11-10",
    eventStartAt: iso(now - 48 * 60 * 60 * 1000),
    eventEndAt: iso(now - 47 * 60 * 60 * 1000),
    recordingUrl: null,
    recordingAvailable: false,
    registrationOpen: false,
    registrationClosedReason: "deadline",
  });
  const ownedNear = makeOwnedEvent({
    id: "evt_near",
    title: "Near Owner Clinic",
    status: "active",
    eventDate: today,
    eventStartAt: iso(now + 2 * 60 * 60 * 1000),
    eventEndAt: iso(now + 3 * 60 * 60 * 1000),
    recordingUrl: null,
    recordingAvailable: false,
    registrationOpen: true,
    registrationClosedReason: null,
  });
  const ownedPast = makeOwnedEvent({
    id: "evt_owned_past",
    title: "Owner Past Clinic",
    status: "active",
    eventDate: "2026-11-10",
    eventStartAt: iso(now - 48 * 60 * 60 * 1000),
    eventEndAt: iso(now - 47 * 60 * 60 * 1000),
    recordingUrl: null,
    recordingAvailable: false,
  });

  await page.route("**/api/events/provider/mine**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== "GET") return route.fallback();
    const params = Object.fromEntries(url.searchParams);
    paramsSeen.push(params);
    if (params.past === "true") {
      return json(route, {
        data: [clone(pastRecordingEvent)],
        meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
      });
    }
    let rows = [platformPast, ownedNear, ownedPast];
    if (params.scope === "own") rows = rows.filter((item) => item.canManage);
    if (params.scope === "platform") rows = rows.filter((item) => !item.canManage);
    if (params.search) {
      const value = params.search.toLowerCase();
      rows = rows.filter((item) =>
        `${item.title} ${item.description} ${item.hostName}`
          .toLowerCase()
          .includes(value),
      );
    }
    return json(route, {
      data: rows,
      stats: {
        active: 3,
        completed: 0,
        totalRegistrations: 12,
        own: { active: 2, completed: 0, totalRegistrations: 12, total: 2 },
        platform: { active: 1, completed: 0, totalRegistrations: 0, total: 1 },
      },
      meta: {
        page: 1,
        limit: 12,
        total: rows.length,
        totalPages: 1,
        counts: { all: 3, active: 3, completed: 0, cancelled: 0, archived: 0 },
      },
    });
  });

  await page.goto("/dashboard/events");
  await expect(
    page.getByRole("link", { name: /event guide/i }),
  ).toHaveAttribute("href", "/dashboard/guide");
  await expect(page.getByText(/^View$/)).toBeVisible();
  await expect(page.getByText(/^Search$/)).toBeVisible();
  await expect(page.getByText(/^Show$/)).toBeVisible();
  await expect(page.getByText(/^Status$/)).toBeVisible();
  await expect(page.getByText("FREE", { exact: true })).toHaveCount(0);

  const platformCard = page
    .locator(".ga-card")
    .filter({ hasText: "Platform Past Clinic" });
  await expect(
    platformCard.getByText("Ended — needs completion", { exact: true }),
  ).toBeVisible();
  await expect(
    platformCard.getByText(
      "Recording pending — managed by Germany Assist.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    platformCard.getByText(/Add the recording URL from Edit/i),
  ).toHaveCount(0);
  await expect(
    platformCard.getByRole("button", { name: /registration closed/i }),
  ).toBeDisabled();

  const ownedPastCard = page
    .locator(".ga-card")
    .filter({ hasText: "Owner Past Clinic" });
  await expect(
    ownedPastCard.getByText(/This session has ended\. Mark it completed/i),
  ).toBeVisible();
  await expect(
    ownedPastCard.getByRole("button", { name: /^mark completed$/i }),
  ).toBeVisible();

  await page.getByLabel(/^show$/i).selectOption("platform");
  await expect
    .poll(() => paramsSeen.some((params) => params.scope === "platform"))
    .toBe(true);
  await page.getByLabel(/^show$/i).selectOption("all");
  await page.getByLabel(/^search$/i).fill("Near");
  await expect
    .poll(() => paramsSeen.some((params) => params.search === "Near"))
    .toBe(true);
  await page.getByLabel(/^search$/i).fill("");
  await page.getByLabel(/^status$/i).selectOption("active");
  await expect
    .poll(() => paramsSeen.some((params) => params.status === "active"))
    .toBe(true);

  const nearCard = page
    .locator(".ga-card")
    .filter({ hasText: "Near Owner Clinic" });
  const overflow = nearCard.getByRole("button", {
    name: /more actions: near owner clinic/i,
  });
  const overflowBox = await overflow.boundingBox();
  expect(overflowBox.width).toBeGreaterThanOrEqual(43.5);
  expect(overflowBox.height).toBeGreaterThanOrEqual(43.5);
  await overflow.click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page
    .getByRole("menuitem", { name: /cancel event/i })
    .click();
  let dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/Cancel Near Owner Clinic\?/i),
  ).toBeVisible();
  const confirmCancel = dialog.getByRole("button", {
    name: /^cancel event$/i,
  });
  await expect(confirmCancel).toHaveClass(/ga-btn-danger/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await platformCard
    .getByRole("button", { name: /^details$/i })
    .click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText("Managed by Germany Assist", { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByRole("button", { name: /^edit$/i })).toHaveCount(0);
  await expect(dialog.getByRole("tab", { name: /registrations/i })).toHaveCount(0);
  await expect(
    dialog.getByText(/Add the recording URL from Edit/i),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
});

test("provider representatives keep event management parity", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider_rep" });
  const owned = makeOwnedEvent({
    id: "evt_rep_owned",
    title: "Rep Managed Clinic",
    status: "active",
    eventDate: "2027-02-10",
    eventStartAt: "2027-02-10T17:00:00.000Z",
    eventEndAt: "2027-02-10T18:00:00.000Z",
  });
  await page.route("**/api/events/provider/mine**", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, {
      data: [owned],
      stats: {
        active: 1,
        completed: 0,
        totalRegistrations: 0,
        own: { active: 1, completed: 0, totalRegistrations: 0, total: 1 },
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
  await page.goto("/dashboard/events");
  await expect(
    page.getByRole("button", { name: /create event/i }).first(),
  ).toBeVisible();
  const card = page.locator(".ga-card").filter({ hasText: "Rep Managed Clinic" });
  await expect(
    card.getByRole("button", { name: /^edit$/i }),
  ).toBeVisible();
  await expect(
    card.getByRole("button", { name: /^mark completed$/i }),
  ).toBeVisible();
});

test("detail registrations support restore, 409 feedback, 44px targets and one scroll container", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const owned = makeOwnedEvent({
    id: "evt_restore",
    title: "Restore Clinic",
    status: "active",
    eventDate: "2027-02-10",
    eventStartAt: "2027-02-10T17:00:00.000Z",
    eventEndAt: "2027-02-10T18:00:00.000Z",
  });
  let rows = [
    {
      id: "reg_cancelled_ok",
      eventId: "evt_restore",
      name: "Carla Cancelled",
      email: "carla.cancelled@example.com",
      profession: "Student",
      status: "cancelled",
      createdAt: "2026-12-01T10:00:00.000Z",
      confirmationSentAt: null,
    },
    {
      id: "reg_cancelled_full",
      eventId: "evt_restore",
      name: "Full Case",
      email: "full.case@example.com",
      profession: "Engineer",
      status: "cancelled",
      createdAt: "2026-12-02T10:00:00.000Z",
      confirmationSentAt: null,
    },
    {
      id: "reg_confirmed",
      eventId: "evt_restore",
      name: "Omar Confirmed",
      email: "omar@example.com",
      profession: "Designer",
      status: "confirmed",
      createdAt: "2026-12-03T10:00:00.000Z",
      confirmationSentAt: "2026-12-03T10:01:00.000Z",
    },
  ];
  const patchActions = [];

  await page.route("**/api/events/provider/mine**", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, {
      data: [owned],
      stats: {
        active: 1,
        completed: 0,
        totalRegistrations: rows.filter((row) => row.status === "confirmed").length,
        own: { active: 1, completed: 0, totalRegistrations: 1, total: 1 },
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
    /\/api\/events\/provider\/evt_restore\/registrations.*$/,
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === "GET") {
        if (url.pathname.endsWith("/export")) {
          return route.fulfill({
            status: 200,
            contentType: "text/csv",
            body: "Name,Email\n",
          });
        }
        const search = (url.searchParams.get("search") || "").toLowerCase();
        const status = url.searchParams.get("status");
        const filtered = rows.filter((row) => {
          if (status && status !== "all" && row.status !== status) return false;
          if (!search) return true;
          return `${row.name} ${row.email} ${row.profession}`
            .toLowerCase()
            .includes(search);
        });
        return json(route, {
          data: filtered,
          meta: {
            page: 1,
            limit: 10,
            total: filtered.length,
            totalPages: 1,
          },
        });
      }
      if (request.method() === "PATCH") {
        const payload = request.postDataJSON() || {};
        const id = url.pathname.split("/").pop();
        patchActions.push({ id, action: payload.action });
        if (id === "reg_cancelled_full" && payload.action === "restore") {
          return json(route, { message: "This event is full" }, 409);
        }
        const row = rows.find((item) => item.id === id);
        if (row && payload.action === "restore") {
          row.status = "confirmed";
          row.confirmationSentAt = "2026-12-05T10:00:00.000Z";
        }
        return json(route, row);
      }
      return route.fallback();
    },
  );
  await page.route(/\/api\/events\/evt_restore\/comments/, async (route) => {
    if (route.request().method() === "GET") {
      return json(route, {
        data: [
          {
            id: "cmt_1",
            body: "Will this be recorded?",
            createdAt: "2026-12-03T10:00:00.000Z",
            author: { id: 99, name: "Sam Attendee" },
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/events");
  await page
    .getByRole("button", { name: /^details$/i })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  const overviewTab = dialog.getByRole("tab", { name: /overview/i });
  await expect(overviewTab).toHaveAttribute("aria-selected", "true");
  await overviewTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    dialog.getByRole("tab", { name: /registrations/i }),
  ).toHaveAttribute("aria-selected", "true");
  const registrationsTab = dialog.getByRole("tab", {
    name: /registrations/i,
  });
  await registrationsTab.click();

  const searchInput = dialog.getByLabel(/search registrations/i);
  const searchBox = await searchInput.boundingBox();
  expect(searchBox.height).toBeGreaterThanOrEqual(43.5);
  const filterButtons = dialog.getByRole("group", {
    name: /registration status/i,
  });
  for (const label of [/^all$/i, /^confirmed$/i, /^cancelled$/i]) {
    const box = await filterButtons
      .getByRole("button", { name: label })
      .boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(43.5);
  }

  const mobile = (page.viewportSize()?.width || 1440) < 640;
  const carlaRow = dialog
    .locator("tr, li")
    .filter({ hasText: "Carla Cancelled" })
    .first();
  if (mobile) {
    await expect(dialog.locator("table")).toHaveCount(0);
    await expect(carlaRow).toBeVisible();
  } else {
    await expect(dialog.locator("table caption")).toHaveText(
      "Event registrations",
    );
    await expect(dialog.locator('th[scope="col"]').first()).toBeVisible();
  }
  const restoreButton = carlaRow.getByRole("button", {
    name: /restore registration/i,
  });
  const restoreBox = await restoreButton.boundingBox();
  expect(restoreBox.height).toBeGreaterThanOrEqual(43.5);
  await restoreButton.click();
  await expect(
    carlaRow.getByText(/Restore Carla Cancelled's seat\?/i),
  ).toBeVisible();
  const confirmRestore = carlaRow.getByRole("button", {
    name: /confirm restore/i,
  });
  const confirmBox = await confirmRestore.boundingBox();
  expect(confirmBox.height).toBeGreaterThanOrEqual(43.5);
  await confirmRestore.click();
  await expect
    .poll(() => patchActions.some((item) => item.action === "restore"))
    .toBe(true);
  await expect(
    dialog.getByText(/Registration restored and the seat is reserved again/i),
  ).toBeVisible();
  await expect(
    carlaRow.getByText("Confirmed", { exact: true }),
  ).toBeVisible();

  const fullRow = dialog
    .locator("tr, li")
    .filter({ hasText: "Full Case" })
    .first();
  await fullRow
    .getByRole("button", { name: /restore registration/i })
    .click();
  await fullRow
    .getByRole("button", { name: /confirm restore/i })
    .click();
  await expect(dialog.getByText(/This event is full/i)).toBeVisible();
  await expect(
    fullRow.getByRole("button", { name: /restore registration/i }),
  ).toBeVisible();

  const scrollable = await dialog.evaluate((element) => {
    return Array.from(element.querySelectorAll("*"))
      .filter((node) => !node.classList.contains("ga-modal-body"))
      .filter((node) => {
        const style = getComputedStyle(node);
        return (
          /(auto|scroll)/.test(style.overflowY) &&
          node.scrollHeight > node.clientHeight + 1
        );
      })
      .map((node) => `${node.tagName}.${node.className}`);
  });
  expect(scrollable).toEqual([]);

  await dialog.getByRole("tab", { name: /comments/i }).click();
  const commentList = dialog.locator("ul").filter({ hasText: "Will this be recorded?" });
  const commentOverflow = await commentList.evaluate(
    (element) => getComputedStyle(element).overflowY,
  );
  expect(["auto", "scroll"]).not.toContain(commentOverflow);
  const deleteButton = dialog.getByRole("button", {
    name: /delete comment/i,
  });
  const deleteBox = await deleteButton.boundingBox();
  expect(deleteBox.width).toBeGreaterThanOrEqual(43.5);
  expect(deleteBox.height).toBeGreaterThanOrEqual(43.5);
});

test("admin events shows truthful tiles, host filter/search, quick filters and desktop table semantics", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  const paramsSeen = [];
  const platformOpen = makePlatformEvent({
    id: "evt_admin_platform",
    title: "Platform Open Clinic",
    status: "active",
    eventDate: "2027-01-20",
    eventStartAt: "2027-01-20T17:00:00.000Z",
    eventEndAt: "2027-01-20T18:00:00.000Z",
    registeredCount: 10,
    capacity: 40,
    recordingUrl: null,
  });
  const providerHosted = makeProviderEvent({
    id: "evt_admin_provider",
    title: "Pia Provider Clinic",
    status: "active",
    eventDate: "2027-01-25",
    eventStartAt: "2027-01-25T17:00:00.000Z",
    eventEndAt: "2027-01-25T18:00:00.000Z",
    registeredCount: 20,
    capacity: 40,
    recordingUrl: null,
  });
  const missingRecording = makePlatformEvent({
    id: "evt_admin_missing",
    title: "Missing Recording Session",
    status: "completed",
    eventDate: "2026-11-10",
    eventStartAt: "2026-11-10T16:00:00.000Z",
    eventEndAt: "2026-11-10T17:00:00.000Z",
    registeredCount: 12,
    capacity: 60,
    recordingUrl: null,
  });
  const archived = makePlatformEvent({
    id: "evt_admin_archived",
    title: "Archived Session",
    status: "archived",
    eventDate: "2026-09-10",
    eventStartAt: "2026-09-10T16:00:00.000Z",
    eventEndAt: "2026-09-10T17:00:00.000Z",
    recordingUrl: "https://example.com/recording.mp4",
  });
  const allRows = [platformOpen, providerHosted, missingRecording, archived];

  await page.route("**/api/events/admin**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== "GET") return route.fallback();
    if (/\/registrations|\/comments/.test(url.pathname)) {
      return route.fallback();
    }
    const params = Object.fromEntries(url.searchParams);
    paramsSeen.push(params);
    let rows = allRows;
    if (params.host === "platform") {
      rows = rows.filter((item) => item.hostName === "Germany Assist");
    }
    if (params.host === "provider") {
      rows = rows.filter((item) => item.hostName !== "Germany Assist");
    }
    if (params.when === "upcoming") {
      rows = rows.filter((item) => item.eventDate >= today);
    }
    if (params.when === "past") {
      rows = rows.filter((item) => item.eventDate < today);
    }
    if (params.needsAttention === "true") {
      rows = rows.filter(
        (item) =>
          (item.status === "active" && item.eventDate < today) ||
          (item.status === "completed" && !item.recordingUrl),
      );
    }
    if (params.search) {
      const value = params.search.toLowerCase();
      rows = rows.filter((item) =>
        `${item.title} ${item.description} ${item.hostName}`
          .toLowerCase()
          .includes(value),
      );
    }
    return json(route, {
      data: rows,
      stats: {
        active: 2,
        open: 1,
        completed: 1,
        needsAttention: 2,
        totalRegistrations: 77,
      },
      meta: {
        page: 1,
        limit: 20,
        total: rows.length,
        totalPages: 1,
        counts: { all: 4, active: 2, completed: 1, cancelled: 0, archived: 1 },
      },
    });
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboard/events");
  await expect(
    page.getByRole("link", { name: /events guide/i }),
  ).toHaveAttribute("href", "/dashboard/documentation");
  await expect(page.getByText("Events: 4")).toBeVisible();
  await expect(page.getByText(/event\(s\)/i)).toHaveCount(0);

  const activeTile = page
    .locator(".ga-card")
    .filter({ hasText: "Active events" });
  await expect(activeTile.getByText("1", { exact: true })).toBeVisible();
  const seatsTile = page
    .locator(".ga-card")
    .filter({ hasText: "Confirmed seats" });
  await expect(seatsTile.getByText("77", { exact: true })).toBeVisible();
  const attentionTile = page
    .locator("button.ga-card")
    .filter({ hasText: "Needs attention" });
  await expect(attentionTile.getByText("2", { exact: true })).toBeVisible();

  await page.getByLabel(/^host$/i).selectOption("provider");
  await expect
    .poll(() => paramsSeen.some((params) => params.host === "provider"))
    .toBe(true);
  await page.getByLabel(/^host$/i).selectOption("all");
  await page.getByLabel(/^search events$/i).fill("Pia");
  await expect
    .poll(() => paramsSeen.some((params) => params.search === "Pia"))
    .toBe(true);
  await expect(page.getByText("Pia Provider Clinic")).toBeVisible();
  await page.getByLabel(/^search events$/i).fill("");
  await expect(page.getByText("Platform Open Clinic")).toBeVisible();

  await attentionTile.click();
  await expect
    .poll(() => paramsSeen.some((params) => params.needsAttention === "true"))
    .toBe(true);
  await expect(page.getByText("Missing Recording Session")).toBeVisible();
  const quickFilters = page.getByRole("group", { name: /quick filters/i });
  await quickFilters.getByRole("button", { name: /^upcoming$/i }).click();
  await expect
    .poll(() =>
      paramsSeen.some(
        (params) =>
          params.when === "upcoming" &&
          !params.needsAttention &&
          params.page === "1",
      ),
    )
    .toBe(true);
  await quickFilters.getByRole("button", { name: /^past$/i }).click();
  await expect
    .poll(() => paramsSeen.some((params) => params.when === "past"))
    .toBe(true);
  await quickFilters.getByRole("button", { name: /^past$/i }).click();
  await expect
    .poll(() =>
      paramsSeen.some(
        (params) => !params.when && !params.needsAttention && params.page === "1",
      ),
    )
    .toBe(true);

  const table = page.getByRole("table");
  await expect(table.locator("caption")).toHaveText("Events list");
  for (const header of [
    "Event",
    "Host",
    "Date & time",
    "Capacity",
    "Status",
    "Actions",
  ]) {
    await expect(
      table.locator("th", { hasText: header }).first(),
    ).toHaveAttribute("scope", "col");
  }
  const archivedRow = table
    .locator("tr")
    .filter({ hasText: "Archived Session" });
  await expect(archivedRow).toBeVisible();
  await expect(
    archivedRow.getByRole("button", { name: /^edit$/i }),
  ).toHaveCount(0);

  const missingRow = table
    .locator("tr")
    .filter({ hasText: "Missing Recording Session" });
  await missingRow.getByRole("button", { name: /^view$/i }).click();
  let dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/This completed event has no recording URL yet/i),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /add recording/i }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  const providerRow = table
    .locator("tr")
    .filter({ hasText: "Pia Provider Clinic" });
  await providerRow.getByRole("button", { name: /^edit$/i }).click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/Provider-hosted · Pia Provider/i),
  ).toBeVisible();
  await expect(dialog.getByLabel(/recording url/i)).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: /create event/i }).first().click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel(/pricing/i)).toHaveCount(0);
  await expect(dialog.getByLabel(/recording url/i)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expectNoHorizontalScroll(page);
});

test("admin events becomes stacked cards on mobile without horizontal scroll", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  await page.setViewportSize({ width: 390, height: 844 });
  let needsAttention = 0;
  await page.route("**/api/events/admin**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== "GET") return route.fallback();
    if (/\/registrations|\/comments/.test(url.pathname)) {
      return route.fallback();
    }
    needsAttention = url.searchParams.get("needsAttention") === "true" ? 1 : 0;
    return json(route, {
      data: [
        makePlatformEvent({
          id: "evt_mobile_platform",
          title: "Mobile Platform Clinic",
          status: "active",
          eventDate: "2027-01-20",
          eventStartAt: "2027-01-20T17:00:00.000Z",
          eventEndAt: "2027-01-20T18:00:00.000Z",
          registeredCount: 8,
          capacity: 40,
        }),
        makeProviderEvent({
          id: "evt_mobile_provider",
          title: "Mobile Provider Clinic",
          status: "active",
          eventDate: "2027-02-20",
          eventStartAt: "2027-02-20T17:00:00.000Z",
          eventEndAt: "2027-02-20T18:00:00.000Z",
          registeredCount: 12,
          capacity: 40,
        }),
      ],
      stats: {
        active: 2,
        open: 2,
        completed: 0,
        needsAttention: 0,
        totalRegistrations: 20,
      },
      meta: {
        page: 1,
        limit: 20,
        total: needsAttention ? 0 : 2,
        totalPages: 1,
        counts: { all: 2, active: 2, completed: 0, cancelled: 0, archived: 0 },
      },
    });
  });

  await page.goto("/dashboard/events");
  await expect(page.getByRole("table")).toHaveCount(0);
  const list = page.getByRole("list", { name: /^events$/i });
  await expect(list).toBeVisible();
  const providerCard = list
    .locator("li")
    .filter({ hasText: "Mobile Provider Clinic" });
  await expect(providerCard.getByText("Pia Provider")).toBeVisible();
  await expect(providerCard.getByText("Upcoming", { exact: true })).toBeVisible();
  for (const name of [/^view$/i, /^edit$/i]) {
    const box = await providerCard
      .getByRole("button", { name })
      .boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(43.5);
  }
  await expectNoHorizontalScroll(page);
});

test("in-app guides cover the updated events workflows", async ({ page, browser }) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/guide");
  await expect(page.getByText(/Restore a cancelled registration/i)).toBeVisible();
  await expect(
    page.getByText(/Ended — needs completion/i).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/Both the provider owner and provider representatives/i),
  ).toBeVisible();

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await installApiMocks(adminPage, { role: "super_admin" });
  await adminPage.goto("/dashboard/documentation");
  await expect(
    adminPage.getByText(/Provider events are managed by their host unless an admin steps in/i).first(),
  ).toBeVisible();
  await expect(
    adminPage.getByText(/Needs attention counts active events/i).first(),
  ).toBeVisible();
  await adminContext.close();
});
