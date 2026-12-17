import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  providerOrderDetail,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

test("client order conversation opens the order thread and mobile back closes it", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/orders");

  const conversationLink = page
    .locator('a[href="/dashboard/messages?order=ord_1"]')
    .first();
  await expect(conversationLink).toHaveAttribute(
    "href",
    /\/dashboard\/messages\?order=ord_1$/,
  );

  const startOrderThread = page.waitForRequest(
    (request) =>
      request.url().endsWith("/chat/conversations/order/ord_1") &&
      request.method() === "POST",
  );
  await conversationLink.click();
  await startOrderThread;
  await expect(page).toHaveURL(/\/dashboard\/messages\?order=ord_1$/);
  await expect(
    page
      .getByRole("region", { name: /conversation thread/i })
      .getByText(/hello, i can help with that/i),
  ).toBeVisible();

  await page.getByRole("button", { name: /back to conversations/i }).click();
  await expect(page).not.toHaveURL(/order=ord_1/);
  await expect(
    page.getByRole("button", { name: /pia provider/i }).first(),
  ).toBeVisible();
});

test("client order detail shows the package and no missing-client placeholder", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.goto("/dashboard/orders/ord_1");

  await expect(
    page.getByRole("heading", { name: /relocation package/i }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /go to conversation/i }),
  ).toHaveAttribute("href", /\/dashboard\/messages\?order=ord_1$/);
  await expect(page.getByText(/^package \/ cohort$/i)).toBeVisible();
  await expect(page.getByText(/^basic$/i).first()).toBeVisible();
  await expect(
    page.getByText(/client details are not attached to this order/i),
  ).toHaveCount(0);
});

test("client can attach a file in messages without typing text", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.goto("/dashboard/messages");
  await page.getByRole("button", { name: /pia provider/i }).first().click();
  await expect(
    page.getByRole("region", { name: /conversation thread/i }),
  ).toBeVisible();

  const fileInput = page.locator('form input[type="file"]');
  await fileInput.setInputFiles({
    name: "claim.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("pdf"),
  });

  const sendRequest = page.waitForRequest(
    (request) =>
      /\/chat\/conversations\/conv_1\/messages$/.test(request.url()) &&
      request.method() === "POST",
  );
  await expect(page.getByRole("button", { name: /^send$/i })).toBeEnabled();
  await page.getByRole("button", { name: /^send$/i }).click();
  await sendRequest;

  await expect(page.getByText("claim.pdf").first()).toBeVisible();
  await expect(page.getByLabel(/^message$/i)).toHaveValue("");
});

test("client verification downloads documents through the authenticated API", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.route("**/api/verification-requests/client/profile", (route) =>
    json(route, {
      success: true,
      data: [
        {
          id: "req_1",
          type: "identity",
          status: "approved",
          adminNote: null,
          assets: [
            {
              id: 42,
              url: "https://internal.localstack/private/passport.pdf",
              label: "passport.pdf",
              mediaType: "application/pdf",
            },
          ],
        },
      ],
    }),
  );
  let downloadUrl = "";
  await page.route(
    "**/api/verification-requests/req_1/assets/42/download",
    (route) => {
      downloadUrl = route.request().url();
      return route.fulfill({
        status: 200,
        contentType: "application/pdf",
        body: "%PDF-1.4 fixture",
      });
    },
  );

  await page.goto("/dashboard/verification");
  await expect(
    page.getByRole("heading", { name: /identity verification/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: /passport\.pdf/i }).click();
  await expect
    .poll(() => downloadUrl)
    .toContain("/api/verification-requests/req_1/assets/42/download");
});

test("client orders search is sent to the API", async ({ page }) => {
  await installApiMocks(page, { role: "client" });
  await page.goto("/dashboard/orders");
  await expect(
    page.getByRole("link", { name: /relocation package/i }).first(),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /needs attention/i })).toBeVisible();

  const searchRequest = page.waitForRequest(
    (request) =>
      request.url().includes("/order/client/getAll") &&
      request.url().includes("search=visa"),
  );
  const filtersButton = page.getByRole("button", { name: /^filters/i });
  if (await filtersButton.isVisible()) {
    await filtersButton.click();
  }
  await page.getByLabel(/search orders/i).fill("visa");
  await searchRequest;
  await expect(page).toHaveURL(/[?&]q=visa/);
  await expect(
    page.getByRole("link", { name: /^visa consultation$/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^relocation package$/i }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /clear filters/i }),
  ).toBeVisible();
});

