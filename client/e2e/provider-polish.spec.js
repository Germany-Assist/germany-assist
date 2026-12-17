import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

test("provider withdrawal cancellation requires confirmation and keeps errors in the dialog", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  let cancelCalls = 0;
  let failCancel = false;
  const withdrawal = {
    id: "wd_1",
    reference: "WD-1001",
    destination: "Pia Provider · Deutsche Bank · ••••1234",
    amount: 100,
    createdAt: new Date().toISOString(),
    status: "requested",
  };
  await page.route("**/api/payouts/provider/withdrawals**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (
      request.method() === "GET" &&
      url.pathname.endsWith("/provider/withdrawals")
    ) {
      return json(route, {
        data: [withdrawal],
        meta: { page: 1, totalPages: 1, total: 1, limit: 20 },
      });
    }
    if (
      request.method() === "POST" &&
      url.pathname.endsWith("/wd_1/cancel")
    ) {
      cancelCalls += 1;
      if (failCancel) {
        return json(route, { message: "Payout service unavailable" }, 500);
      }
      return json(route, { ...withdrawal, status: "cancelled" });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/finance");
  if ((page.viewportSize()?.width ?? 1280) < 640) {
    await page
      .getByRole("combobox", { name: /transaction history/i })
      .selectOption("withdrawals");
  } else {
    await page.getByRole("button", { name: /withdrawals/i }).click();
  }
  await page
    .getByRole("button", { name: /cancel withdrawal/i })
    .first()
    .click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/cancel this withdrawal/i)).toBeVisible();
  await dialog.getByRole("button", { name: /keep withdrawal/i }).click();
  await expect(dialog).toHaveCount(0);
  expect(cancelCalls).toBe(0);

  await page
    .getByRole("button", { name: /cancel withdrawal/i })
    .first()
    .click();
  const confirmDialog = page.getByRole("dialog");
  await confirmDialog
    .getByRole("button", { name: /cancel withdrawal/i })
    .click();
  await expect.poll(() => cancelCalls).toBe(1);

  failCancel = true;
  await page
    .getByRole("button", { name: /cancel withdrawal/i })
    .first()
    .click();
  const errorDialog = page.getByRole("dialog");
  await errorDialog
    .getByRole("button", { name: /cancel withdrawal/i })
    .click();
  await expect(errorDialog.getByRole("alert")).toContainText(
    /payout service unavailable/i,
  );
  await expect(errorDialog).toBeVisible();
});

test("provider team regenerate, revoke and remove actions require confirmation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const calls = [];
  let failRevoke = false;
  await page.route("**/api/team/**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (
      path.endsWith("/invites/inv_pending_1/regenerate") &&
      request.method() === "POST"
    ) {
      calls.push("regenerate");
      return json(route, {
        data: {
          id: "inv_pending_1",
          email: "pending.staff@example.com",
          accessLevel: "operations",
          status: "pending",
          link: "https://germany-assist.com/join/team/newtoken",
        },
        link: "https://germany-assist.com/join/team/newtoken",
      });
    }
    if (
      path.endsWith("/invites/inv_pending_1") &&
      request.method() === "DELETE"
    ) {
      calls.push("revoke");
      if (failRevoke) {
        return json(route, { message: "Invite service unavailable" }, 500);
      }
      return route.fallback();
    }
    if (path.endsWith("/members/mem_jonas") && request.method() === "DELETE") {
      calls.push("remove");
      return route.fallback();
    }
    return route.fallback();
  });

  await page.goto("/dashboard/team");
  await page.getByRole("button", { name: /^invitations \(/i }).click();
  await expect(page.getByText("pending.staff@example.com")).toBeVisible();

  await page.getByRole("button", { name: /^new link$/i }).click();
  let dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/generate a new link for pending\.staff@example\.com/i),
  ).toBeVisible();
  await dialog.getByRole("button", { name: /^keep$/i }).click();
  await expect(dialog).toHaveCount(0);
  expect(calls).toEqual([]);

  await page.getByRole("button", { name: /^new link$/i }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /send new link/i }).click();
  await expect.poll(() => calls).toContain("regenerate");
  const resultDialog = page.getByRole("dialog");
  await expect(resultDialog.getByText(/invitation sent/i)).toBeVisible();
  await expect(
    resultDialog.getByLabel(/one-time invitation link/i),
  ).toHaveValue("https://germany-assist.com/join/team/newtoken");
  await resultDialog.getByRole("button", { name: /^done$/i }).click();
  await expect(resultDialog).toHaveCount(0);

  failRevoke = true;
  await page.getByRole("button", { name: /^revoke$/i }).click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/revoke the invitation for pending\.staff@example\.com/i),
  ).toBeVisible();
  await dialog.getByRole("button", { name: /revoke invitation/i }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    /invite service unavailable/i,
  );
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^keep$/i }).click();
  await expect(dialog).toHaveCount(0);
  expect(calls.filter((call) => call === "revoke")).toHaveLength(1);

  failRevoke = false;
  await page.getByRole("button", { name: /^revoke$/i }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /revoke invitation/i }).click();
  await expect.poll(() => calls.filter((call) => call === "revoke")).toHaveLength(2);
  await expect(page.getByText(/^revoked$/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /^revoke$/i })).toHaveCount(0);

  await page.getByRole("button", { name: /^members \(/i }).click();
  const removeButton = page.getByRole("button", { name: /^remove$/i });
  await expect(removeButton).toHaveCount(1);
  await removeButton.click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/remove jonas rep\?/i)).toBeVisible();
  await expect(dialog.getByText(/jonas\.rep@example\.com/i)).toBeVisible();
  await dialog.getByRole("button", { name: /^keep$/i }).click();
  await expect(dialog).toHaveCount(0);
  expect(calls).not.toContain("remove");

  await removeButton.click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /remove member/i }).click();
  await expect.poll(() => calls).toContain("remove");
  await expect(page.getByText("Jonas Rep", { exact: true })).toHaveCount(0);
});

