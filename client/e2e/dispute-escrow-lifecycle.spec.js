import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  orderDetail,
  providerOrderDetail,
  dispute,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const now = new Date("2026-12-16T10:00:00.000Z").toISOString();
const future = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

test("client opens a dispute with evidence from the order detail page", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  let submitted = null;
  await page.route("**/api/dispute", (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    submitted = {
      contentType: route.request().headers()["content-type"],
      body: route.request().postData() || "",
    };
    return json(route, { success: true }, 201);
  });

  await page.goto("/dashboard/orders/ord_1");
  await page.getByRole("button", { name: /open dispute/i }).click();
  const dialog = page.getByRole("dialog", { name: /open a dispute/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/pauses escrow release/i)).toBeVisible();
  await dialog.getByLabel(/primary reason/i).selectOption("poor_quality");
  await dialog
    .getByLabel(/detailed description/i)
    .fill("The delivered files were incomplete.");
  await dialog.getByTestId("dispute-open-files").setInputFiles({
    name: "evidence.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("fake-pdf"),
  });
  await expect(dialog.getByText("evidence.pdf")).toBeVisible();
  await dialog.getByRole("button", { name: /submit dispute/i }).click();
  await expect.poll(() => submitted !== null).toBe(true);
  expect(submitted.contentType).toContain("multipart/form-data");
  expect(submitted.body).toContain("evidence.pdf");
  expect(submitted.body).toContain("The delivered files were incomplete.");
  await expect(
    page.getByText(/your dispute has been opened/i).first(),
  ).toBeVisible();
});

test("client dispute centre shows case history and lets the client reply with evidence", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  const richDispute = {
    ...dispute,
    reason: "poor_quality",
    description: "The delivered files were incomplete.",
    responseDeadline: future,
    reopenCount: 1,
    history: [
      {
        id: "ev_1",
        type: "opened",
        actor: "client",
        at: now,
        text: "The delivered files were incomplete.",
        attachments: [
          {
            id: "att_1",
            name: "brief.pdf",
            url: "https://example.com/brief.pdf",
            mediaType: "document",
          },
        ],
      },
      {
        id: "ev_2",
        type: "provider_response",
        actor: "provider",
        at: now,
        text: "Everything was uploaded on time.",
        attachments: [],
      },
    ],
  };
  await page.route("**/api/dispute**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "GET" && url.pathname === "/api/dispute") {
      return json(route, {
        data: [richDispute],
        meta: {
          page: 1,
          totalPages: 1,
          total: 1,
          counts: {
            all: 1,
            open: 1,
            in_review: 0,
            resolved: 0,
            cancelled: 0,
          },
        },
      });
    }
    return route.fallback();
  });
  let replyRequest = null;
  await page.route("**/api/dispute/dsp_1/client-response", (route) => {
    replyRequest = {
      contentType: route.request().headers()["content-type"],
      body: route.request().postData() || "",
    };
    return json(route, { success: true }, 201);
  });

  await page.goto("/dashboard/disputes");
  await expect(page.getByText(/agreed quality/i).first()).toBeVisible();
  await expect(page.getByText(/reopened/i).first()).toBeVisible();
  await expect(page.getByText(/everything was uploaded on time/i)).toBeVisible();
  await expect(page.getByText("brief.pdf")).toBeVisible();
  await expect(page.getByText(/provider response deadline/i)).toBeVisible();

  await page.getByRole("button", { name: /add reply or evidence/i }).click();
  const dialog = page.getByRole("dialog", {
    name: /add information to this dispute/i,
  });
  await dialog.getByLabel(/your reply/i).fill("The checklist is still missing.");
  await dialog.getByTestId("client-dispute-reply-files").setInputFiles({
    name: "follow-up.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("pdf"),
  });
  await dialog.getByRole("button", { name: /send reply/i }).click();
  await expect.poll(() => replyRequest !== null).toBe(true);
  expect(replyRequest.contentType).toContain("multipart/form-data");
  expect(replyRequest.body).toContain("follow-up.pdf");
  expect(replyRequest.body).toContain("The checklist is still missing.");
  await expect(page.getByText(/reply sent to the dispute/i)).toBeVisible();
});

