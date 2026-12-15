import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  providerProfile,
  clientProfile,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const orderContext = {
  orderId: "ord_1",
  serviceId: "srv_1",
  serviceTitle: "Relocation package",
  serviceType: "oneTime",
  optionLabel: "Basic",
  amount: 49,
  currency: "eur",
  status: "active",
  dueAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
  provider: { id: 7, name: "Pia Provider" },
  client: { id: "usr_2", name: "Carla Client", email: "client@example.com" },
};

const baseTime = Date.now() - 60_000;

test("provider order chat separates sent and received messages, shows sent/seen, downloads documents and opens the order", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  // Real /auth/profile hash-encodes the id, while message senderIds stay
  // numeric. This guards against matching the hashed profile id.
  await page.route("**/api/auth/profile", (route) =>
    json(route, { ...providerProfile, id: "hashed-provider-7" }),
  );

  const messages = [
    {
      id: "msg_client_1",
      body: "Here is the checklist for my one-time service.",
      senderId: 2,
      sender: {
        id: 2,
        name: "Carla Client",
        email: "client@example.com",
        role: "client",
      },
      timestamp: String(baseTime),
      seen: true,
      attachments: [
        {
          id: "att_received",
          name: "checklist.pdf",
          size: 2048,
          mediaType: "document",
          mimeType: "application/pdf",
          url: "/api/media/attachment/received-token",
        },
      ],
    },
    {
      id: "msg_provider_seen",
      body: "I have reviewed your checklist.",
      senderId: 7,
      sender: {
        id: 7,
        name: "Pia Provider",
        email: "provider@example.com",
        role: "service_provider_root",
      },
      timestamp: String(baseTime + 1000),
      seen: true,
    },
    {
      id: "msg_provider_sent",
      body: "The next step is the appointment booking.",
      senderId: 7,
      sender: {
        id: 7,
        name: "Pia Provider",
        email: "provider@example.com",
        role: "service_provider_root",
      },
      timestamp: String(baseTime + 2000),
      seen: false,
    },
  ];

  const listRow = {
    id: "conv_order",
    context: "order",
    orderId: "ord_1",
    order: orderContext,
    participants: [messages[0].sender],
    lastMessage: messages[2],
    messageCount: messages.length,
    unread: 1,
    updatedAt: new Date().toISOString(),
  };
  const thread = {
    id: "conv_order",
    context: "order",
    orderId: "ord_1",
    order: orderContext,
    participants: [messages[0].sender],
    conversation: messages,
    updatedAt: new Date().toISOString(),
  };

  await page.route("**/api/chat/conversations", (route) =>
    json(route, { data: [listRow] }),
  );
  await page.route("**/api/chat/conversations/conv_order", (route) =>
    json(route, thread),
  );
  await page.route("**/api/chat/conversations/conv_order/messages", (route) => {
    const payload = route.request().postDataJSON() || {};
    return json(
      route,
      {
        id: "msg_provider_new",
        body: payload.body || "",
        senderId: 7,
        timestamp: String(Date.now()),
        seen: false,
      },
      201,
    );
  });
  await page.context().route("**/api/media/attachment/**", (route) => {
    const filename = route.request().url().includes("client-token")
      ? "plan.pdf"
      : "checklist.pdf";
    return route.fulfill({
      status: 200,
      contentType: "application/pdf",
      headers: {
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
      body: "%PDF-1.4 fixture",
    });
  });

  await page.goto("/dashboard/messages");
  await page.getByRole("button", { name: /carla client/i }).first().click();

  const clientRow = page.locator(
    '[data-testid="chat-message"][data-message-id="msg_client_1"]',
  );
  const seenRow = page.locator(
    '[data-testid="chat-message"][data-message-id="msg_provider_seen"]',
  );
  const sentRow = page.locator(
    '[data-testid="chat-message"][data-message-id="msg_provider_sent"]',
  );

  await expect(clientRow).toBeVisible();
  await expect(clientRow).toHaveAttribute("data-mine", "false");
  await expect(clientRow).toHaveCSS("justify-content", /start/);
  await expect(seenRow).toHaveAttribute("data-mine", "true");
  await expect(seenRow).toHaveCSS("justify-content", /end/);
  await expect(sentRow).toHaveAttribute("data-mine", "true");

  await expect(seenRow.getByText("Seen", { exact: true })).toBeVisible();
  await expect(sentRow.getByText("Sent", { exact: true })).toBeVisible();
  await expect(clientRow.getByText(/^(Sent|Seen)$/)).toHaveCount(0);

  const documentLink = clientRow.getByRole("link", {
    name: /checklist\.pdf/i,
  });
  await expect(documentLink).toHaveAttribute(
    "href",
    "/api/media/attachment/received-token",
  );
  await expect(documentLink).toHaveAttribute("download", "checklist.pdf");
  const downloadPromise = page.waitForEvent("download");
  await documentLink.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("checklist.pdf");

  await page.getByPlaceholder(/write a message/i).fill("New reply from provider");
  await page.getByRole("button", { name: /^send$/i }).click();
  const newRow = page.locator(
    '[data-testid="chat-message"][data-message-id="msg_provider_new"]',
  );
  await expect(newRow).toHaveAttribute("data-mine", "true");
  await expect(newRow).toContainText("New reply from provider");
  await expect(newRow.getByText("Sent", { exact: true })).toBeVisible();

  const orderLink = page
    .getByRole("main")
    .getByRole("link", { name: /#ord_1/i })
    .first();
  await expect(page.getByText(/complete by/i).first()).toBeVisible();
  await expect(orderLink).toHaveAttribute("href", "/dashboard/orders/ord_1");
  await orderLink.click();
  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
});

test("client order chat separates sent and received messages, shows sent/seen, downloads documents and opens the order", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.route("**/api/auth/profile", (route) =>
    json(route, { ...clientProfile, id: "hashed-client-2" }),
  );

  const messages = [
    {
      id: "msg_provider_1",
      body: "Here is your relocation plan.",
      senderId: 7,
      sender: {
        id: 7,
        name: "Pia Provider",
        email: "provider@example.com",
        role: "service_provider_root",
      },
      timestamp: String(baseTime),
      seen: true,
      attachments: [
        {
          id: "att_plan",
          name: "plan.pdf",
          size: 4096,
          mediaType: "document",
          mimeType: "application/pdf",
          url: "/api/media/attachment/client-token",
        },
      ],
    },
    {
      id: "msg_client_seen",
      body: "Thanks, I have received the plan.",
      senderId: 2,
      timestamp: String(baseTime + 1000),
      seen: true,
    },
    {
      id: "msg_client_sent",
      body: "Can we book the next step?",
      senderId: 2,
      timestamp: String(baseTime + 2000),
      seen: false,
    },
  ];

  const listRow = {
    id: "conv_client_order",
    context: "order",
    orderId: "ord_1",
    order: orderContext,
    participants: [
      {
        id: 7,
        name: "Pia Provider",
        email: "provider@example.com",
        role: "service_provider_root",
      },
    ],
    lastMessage: messages[2],
    messageCount: messages.length,
    unread: 0,
    updatedAt: new Date().toISOString(),
  };
  const thread = {
    id: "conv_client_order",
    context: "order",
    orderId: "ord_1",
    order: orderContext,
    participants: listRow.participants,
    conversation: messages,
    updatedAt: new Date().toISOString(),
  };

  await page.route("**/api/chat/conversations", (route) =>
    json(route, { data: [listRow] }),
  );
  await page.route("**/api/chat/conversations/conv_client_order", (route) =>
    json(route, thread),
  );
  await page.route(
    "**/api/chat/conversations/conv_client_order/messages",
    (route) => {
      const payload = route.request().postDataJSON() || {};
      return json(
        route,
        {
          id: "msg_client_new",
          body: payload.body || "",
          senderId: 2,
          timestamp: String(Date.now()),
          seen: false,
        },
        201,
      );
    },
  );

  await page.goto("/dashboard/messages");
  await page.getByRole("button", { name: /pia provider/i }).first().click();

  const receivedRow = page.locator(
    '[data-testid="chat-message"][data-message-id="msg_provider_1"]',
  );
  const seenRow = page.locator(
    '[data-testid="chat-message"][data-message-id="msg_client_seen"]',
  );
  const sentRow = page.locator(
    '[data-testid="chat-message"][data-message-id="msg_client_sent"]',
  );

  await expect(receivedRow).toHaveAttribute("data-mine", "false");
  await expect(receivedRow).toHaveCSS("justify-content", /start/);
  await expect(seenRow).toHaveAttribute("data-mine", "true");
  await expect(seenRow).toHaveCSS("justify-content", /end/);
  await expect(sentRow).toHaveAttribute("data-mine", "true");

  await expect(seenRow.getByText("Seen", { exact: true })).toBeVisible();
  await expect(sentRow.getByText("Sent", { exact: true })).toBeVisible();
  await expect(receivedRow.getByText(/^(Sent|Seen)$/)).toHaveCount(0);

  const documentLink = receivedRow.getByRole("link", { name: /plan\.pdf/i });
  await expect(documentLink).toHaveAttribute(
    "href",
    "/api/media/attachment/client-token",
  );
  await expect(documentLink).toHaveAttribute("download", "plan.pdf");
  const downloadPromise = page.waitForEvent("download");
  await documentLink.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("plan.pdf");

  await page.getByPlaceholder(/write a message/i).fill("Client follow-up");
  await page.getByRole("button", { name: /^send$/i }).click();
  const newRow = page.locator(
    '[data-testid="chat-message"][data-message-id="msg_client_new"]',
  );
  await expect(newRow).toHaveAttribute("data-mine", "true");
  await expect(newRow).toContainText("Client follow-up");
  await expect(newRow.getByText("Sent", { exact: true })).toBeVisible();

  const orderLink = page.getByRole("link", { name: /view order/i }).first();
  await expect(orderLink).toHaveAttribute("href", "/dashboard/orders/ord_1");
  await orderLink.click();
  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
});