test("client delivery confirmation error stays visible inside the dialog", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.route("**/api/order/client/ord_pending/confirm", (route) =>
    json(route, { message: "Wallet service unavailable" }, 500),
  );
  await page.goto("/dashboard/orders/ord_pending");
  await page.getByRole("button", { name: /confirm delivery/i }).click();
  const dialog = page.getByRole("dialog", {
    name: /confirm delivery and release funds/i,
  });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /release funds/i }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    /wallet service unavailable/i,
  );
  await expect(dialog).toBeVisible();
});

test("client dispute dialog keeps the description when submission fails", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.route("**/api/dispute", (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return json(route, { message: "Dispute service unavailable" }, 500);
  });
  await page.goto("/dashboard/orders/ord_1");
  await page.getByRole("button", { name: /open dispute/i }).click();
  const dialog = page.getByRole("dialog", { name: /open a dispute/i });
  const layout = await dialog.evaluate((element) => {
    const overlay = element.parentElement;
    const overlayRect = overlay?.getBoundingClientRect();
    return {
      portaledToBody: overlay?.parentElement === document.body,
      overlayFillsViewport:
        Boolean(overlayRect) &&
        Math.abs(overlayRect.height - window.innerHeight) <= 2,
      fitsViewport:
        element.getBoundingClientRect().bottom <= window.innerHeight + 1,
    };
  });
  expect(layout.portaledToBody).toBe(true);
  expect(layout.overlayFillsViewport).toBe(true);
  expect(layout.fitsViewport).toBe(true);
  await dialog.getByLabel(/primary reason/i).selectOption("poor_quality");
  await dialog
    .getByLabel(/detailed description/i)
    .fill("The delivered files were incomplete.");
  await dialog.getByRole("button", { name: /submit dispute/i }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("alert")).toContainText(
    /dispute service unavailable/i,
  );
  await expect(dialog.getByLabel(/detailed description/i)).toHaveValue(
    "The delivered files were incomplete.",
  );
});

test("provider order detail shows a retry state when loading fails", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/order/provider/ord_1", (route) =>
    json(route, { message: "Order API unavailable" }, 500),
  );
  await page.goto("/dashboard/orders/ord_1");
  await expect(
    page.getByRole("heading", { name: /we could not load this order/i }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /try again/i })).toBeVisible();
});

test("provider delivery note creates the order conversation and posts the note", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/order/provider/ord_1", (route) =>
    json(route, { ...providerOrderDetail, status: "active" }),
  );
  let conversationStarted = false;
  let notePayload = null;
  let closedOrder = false;
  await page.route("**/api/chat/conversations/order/ord_1", (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    conversationStarted = true;
    return json(route, { id: "conv_1" }, 201);
  });
  await page.route("**/api/chat/conversations/conv_1/messages", (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    notePayload = route.request().postDataJSON();
    return json(
      route,
      {
        id: "msg_note",
        body: notePayload?.body || "",
        senderId: 7,
        timestamp: String(Date.now()),
        seen: false,
      },
      201,
    );
  });
  await page.route("**/api/order/serviceProvider/close/ord_1", (route) => {
    closedOrder = true;
    return json(route, { success: true });
  });

  await page.goto("/dashboard/orders/ord_1");
  await page.getByRole("button", { name: /deliver order/i }).click();
  const dialog = page.getByRole("dialog", {
    name: /submit your delivery/i,
  });
  await dialog
    .getByLabel(/delivery note/i)
    .fill("Uploaded the checklist and final files.");
  await dialog.getByRole("button", { name: /confirm delivery/i }).click();

  await expect.poll(() => conversationStarted).toBe(true);
  await expect.poll(() => closedOrder).toBe(true);
  expect(notePayload?.body).toContain(
    "Delivery note: Uploaded the checklist and final files.",
  );
  await expect(page.getByText(/delivery submitted/i).first()).toBeVisible();
});

test("provider notifications mark all updates the global unread badge", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/notifications");
  await expect(page.getByText(/1 unread/i).first()).toBeVisible();
  const bell = page
    .getByRole("button", { name: /open notifications/i })
    .first();
  await expect(bell).toContainText("1");

  const markAllRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith("/notification/markAllAsRead") &&
      request.method() === "PUT",
  );
  await page.getByRole("button", { name: /mark all as read/i }).click();
  await markAllRequest;
  await expect(
    page.getByRole("button", { name: /^undo mark all as read$/i }),
  ).toBeVisible();

  await expect(page.getByText(/0 unread/i).first()).toBeVisible();
  await expect(bell).not.toContainText("1");
});