test("client order detail explains escrow, cancellation and refund method, and reopening", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.route("**/api/order/client/ord_cancelled", (route) =>
    json(route, {
      ...orderDetail,
      id: "ord_cancelled",
      orderId: "ord_cancelled",
      status: "cancelled",
      cancellationReason: "Schedule changed",
      cancelledBy: "provider",
      cancelledAt: now,
      refundMethod: "credit",
      refundedAt: now,
    }),
  );

  await page.goto("/dashboard/orders/ord_cancelled");
  await expect(
    page.getByRole("heading", { name: /cancellation & refund/i }),
  ).toBeVisible();
  await expect(page.getByText("Schedule changed")).toBeVisible();
  await expect(
    page.getByRole("main").getByText(/account credit/i).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/this order was cancelled and any payment returned/i),
  ).toBeVisible();

  await page.goto("/dashboard/orders/ord_pending");
  await expect(
    page.getByText(/your payment is protected until/i),
  ).toBeVisible();
  await expect(
    page.getByText(/confirm delivery when you are satisfied/i),
  ).toBeVisible();

  await page.route("**/api/order/client/ord_reopen", (route) =>
    json(route, {
      ...orderDetail,
      id: "ord_reopen",
      orderId: "ord_reopen",
      status: "active",
      dispute: {
        id: "dsp_1",
        status: "resolved",
        resolution: "cancelled",
        reason: "poor_quality",
        description: "Earlier case.",
        createdAt: now,
        updatedAt: now,
      },
    }),
  );
  await page.goto("/dashboard/orders/ord_reopen");
  await expect(
    page.getByText(/reopening starts a fresh case/i),
  ).toBeVisible();
  await page.getByRole("button", { name: /reopen dispute/i }).click();
  await expect(
    page.getByRole("dialog", { name: /open a dispute/i }),
  ).toBeVisible();
});

test("provider cancelling an active order requires a reason, and an open dispute hides cancel", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/order/provider/ord_1", (route) =>
    json(route, {
      ...providerOrderDetail,
      status: "active",
      dispute: null,
    }),
  );
  let cancelPayload = null;
  await page.route("**/api/order/provider/ord_1/cancel", (route) => {
    cancelPayload = route.request().postDataJSON();
    return json(route, { success: true });
  });

  await page.goto("/dashboard/orders/ord_1");
  await page.getByRole("button", { name: /more actions #ord_1/i }).click();
  await page.getByRole("menuitem", { name: /^cancel order$/i }).click();
  const dialog = page.getByRole("dialog", { name: /cancel this order\?/i });
  await dialog.getByRole("button", { name: /cancel order and refund/i }).click();
  await expect(dialog.getByRole("alert")).toContainText(/add a short reason/i);
  expect(cancelPayload).toBeNull();
  await dialog.getByLabel(/reason \(required\)/i).fill("Schedule changed");
  await dialog.getByRole("button", { name: /cancel order and refund/i }).click();
  await expect.poll(() => cancelPayload?.reason).toBe("Schedule changed");

  await page.route("**/api/order/provider/ord_open_dispute", (route) =>
    json(route, {
      ...providerOrderDetail,
      id: "ord_open_dispute",
      orderId: "ord_open_dispute",
      status: "active",
      dispute: {
        id: "dsp_1",
        status: "open",
        reason: "poor_quality",
        description: "The work was incomplete.",
        responseDeadline: future,
        createdAt: now,
        updatedAt: now,
      },
    }),
  );
  await page.goto("/dashboard/orders/ord_open_dispute");
  await expect(
    page.getByRole("button", { name: /^cancel order$/i }),
  ).toHaveCount(0);
  await expect(page.getByText(/agreed quality/i).first()).toBeVisible();
  await expect(page.getByText(/response deadline/i).first()).toBeVisible();
  await expect(
    page.getByText(/this order has an open dispute/i),
  ).toHaveCount(0);
});

test("provider disputes page shows localised reason, client evidence and response deadline", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/dispute**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "GET" && url.pathname === "/api/dispute") {
      return json(route, {
        data: [
          {
            ...dispute,
            reason: "poor_quality",
            client: {
              id: "usr_2",
              name: "Carla Client",
              email: "client@example.com",
            },
            serviceTitle: "Relocation package",
            orderAmount: 49,
            currency: "eur",
            orderStatus: "pending_completion",
            responseDeadline: future,
            history: [
              {
                id: "ev_1",
                type: "opened",
                actor: "client",
                at: now,
                text: "The delivered files were incomplete.",
                attachments: [
                  {
                    id: "att_1",
                    name: "brief.pdf",
                    url: "https://example.com/brief.pdf",
                    mediaType: "document",
                  },
                ],
              },
            ],
          },
        ],
        meta: {
          page: 1,
          totalPages: 1,
          total: 1,
          counts: { all: 1, open: 1, in_review: 0, resolved: 0, cancelled: 0 },
        },
      });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/disputes");
  await expect(page.getByText(/agreed quality/i).first()).toBeVisible();
  await expect(page.getByText("poor_quality")).toHaveCount(0);
  await expect(page.getByText(/client@example.com/i)).toBeVisible();
  await expect(page.getByText(/relocation package/i).first()).toBeVisible();
  await expect(page.getByText(/response deadline:/i)).toBeVisible();
  await expect(page.getByText("brief.pdf")).toBeVisible();
  await page.getByRole("button", { name: /^respond$/i }).click();
  const dialog = page.getByRole("dialog", { name: /respond to this dispute/i });
  await expect(dialog.getByText(/0\/2000 characters/i)).toBeVisible();
});