test("provider lists request server pages and search filters", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const teamPages = [];
  const serviceQueries = [];
  let eventPage = "1";
  let notificationPage = "1";

  await page.route("**/api/team**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== "GET" || url.pathname !== "/api/team") {
      return route.fallback();
    }
    const requested = Number(url.searchParams.get("page")) || 1;
    teamPages.push(requested);
    return json(route, {
      provider: {
        id: 7,
        name: "Pia Provider",
        type: "company",
        isVerified: true,
      },
      canInviteTeam: true,
      members: [
        {
          id: "mem_owner",
          firstName: "Pia",
          lastName: "Provider",
          name: "Pia Provider",
          email: "provider@example.com",
          role: "service_provider_root",
          isOwner: true,
          isActive: true,
          accessLevel: "owner",
          financeAccess: true,
          joinedAt: "2026-01-15T09:00:00.000Z",
          deactivatedAt: null,
        },
      ],
      invites: [
        {
          id: `inv_page_${requested}`,
          email: `page${requested}@example.com`,
          accessLevel: "operations",
          status: "pending",
          expiresAt: new Date(Date.now() + 5 * 864e5).toISOString(),
          lastSentAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          acceptedAt: null,
          invitedBy: { name: "Pia Provider", email: "provider@example.com" },
          acceptedBy: null,
        },
      ],
      meta: { page: requested, limit: 20, total: 2, totalPages: 2 },
      stats: { members: 0, pendingInvites: 2, financeMembers: 0 },
    });
  });

  await page.goto("/dashboard/team");
  await page.getByRole("button", { name: /^invitations \(/i }).click();
  await expect(page.getByText("page1@example.com").first()).toBeVisible();
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect(page.getByText("page2@example.com").first()).toBeVisible();
  await expect(page.getByText(/page 2 of 2/i)).toBeVisible();
  expect(teamPages).toContain(2);

  await page.route("**/api/service/provider/services**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname !== "/api/service/provider/services") {
      return route.fallback();
    }
    const requested = Number(url.searchParams.get("page")) || 1;
    const title = url.searchParams.get("title") || "";
    serviceQueries.push({ page: requested, title });
    return json(route, {
      data: [
        {
          id: `srv_${requested}`,
          title: title ? "Visa search match" : `Service page ${requested}`,
          description: "Server filtered listing.",
          type: "oneTime",
          status: "approved",
          isPaused: false,
          rating: 4.8,
          totalReviews: 2,
          variants: [{ price: 49 }],
        },
      ],
      page: requested,
      limit: 10,
      total: 2,
      totalPages: 2,
      counts: {
        all: 2,
        approved: 2,
        paused: 0,
        draft: 0,
        pending: 0,
        rejected: 0,
        archived: 0,
      },
    });
  });

  await page.goto("/dashboard/services");
  await expect(
    page.getByText("Service page 1").filter({ visible: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect(
    page.getByText("Service page 2").filter({ visible: true }).first(),
  ).toBeVisible();
  expect(serviceQueries).toContainEqual({ page: 2, title: "" });

  const search = page.getByLabel(/search your services/i);
  await search.fill("visa");
  await expect.poll(() => serviceQueries.some((q) => q.title === "visa")).toBe(
    true,
  );
  await expect(
    page.getByText("Visa search match").filter({ visible: true }).first(),
  ).toBeVisible();
  expect(serviceQueries.at(-1)).toEqual({ page: 1, title: "visa" });

  await page.route("**/api/events/provider/mine**", (route) => {
    const url = new URL(route.request().url());
    eventPage = url.searchParams.get("page") || "1";
    const pageNumber = Number(eventPage) || 1;
    return json(route, {
      data: [
        {
          id: `evt_page_${pageNumber}`,
          title: `Event page ${pageNumber}`,
          description: "A dated event in the server page.",
          eventDate: "2027-05-20",
          startTime: "18:00",
          timezone: "Europe/Berlin",
          registeredCount: 3,
          capacity: 20,
          registrationOpen: true,
          isRecorded: true,
          hostName: "Pia Provider",
          status: "active",
          canManage: true,
        },
      ],
      stats: { active: 2, completed: 0, totalRegistrations: 4 },
      meta: {
        page: pageNumber,
        limit: 12,
        total: 2,
        totalPages: 2,
        counts: {
          all: 2,
          active: 2,
          completed: 0,
          cancelled: 0,
          archived: 0,
        },
      },
    });
  });

  await page.goto("/dashboard/events");
  await expect(page.getByText("Event page 1").first()).toBeVisible();
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect(page.getByText("Event page 2").first()).toBeVisible();
  expect(eventPage).toBe("2");

  await page.route("**/api/notification**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== "GET" || !url.pathname.endsWith("/notification")) {
      return route.fallback();
    }
    notificationPage = url.searchParams.get("page") || "1";
    const pageNumber = Number(notificationPage) || 1;
    return json(route, {
      notifications: [
        {
          id: pageNumber,
          message: `Notification page ${pageNumber}`,
          type: "order",
          isRead: false,
          createdAt: new Date().toISOString(),
          url: "",
          link: "/dashboard/orders/ord_1",
          linkType: "order",
        },
      ],
      meta: {
        total: 2,
        page: pageNumber,
        pages: 2,
        limit: 20,
        unread: 2,
        categories: {
          all: 2,
          urgent: 0,
          orders: 2,
          finance: 0,
          verification: 0,
          system: 0,
        },
      },
    });
  });

  await page.goto("/dashboard/notifications");
  await expect(page.getByText("Notification page 1").first()).toBeVisible();
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect(page.getByText("Notification page 2").first()).toBeVisible();
  expect(notificationPage).toBe("2");
});

