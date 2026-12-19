import { test, expect } from "@playwright/test";
import {
  installApiMocks,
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

// A completed, provider-owned event whose recording is still missing
// (ADR-ENG-EVENTS-RECORDING-01 lifecycle fixtures).
const makeMissingRecordingEvent = (overrides = {}) => ({
  ...clone(providerOwnedEvent),
  id: "evt_missing_recording",
  title: "Visa Q&A Session",
  status: "completed",
  eventDate: "2026-11-10",
  registrationDeadline: "2026-11-09",
  registrationOpen: false,
  registrationClosedReason: "completed",
  isRecorded: true,
  recordingUrl: null,
  recordingPublishedAt: null,
  recordingAvailable: false,
  canManage: true,
  isOwner: true,
  ...overrides,
});

const listResponse = (rows, stats = {}) => ({
  data: rows,
  stats: {
    active: 0,
    completed: rows.length,
    open: 0,
    needsAttention: rows.length,
    upcoming: 0,
    recordingsPending: rows.length,
    fillRate: 0,
    totalRegistrations: 0,
    ...stats,
  },
  meta: {
    page: 1,
    limit: 20,
    total: rows.length,
    totalPages: 1,
    counts: {
      all: rows.length,
      active: 0,
      completed: rows.length,
      cancelled: 0,
      archived: 0,
    },
  },
});

test("provider publishes a recording from the card quick action", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const missing = makeMissingRecordingEvent();
  await page.route("**/api/events/provider/mine**", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, listResponse([missing]));
  });
  let putPayload = null;
  await page.route("**/api/events/provider/*", async (route) => {
    if (route.request().method() !== "PUT") return route.fallback();
    putPayload = route.request().postDataJSON();
    return json(route, {
      ...missing,
      recordingUrl: putPayload.recordingUrl,
      recordingAvailable: Boolean(putPayload.recordingUrl),
    });
  });

  await page.goto("/dashboard/events");
  const addButton = page.getByRole("button", { name: /add recording/i }).first();
  await expect(addButton).toBeVisible();
  await addButton.click();

  await page
    .getByLabel(/recording url/i)
    .fill("https://zoom.us/rec/share/abc123");
  // Provider detection (D3) labels the host before saving.
  await expect(page.getByText(/detected: zoom/i).first()).toBeVisible();
  await page.getByRole("button", { name: /publish recording/i }).click();

  await expect.poll(() => putPayload).not.toBeNull();
  expect(putPayload.recordingUrl).toBe("https://zoom.us/rec/share/abc123");
});

test("provider quick add rejects a non-HTTPS recording URL without saving", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const missing = makeMissingRecordingEvent();
  await page.route("**/api/events/provider/mine**", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, listResponse([missing]));
  });
  let putPayload = null;
  await page.route("**/api/events/provider/*", async (route) => {
    if (route.request().method() !== "PUT") return route.fallback();
    putPayload = route.request().postDataJSON();
    return json(route, { ...missing });
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /add recording/i }).first().click();

  const urlInput = page.getByLabel(/recording url/i);
  await urlInput.fill("http://zoom.us/rec/share/abc123");
  await page.getByRole("button", { name: /publish recording/i }).click();

  // HTTPS-only recording links (D3): the inline error names the https://
  // requirement and no update request leaves the browser.
  const alert = page.getByRole("alert").filter({ hasText: /https:\/\//i });
  await expect(alert.first()).toBeVisible();
  expect(putPayload).toBeNull();

  // Malformed input is rejected the same way.
  await urlInput.fill("not-a-url");
  await page.getByRole("button", { name: /publish recording/i }).click();
  await expect(alert.first()).toBeVisible();
  expect(putPayload).toBeNull();
});

test("provider edit form rejects a non-HTTPS recording URL inline", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const missing = makeMissingRecordingEvent();
  await page.route("**/api/events/provider/mine**", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, listResponse([missing]));
  });
  let putPayload = null;
  await page.route("**/api/events/provider/*", async (route) => {
    if (route.request().method() !== "PUT") return route.fallback();
    putPayload = route.request().postDataJSON();
    return json(route, { ...missing });
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /^edit$/i }).first().click();

  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel(/recording url/i)
    .fill("http://zoom.us/rec/share/abc123");
  await dialog.getByRole("button", { name: /save changes/i }).click();

  // The shared form validation (validateEventForm) blocks the save and shows
  // the field error next to the Recording URL input.
  await expect(dialog.getByText(/valid https:\/\/ url/i)).toBeVisible();
  expect(putPayload).toBeNull();
});