test("admin dispute cards show context and support a partial refund", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  const adminDispute = {
    ...dispute,
    id: "dsp_1",
    orderId: "ord_1",
    orderStatus: "pending_completion",
    orderAmount: 25,
    currency: "eur",
    serviceTitle: "Visa consultation",
    client: { id: "usr_2", name: "Carla Client", email: "client@example.com" },
    provider: {
      id: 7,
      name: "Pia Provider",
      email: "provider@example.com",
      isVerified: true,
    },
    reason: "poor_quality",
    description: "The delivered files were incomplete.",
    status: "in_review",
    resolution: null,
    refundable: true,
    responseDeadline: future,
    orderReviewEndsAt: future,
    payment: {
      cardEuros: 25,
      creditEuros: 0,
      totalEuros: 25,
      refundedCardEuros: 0,
      refundedCreditEuros: 0,
      remainingEuros: 25,
    },
    providerCancelledOrders: 1,
    providerTotalOrders: 4,
    history: [
      {
        id: "ev_1",
        type: "opened",
        actor: "client",
        at: now,
        text: "The delivered files were incomplete.",
        attachments: [],
      },
      {
        id: "ev_2",
        type: "provider_response",
        actor: "provider",
        at: now,
        text: "I delivered the full checklist.",
        attachments: [],
      },
    ],
  };
  await page.route("**/api/dispute**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "GET" && url.pathname === "/api/dispute") {
      return json(route, {
        data: [adminDispute],
        meta: {
          page: 1,
          totalPages: 1,
          total: 1,
          counts: { all: 1, open: 0, in_review: 1, resolved: 0, cancelled: 0 },
        },
      });
    }
    return route.fallback();
  });
  let resolvePayload = null;
  await page.route("**/api/dispute/dsp_1/resolve", (route) => {
    resolvePayload = route.request().postDataJSON();
    return json(route, {
      success: true,
      refundId: "re_partial_1",
      refundMethod: "card",
      refundAmount: 5,
      payoutId: "po_1",
    });
  });

  await page.goto("/dashboard/disputes");
  await expect(page.getByText(/agreed quality/i).first()).toBeVisible();
  await expect(page.getByText(/client@example\.com/i)).toBeVisible();
  await expect(page.getByText(/visa consultation/i)).toBeVisible();
  await expect(page.getByText(/still refundable/i)).toBeVisible();
  await expect(
    page.getByText(/provider cancellations: 1 of 4 orders/i),
  ).toBeVisible();
  await expect(page.getByText(/i delivered the full checklist/i)).toBeVisible();
  const orderLink = page.getByRole("link", { name: /view order record/i });
  await expect(orderLink).toHaveAttribute(
    "href",
    /\/dashboard\/orders\?order=ord_1$/,
  );

  await page.getByRole("button", { name: /^resolve$/i }).click();
  const dialog = page.getByRole("dialog", { name: /resolve dispute/i });
  await expect(dialog.getByLabel(/resolution/i)).toHaveValue("buyer_won");
  await dialog.getByLabel(/resolution/i).selectOption("partial_refund");
  await dialog.getByLabel(/refund amount/i).fill("5");
  await dialog.locator("textarea").fill("Partial refund agreed.");
  await dialog.getByRole("button", { name: /confirm resolution/i }).click();
  await expect.poll(() => resolvePayload).toMatchObject({
    resolution: "partial_refund",
    refundAmount: 5,
    note: "Partial refund agreed.",
  });
  await expect(
    page.getByText(/refund re_partial_1 created/i),
  ).toBeVisible();
});

test("admin order link filters the order registry by order id", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin" });
  let seenOrderFilter = null;
  await page.route("**/api/order/admin**", (route) => {
    const url = new URL(route.request().url());
    seenOrderFilter = url.searchParams.get("orderId");
    return json(route, {
      data: [
        {
          orderId: "ord_disputed_admin",
          serviceType: "oneTime",
          serviceTitle: "Disputed Admin Service",
          client: { name: "Carla Client", email: "client@example.com" },
          amount: 49,
          currency: "eur",
          status: "active",
          createdAt: now,
          updatedAt: now,
        },
      ],
      meta: { page: 1, totalPages: 1, total: 1 },
    });
  });

  await page.goto("/dashboard/orders?order=ord_disputed_admin");
  await expect.poll(() => seenOrderFilter).toBe("ord_disputed_admin");
  await expect(
    page.getByText("Disputed Admin Service").filter({ visible: true }).first(),
  ).toBeVisible();
});
