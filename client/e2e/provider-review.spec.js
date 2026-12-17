import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

test("event library pagination loads the next page from the server", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const requestedPages = [];
  await page.route("**/api/events/provider/mine**", (route) => {
    const url = new URL(route.request().url());
    const pageNumber = Number(url.searchParams.get("page") || 1);
    requestedPages.push(pageNumber);
    return json(route, {
      data: [
        {
          id: `evt_past_${pageNumber}`,
          title: `Past session ${pageNumber}`,
          description: "A recorded past session.",
          eventDate: "2026-01-20",
          startTime: "18:00",
          timezone: "Europe/Berlin",
          status: "completed",
          isRecorded: true,
          recordingUrl:
            pageNumber === 1 ? "https://example.com/recording-1.mp4" : null,
          hostName: "Germany Assist",
          canManage: false,
        },
      ],
      meta: { page: pageNumber, totalPages: 2, total: 2 },
    });
  });

  await page.goto("/dashboard/event-library");
  await expect(page.getByText("Past session 1").first()).toBeVisible();
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect(page.getByText("Past session 2").first()).toBeVisible();
  expect(requestedPages).toContain(2);
});

test("cancelled and archived provider events do not offer edit or register", async ({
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
      ],
      stats: { active: 0, completed: 0, totalRegistrations: 4 },
      meta: {
        page: 1,
        limit: 12,
        total: 1,
        totalPages: 1,
        counts: {
          all: 1,
          active: 0,
          completed: 0,
          cancelled: 0,
          archived: 1,
        },
      },
    }),
  );

  await page.goto("/dashboard/events");
  await expect(page.getByText("Archived provider clinic").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /^edit$/i })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /^register$/i }),
  ).toHaveCount(0);
});

test("service search matches description text through the server query", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const searches = [];
  await page.route("**/api/service/provider/services**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/api/service/provider/services") {
      return route.fallback();
    }
    const title = url.searchParams.get("title") || "";
    searches.push(title);
    const row = {
      id: "srv_desc",
      title: "Visa consultation",
      description: "Includes housing search guidance.",
      type: "oneTime",
      status: "approved",
      isPaused: false,
      rating: 4.5,
      totalReviews: 2,
      variants: [{ price: 49 }],
    };
    return json(route, {
      data: title.toLowerCase().includes("housing") ? [row] : [],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
      counts: {
        all: 1,
        approved: 1,
        paused: 0,
        draft: 0,
        pending: 0,
        rejected: 0,
        archived: 0,
      },
    });
  });

  await page.goto("/dashboard/services");
  await page.getByLabel(/search your services/i).fill("housing");
  await expect
    .poll(() => searches.includes("housing"))
    .toBe(true);
  await expect(
    page.getByText("Visa consultation").filter({ visible: true }).first(),
  ).toBeVisible();
});

test("delivered orders do not keep the client cancellation action", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/order/provider/ord_1", (route) =>
    json(route, {
      id: "ord_1",
      orderId: "ord_1",
      serviceId: "srv_1",
      serviceTitle: "Relocation package",
      serviceType: "oneTime",
      relatedId: "var_1",
      amount: 49,
      currency: "eur",
      status: "pending_completion",
      createdAt: "2026-11-30T10:00:00.000Z",
      updatedAt: "2026-11-30T10:00:00.000Z",
      cancellationRequestedAt: "2026-11-30T10:00:00.000Z",
      cancellationRequestedBy: "client",
      cancellationReason: "Changed plans",
      client: { id: "usr_2", name: "Carla Client", email: "client@example.com" },
      dispute: null,
    }),
  );

  await page.goto("/dashboard/orders/ord_1");
  await expect(
    page.getByRole("heading", { name: /order #ord_1/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /agree to cancel/i }),
  ).toHaveCount(0);
  await expect(page.getByText(/client asked to cancel/i)).toHaveCount(0);
});

test("finance shows the full withdrawal total in the tab count", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/payouts/provider/withdrawals**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/api/payouts/provider/withdrawals") {
      return route.fallback();
    }
    return json(route, {
      data: [
        {
          id: "wd_1",
          reference: "WD-1001",
          destination: "Pia Provider · Deutsche Bank · ••••1234",
          amount: 100,
          createdAt: "2026-11-30T10:00:00.000Z",
          status: "requested",
        },
      ],
      meta: { page: 1, totalPages: 2, total: 25, limit: 20 },
    });
  });

  await page.goto("/dashboard/finance");
  if ((page.viewportSize()?.width ?? 1280) < 640) {
    const history = page.getByRole("combobox", {
      name: /transaction history/i,
    });
    await expect(history).toBeVisible();
    await expect(
      history.locator("option", { hasText: /withdrawals \(25\)/i }),
    ).toHaveCount(1);
  } else {
    await expect(
      page.getByRole("button", { name: /withdrawals \(25\)/i }),
    ).toBeVisible();
  }
});

test("cohort chats do not offer a single-peer voice call button", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const cohortConversation = {
    id: "conv_cohort",
    context: "timeline",
    participants: [
      { id: 2, name: "Carla Client", email: "client@example.com", role: "client" },
      { id: 9, name: "Omar Haddad", email: "omar@example.com", role: "client" },
    ],
    conversation: [
      {
        id: "msg_1",
        body: "Welcome to the cohort.",
        senderId: 2,
        timestamp: String(Date.now()),
        seen: true,
      },
    ],
    updatedAt: new Date().toISOString(),
  };
  await page.route("**/api/chat/conversations", (route) =>
    json(route, { data: [cohortConversation] }),
  );
  await page.route("**/api/chat/conversations/conv_cohort", (route) =>
    json(route, cohortConversation),
  );

  await page.goto("/dashboard/messages");
  await page.getByRole("button", { name: /carla client/i }).first().click();
  await expect(page.getByText(/welcome to the cohort/i).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /start a voice call/i }),
  ).toHaveCount(0);
});
