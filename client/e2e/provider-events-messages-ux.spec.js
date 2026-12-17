import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  providerOwnedEvent,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const clone = (value) => JSON.parse(JSON.stringify(value));

test("events page has one labelled filter row, compact stats and overflow cancel", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const paramsSeen = [];
  let statusPayload = null;
  const owned = {
    ...clone(providerOwnedEvent),
    status: "active",
    recordingUrl: null,
    recordingPublishedAt: null,
  };

  await page.route("**/api/events/provider/mine**", (route) => {
    const url = new URL(route.request().url());
    paramsSeen.push(Object.fromEntries(url.searchParams));
    return json(route, {
      data: [owned],
      stats: {
        active: 1,
        completed: 0,
        totalRegistrations: 5,
        own: {
          active: 1,
          completed: 0,
          totalRegistrations: 5,
          total: 1,
        },
        platform: {
          active: 2,
          completed: 1,
          totalRegistrations: 8,
          total: 3,
        },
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
  await page.route("**/api/events/provider/evt_own/status", (route) => {
    statusPayload = route.request().postDataJSON();
    return json(route, { ...owned, status: "cancelled" });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/events");
  await expect(page.getByText("Provider Career Clinic").first()).toBeVisible();

  const filter = page.getByRole("search", { name: /filter events/i });
  await expect(filter).toBeVisible();
  await expect(filter.getByRole("button", { name: /^events$/i })).toBeVisible();
  await expect(
    filter.getByRole("button", { name: /^past sessions$/i }),
  ).toBeVisible();
  const hostSelect = filter.getByRole("combobox", { name: /^show$/i });
  const statusSelect = filter.getByRole("combobox", { name: /^status$/i });
  await expect(hostSelect).toBeVisible();
  await expect(statusSelect).toBeVisible();
  for (const control of [hostSelect, statusSelect]) {
    const box = await control.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(43.5);
  }
  await expect(filter.getByRole("button", { name: /my events/i })).toHaveCount(0);
  await expect(filter.getByRole("button", { name: /platform/i })).toHaveCount(0);
  await expect(filter.getByRole("button", { name: /all \(/i })).toHaveCount(0);

  const summary = page.getByTestId("events-stats-summary");
  await expect(summary).toContainText("Your events");
  await expect(summary).toContainText("Your active events: 1");
  await expect(summary).toContainText("Registrations for your events: 5");
  await expect(summary).toContainText("Platform events");
  await expect(summary).toContainText("Platform active events: 2");
  await expect(summary).toContainText("Platform registrations: 8");
  await expect(summary).toContainText("Platform completed events: 1");

  await hostSelect.selectOption("own");
  await expect
    .poll(() => paramsSeen.some((params) => params.scope === "own"))
    .toBe(true);
  await statusSelect.selectOption("active");
  await expect
    .poll(() => paramsSeen.some((params) => params.status === "active"))
    .toBe(true);

  const card = page
    .locator(".ga-card")
    .filter({ hasText: "Provider Career Clinic" });
  await expect(card.getByRole("button", { name: /^mark completed$/i })).toBeVisible();
  await expect(card.getByRole("button", { name: /^cancel event$/i })).toHaveCount(0);
  await card.getByRole("button", { name: /more actions/i }).click();
  const menu = page.getByRole("menu", { name: /more actions/i });
  const cancelItem = menu.getByRole("menuitem", { name: /^cancel event$/i });
  await expect(cancelItem).toBeVisible();
  const cancelColor = await cancelItem.evaluate((el) => {
    const [r, g, b] = getComputedStyle(el)
      .color.match(/\d+(?:\.\d+)?/g)
      .map(Number);
    return { r, g, b };
  });
  expect(cancelColor.r).toBeGreaterThan(cancelColor.g);
  expect(cancelColor.r).toBeGreaterThan(cancelColor.b);

  await cancelItem.click();
  await expect(page.getByRole("menu", { name: /more actions/i })).toHaveCount(0);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/Cancel Provider Career Clinic/i)).toBeVisible();
  await dialog.getByRole("button", { name: /^cancel event$/i }).click();
  await expect.poll(() => statusPayload).toEqual({ action: "cancel" });
});

test("messages never auto-marks an unread conversation as read on desktop", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  let threadRequests = 0;
  let seenRequests = 0;
  const unreadConversation = {
    id: "conv_unread",
    participants: [
      { id: 2, name: "Carla Unread", email: "carla.unread@example.com", role: "client" },
    ],
    unread: 1,
    lastMessage: {
      id: "msg_unread_1",
      body: "Please review my documents.",
      senderId: 2,
      timestamp: String(Date.now()),
      seen: false,
    },
    updatedAt: new Date().toISOString(),
  };

  await page.route(/\/api\/chat\/conversations$/, (route) =>
    json(route, { data: [unreadConversation] }),
  );
  await page.route(/\/api\/chat\/conversations\/conv_unread$/, (route) => {
    threadRequests += 1;
    return json(route, {
      ...unreadConversation,
      conversation: [
        {
          id: "msg_unread_1",
          body: "Please review my documents.",
          senderId: 2,
          timestamp: String(Date.now()),
          seen: false,
        },
      ],
    });
  });
  await page.route(/\/api\/chat\/conversations\/conv_unread\/seen$/, (route) => {
    seenRequests += 1;
    return json(route, { success: true });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/messages");
  const row = page.getByRole("button", { name: /carla unread/i }).first();
  await expect(row).toBeVisible();
  await expect(row.getByText("1", { exact: true })).toBeVisible();
  await expect(page.getByText("Select a conversation")).toBeVisible();
  await page.waitForTimeout(300);
  expect(threadRequests).toBe(0);
  expect(seenRequests).toBe(0);
});

test("messages auto-selects the newest read conversation on desktop and shows the new placeholder", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const now = Date.now();
  const older = {
    id: "conv_older",
    participants: [
      { id: 2, name: "Carla Older", email: "carla.older@example.com", role: "client" },
    ],
    unread: 0,
    lastMessage: {
      id: "msg_older_1",
      body: "Older message.",
      senderId: 2,
      timestamp: String(now - 60 * 60 * 1000),
      seen: true,
    },
    updatedAt: new Date(now - 60 * 60 * 1000).toISOString(),
  };
  const newest = {
    id: "conv_read",
    participants: [
      { id: 2, name: "Nora Read", email: "nora.read@example.com", role: "client" },
    ],
    unread: 0,
    lastMessage: {
      id: "msg_read_1",
      body: "Already read thread.",
      senderId: 2,
      timestamp: String(now),
      seen: true,
    },
    updatedAt: new Date(now).toISOString(),
  };

  await page.route(/\/api\/chat\/conversations$/, (route) =>
    json(route, { data: [older, newest] }),
  );
  await page.route(/\/api\/chat\/conversations\/conv_read$/, (route) =>
    json(route, {
      id: "conv_read",
      participants: newest.participants,
      conversation: [
        {
          id: "msg_read_1",
          body: "Already read thread.",
          senderId: 2,
          timestamp: String(now),
          seen: true,
        },
      ],
      updatedAt: newest.updatedAt,
    }),
  );
  await page.route(/\/api\/chat\/conversations\/conv_read\/seen$/, (route) =>
    json(route, { success: true }),
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/messages");
  await expect(page.getByText("Already read thread.").first()).toBeVisible();
  await expect(page.getByText("Select a conversation")).toHaveCount(0);
  await expect(page.getByPlaceholder("Search conversations…")).toBeVisible();
});

test("messages keeps the list-first flow on mobile without auto-selecting", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  let threadRequests = 0;
  const readConversation = {
    id: "conv_mobile_read",
    participants: [
      { id: 2, name: "Mina Mobile", email: "mina@example.com", role: "client" },
    ],
    unread: 0,
    lastMessage: {
      id: "msg_mobile_1",
      body: "Mobile preview message.",
      senderId: 2,
      timestamp: String(Date.now()),
      seen: true,
    },
    updatedAt: new Date().toISOString(),
  };
  await page.route(/\/api\/chat\/conversations$/, (route) =>
    json(route, { data: [readConversation] }),
  );
  await page.route(
    /\/api\/chat\/conversations\/conv_mobile_read$/,
    (route) => {
      threadRequests += 1;
      return json(route, { ...readConversation, conversation: [] });
    },
  );

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/messages");
  await expect(
    page.getByRole("button", { name: /mina mobile/i }).first(),
  ).toBeVisible();
  await expect(page.getByPlaceholder("Search conversations…")).toBeVisible();
  await page.waitForTimeout(300);
  expect(threadRequests).toBe(0);
});

test("getting started heading order is h1, h2 provider setup, then h3 tasks with 44px help links", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/getting-started");
  await expect(
    page.getByRole("heading", { level: 1, name: /getting started/i }),
  ).toBeVisible();
  const main = page.locator("main").first();
  await expect(
    main.getByRole("heading", { level: 2, name: /provider setup/i }),
  ).toBeVisible();

  const headings = await main
    .locator("h1, h2, h3, h4, h5, h6")
    .evaluateAll((elements) =>
      elements.map((element) => ({
        level: Number(element.tagName.slice(1)),
        text: element.innerText.replace(/\s+/g, " ").trim(),
      })),
    );
  expect(headings[0].level).toBe(1);
  let previous = 0;
  for (const heading of headings) {
    expect(heading.level).toBeLessThanOrEqual(previous + 1);
    previous = heading.level;
  }
  const setupIndex = headings.findIndex(
    (heading) => heading.level === 2 && /provider setup/i.test(heading.text),
  );
  const firstTaskIndex = headings.findIndex((heading) => heading.level === 3);
  expect(setupIndex).toBeGreaterThan(-1);
  expect(firstTaskIndex).toBeGreaterThan(setupIndex);

  const guideLink = main
    .locator('a[href="/dashboard/guide#getting-started"]')
    .first();
  await expect(guideLink).toBeVisible();
  const guideBox = await guideLink.boundingBox();
  expect(guideBox.height).toBeGreaterThanOrEqual(43.5);

  const reportLink = main.locator('a[href^="/dashboard/report"]').first();
  await expect(reportLink).toBeVisible();
  const reportHref = await reportLink.getAttribute("href");
  expect(new URL(reportHref, "http://localhost").pathname).toBe(
    "/dashboard/report",
  );
  const reportBox = await reportLink.boundingBox();
  expect(reportBox.height).toBeGreaterThanOrEqual(43.5);
});

test("events, messages and getting started fit 320px in dark RTL", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.addInitScript(() => {
    window.localStorage.setItem("ga_language", "ar");
    window.localStorage.setItem("ga_theme", "dark");
  });
  await page.setViewportSize({ width: 320, height: 720 });
  for (const path of [
    "/dashboard/events",
    "/dashboard/messages",
    "/dashboard/getting-started",
  ]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1").first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
  await expect(page.locator("html")).toHaveClass(/dark/);
});
