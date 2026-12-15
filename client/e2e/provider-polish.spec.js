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
  await page.getByRole("button", { name: /withdrawals/i }).click();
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

test("provider client link, code and revoke actions require confirmation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const calls = [];
  let failRevoke = false;
  await page.route("**/api/clients/provider/**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (path.endsWith("/link/regenerate") && request.method() === "POST") {
      calls.push("link");
      return json(route, {
        id: "inv_personal",
        code: "newcode",
        link: "https://germany-assist.com/join/newcode",
      });
    }
    if (
      /\/invites\/[^/]+\/regenerate$/.test(path) &&
      request.method() === "POST"
    ) {
      calls.push("newCode");
      return json(route, {
        id: "cinv_1",
        email: "pending.client@example.com",
        status: "pending",
        link: "https://germany-assist.com/join/newcode",
        createdAt: new Date().toISOString(),
      });
    }
    if (/\/invites\/[^/]+$/.test(path) && request.method() === "DELETE") {
      calls.push("revoke");
      if (failRevoke) {
        return json(route, { message: "Invite service unavailable" }, 500);
      }
      return json(route, { success: true });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/clients");

  await page.getByRole("button", { name: /new link/i }).click();
  let dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/replace your signup link/i)).toBeVisible();
  await dialog.getByRole("button", { name: /keep it/i }).click();
  expect(calls).toEqual([]);

  await page.getByRole("button", { name: /new link/i }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /replace link/i }).click();
  await expect.poll(() => calls).toContain("link");

  await page.getByRole("button", { name: /^new code$/i }).click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/create a new code for pending\.client@example\.com/i),
  ).toBeVisible();
  await dialog.getByRole("button", { name: /create new code/i }).click();
  await expect.poll(() => calls).toContain("newCode");

  await page.getByRole("button", { name: /^revoke$/i }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/revoke the invite/i)).toBeVisible();
  await dialog.getByRole("button", { name: /revoke invite/i }).click();
  await expect.poll(() => calls).toContain("revoke");

  failRevoke = true;
  await page.getByRole("button", { name: /^revoke$/i }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /revoke invite/i }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    /invite service unavailable/i,
  );
});

test("provider lists request server pages and search filters", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const clientPages = [];
  const serviceQueries = [];
  let eventPage = "1";
  let notificationPage = "1";

  await page.route("**/api/clients/provider/invites**", (route) => {
    const url = new URL(route.request().url());
    const requested = Number(url.searchParams.get("page")) || 1;
    clientPages.push(requested);
    return json(route, {
      data: [
        {
          id: `cinv_${requested}`,
          email: `page${requested}@example.com`,
          status: "pending",
          link: `https://germany-assist.com/join/page${requested}`,
          createdAt: new Date().toISOString(),
        },
      ],
      stats: {
        total: 0,
        accepted: 0,
        pending: 2,
        thisMonth: 2,
        revoked: 0,
        all: 2,
      },
      meta: { page: requested, limit: 20, total: 2, totalPages: 2 },
    });
  });

  await page.goto("/dashboard/clients");
  await expect(page.getByText("page1@example.com").first()).toBeVisible();
  await page.getByRole("button", { name: /^next$/i }).click();
  await expect(page.getByText("page2@example.com").first()).toBeVisible();
  await expect(page.getByText(/page 2 of 2/i)).toBeVisible();
  expect(clientPages).toContain(2);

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
  await installApiMocks(page, { role: "provider" });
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