test("provider representative gets read-only team controls", async ({ page }) => {
  await installApiMocks(page, { role: "provider_rep" });
  const apiPaths = [];
  page.on("request", (request) => {
    try {
      apiPaths.push(new URL(request.url()).pathname);
    } catch {
      // Ignore non-HTTP requests.
    }
  });

  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: /welcome back, jonas/i }),
  ).toBeVisible();
  const sidebar = page.locator("#ga-portal-sidebar");
  await expect(sidebar.getByRole("link", { name: /^team$/i })).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: /^finance$/i })).toHaveCount(0);
  expect(
    apiPaths.filter((path) => path.startsWith("/api/payouts/provider")),
  ).toEqual([]);

  await page.goto("/dashboard/team");
  await expect(
    page.getByRole("heading", { level: 1, name: /^team$/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/only the owner can manage the team/i).first(),
  ).toBeVisible();
  expect(apiPaths).not.toContain("/api/team");

  await page.goto("/dashboard/finance");
  await expect(
    page.getByRole("heading", { level: 1, name: /^finance$/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/you don't have finance access/i).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /withdraw funds/i }),
  ).toHaveCount(0);
  expect(
    apiPaths.filter((path) => path.startsWith("/api/payouts/provider")),
  ).toEqual([]);

  await page.goto("/dashboard/services");
  await expect(
    page.getByRole("heading", { name: /my services/i }).first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^pause$/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^edit$/i }).first()).toBeVisible();

  await page.goto("/dashboard/services/srv_1");
  await expect(
    page.getByRole("heading", { level: 1, name: /relocation package/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /pause listing/i }),
  ).toHaveCount(0);

  await page.goto("/dashboard/settings");
  await expect(
    page.getByText(/only the provider owner account can set up or disable/i),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /set up authenticator app/i }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /payment & billing/i }).click();
  await expect(
    page.getByText(/only the provider owner account can view or change payout/i),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /save payout details/i }),
  ).toHaveCount(0);
});

test("provider verification blocks resubmitting a pending identity", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/verification-requests/provider/profile", (route) =>
    json(route, {
      success: true,
      data: [
        {
          id: "req_pending",
          type: "identity",
          status: "pending",
          adminNote: null,
          assets: [],
        },
      ],
    }),
  );
  await page.goto("/dashboard/verification");
  await expect(
    page.getByText(/this verification is already under review/i).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /submit for review/i }),
  ).toBeDisabled();
});

test("timeline dialog explains a missing registration deadline", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_timeline/timelines");
  await page.getByRole("button", { name: /create a timeline/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/choose a registration deadline/i),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /create timeline/i }),
  ).toBeDisabled();
});

test("client pages remain free of horizontal scroll at 320px", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 320, height: 720 });
  for (const path of [
    "/dashboard/orders",
    "/dashboard/messages",
    "/dashboard/finance",
    "/dashboard/verification",
  ]) {
    await page.goto(path);
    await expectNoHorizontalScroll(page);
  }
});

test("review notification opens the service review section and enables reviewing", async ({
  page,
}) => {
  await installApiMocks(page, {
    role: "client",
    reviewEligible: true,
    notifications: [
      {
        id: "notif_review",
        title: "Leave a review for Relocation package",
        message:
          'Your order ord_1 for service "Relocation package" is complete. Leave a review and share your experience with other clients.',
        type: "info",
        category: "orders",
        tag: "review",
        isRead: false,
        createdAt: "2026-11-30T10:00:00.000Z",
        url: "/service/srv_1#reviews",
        link: "/service/srv_1#reviews",
        linkType: "service",
        metadata: { serviceId: "srv_1", orderId: "ord_1" },
      },
    ],
  });

  await page.goto("/dashboard/notifications");
  await expect(
    page.getByText("Leave a review for Relocation package"),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^open$/i })).toHaveCount(0);
  const titleLink = page.getByRole("link", {
    name: /leave a review for relocation package/i,
  });
  await expect(titleLink).toHaveAttribute("href", "/service/srv_1#reviews");
  await titleLink.click();

  await expect(page).toHaveURL(/\/service\/srv_1#reviews$/);
  await expect(
    page.getByRole("button", { name: /leave a review/i }),
  ).toBeVisible();
  await expect(page.locator("#reviews")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const section = document.getElementById("reviews");
        if (!section) return false;
        const rect = section.getBoundingClientRect();
        return rect.top < window.innerHeight && rect.bottom > 0;
      }),
    )
    .toBe(true);
});

test("an active order without an eligible status cannot leave a review", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client", reviewEligible: false });
  await page.route("**/api/order/client/checkIfBought/srv_1", (route) =>
    json(route, ["var_1"]),
  );
  await page.goto("/service/srv_1");
  await expect(
    page.getByRole("heading", { level: 1, name: /relocation package/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /leave a review/i }),
  ).toHaveCount(0);
});