test("provider detail sheet shows the dedicated Recording section", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const missing = makeMissingRecordingEvent();
  await page.route("**/api/events/provider/mine**", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, listResponse([missing]));
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /details/i }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("region", { name: /^recording$/i }),
  ).toBeVisible();
  await expect(dialog.getByLabel(/recording url/i)).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /publish recording/i }),
  ).toBeVisible();
  // Sharing-permissions helper text (D3) is part of the section.
  await expect(
    dialog.getByText(/anyone with the link/i).first(),
  ).toBeVisible();
});

test("admin recordings-pending segment and summary strip apply the filter", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  const missing = makeMissingRecordingEvent();
  const paramsSeen = [];
  await page.route("**/api/events/admin**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== "GET") return route.fallback();
    if (/\/registrations|\/comments|recordings-pending-count/.test(url.pathname)) {
      return route.fallback();
    }
    paramsSeen.push(Object.fromEntries(url.searchParams));
    const rows =
      url.searchParams.get("recordingsPending") === "true" ? [missing] : [];
    return json(route, listResponse(rows));
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /^recordings pending$/i }).click();
  await expect
    .poll(() =>
      paramsSeen.some((params) => params.recordingsPending === "true"),
    )
    .toBeTruthy();

  // The summary strip count is a button that toggles the same segment.
  const stripButton = page.getByRole("button", {
    name: /recordings pending: \d+/i,
  });
  await expect(stripButton).toBeVisible();
  await stripButton.click();
  await expect
    .poll(() => {
      const last = paramsSeen[paramsSeen.length - 1] || {};
      return last.recordingsPending;
    })
    .not.toBe("true");
});

test("admin sends a manual recording reminder from the row", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  const missing = makeMissingRecordingEvent();
  await page.route("**/api/events/admin**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "GET" && !/\/(registrations|comments)/.test(url.pathname)) {
      if (url.pathname.endsWith("recordings-pending-count")) {
        return json(route, { count: 0 });
      }
      return json(route, listResponse([missing]));
    }
    return route.fallback();
  });
  let reminderPosted = null;
  await page.route(
    "**/api/events/admin/*/recording-reminder",
    async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      reminderPosted = route.request().url();
      return json(route, { sent: true });
    },
  );

  await page.goto("/dashboard/events");
  const sendButton = page.getByRole("button", { name: /send reminder/i }).first();
  await expect(sendButton).toBeVisible();
  await sendButton.click();
  await expect.poll(() => reminderPosted).not.toBeNull();
  expect(reminderPosted).toContain(
    `/api/events/admin/${missing.id}/recording-reminder`,
  );
});

test("admin sidebar badges the Events row while recordings await escalation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  await page.route(
    "**/api/events/admin/recordings-pending-count",
    async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return json(route, { count: 3 });
    },
  );

  await page.goto("/dashboard");
  const badge = page.getByLabel("3 recordings pending");
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText("3");
});

test("public event page sets the recording-coming-soon expectation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  const past = {
    ...clone(pastRecordingEvent),
    id: "evt_coming_soon",
    title: "Anmeldung Workshop",
    recordingUrl: null,
    recordingPublishedAt: null,
    recordingAvailable: false,
    isRecorded: true,
    status: "completed",
  };
  await page.route("**/api/events/evt_coming_soon", async (route) => {
    if (route.request().method() === "GET") return json(route, past);
    return route.fallback();
  });

  await page.goto("/events/evt_coming_soon");
  await expect(
    page.getByText(/recording coming soon/i).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /watch recording/i }),
  ).not.toBeVisible();
});

test("public event page labels the recording host next to the watch action", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  const recorded = {
    ...clone(pastRecordingEvent),
    id: "evt_zoom_recording",
    recordingUrl: "https://zoom.us/rec/share/xyz789",
    recordingAvailable: true,
  };
  await page.route("**/api/events/evt_zoom_recording", async (route) => {
    if (route.request().method() === "GET") return json(route, recorded);
    return route.fallback();
  });

  await page.goto("/events/evt_zoom_recording");
  await expect(
    page.getByRole("link", { name: /watch recording/i }).first(),
  ).toBeVisible();
  await expect(page.getByText("Zoom", { exact: true }).first()).toBeVisible();
});