test("provider verification credential names are translated", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider", verificationRequests: [] });
  await page.addInitScript(() => {
    window.localStorage.setItem("ga_language", "de");
  });
  await page.goto("/dashboard/verification");

  await page.getByLabel(/verifizierungstyp/i).selectOption("category");
  await page.getByLabel(/^kategorie/i).selectOption("1");
  const credential = page.getByLabel(/nachweis, den du einreichst/i);
  await expect(credential).toBeVisible();
  await expect(credential).toContainText(
    "Lehrzertifikat (Goethe/TELC/TestDaF)",
  );
  await expect(credential).not.toContainText("Teaching certificate");
});

test("provider settings password fields expose accessible labels", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/settings");

  await expect(page.getByLabel(/current password/i)).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: /^new password/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: /^confirm new password/i }),
  ).toBeVisible();
  await page.getByLabel(/current password/i).fill("CurrentPass123!");
});

test("provider messages localizes fallback roles and labels the composer", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.addInitScript(() => {
    window.localStorage.setItem("ga_language", "de");
  });
  const base = {
    id: "conv_1",
    participants: [
      {
        id: 2,
        name: "Carla Client",
        email: "client@example.com",
        role: "client",
      },
    ],
    conversation: [
      {
        id: "msg_1",
        body: "Hallo",
        senderId: 2,
        timestamp: String(Date.now()),
        seen: true,
      },
    ],
    updatedAt: new Date().toISOString(),
  };
  await page.route("**/api/chat/conversations/conv_1", (route) =>
    json(route, {
      ...base,
      context: "order",
      order: {
        orderId: "ord_1",
        serviceTitle: "Relocation package",
        serviceType: "oneTime",
        amount: 49,
        currency: "eur",
        status: "active",
        client: null,
        provider: null,
      },
    }),
  );
  await page.goto("/dashboard/messages");
  await page.getByRole("button", { name: /carla client/i }).first().click();
  await expect(page.getByText(/Kunde ↔ Dienstleister/i)).toBeVisible();
  await expect(
    page.getByLabel(/nachricht schreiben/i),
  ).toBeVisible();
});
