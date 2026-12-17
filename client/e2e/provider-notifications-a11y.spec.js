import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

test("notifications map order completion correctly, format IDs, compact controls and undo mark-all", async ({ page }) => {
  const settingsRequests = [];
  page.on("request", (request) => {
    try {
      const url = new URL(request.url());
      if (
        url.pathname === "/api/settings/provider" &&
        request.method() === "GET"
      ) {
        settingsRequests.push(url.pathname);
      }
    } catch {
      // Ignore non-HTTP requests.
    }
  });
  await installApiMocks(page, {
    role: "provider",
    notifications: [
      {
        id: 1,
        title: "Order completed",
        message:
          'Successfully completed order ABrIL of service "Visa". Your money will be available to checkout shortly',
        type: "info",
        category: "orders",
        tag: "service_created",
        isRead: false,
        isUrgent: true,
        createdAt: new Date().toISOString(),
        link: "/dashboard/orders/ABrIL",
        linkType: "order",
        metadata: { orderId: "ABrIL" },
        chips: ["Order ABrIL", "Online"],
        actions: [
          {
            id: "viewOrder",
            label: "View order",
            link: "/dashboard/orders/ABrIL",
            tone: "primary",
          },
        ],
        details: [
          { label: "Service", value: "Visa" },
          { label: "Release note", value: "Escrow released after review window" },
        ],
      },
      {
        id: 2,
        title: "New message",
        message: "Carla sent a message",
        type: "info",
        category: "orders",
        isRead: false,
        createdAt: new Date().toISOString(),
        link: "/dashboard/messages",
        linkType: "message",
      },
    ],
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/notifications", {
    heading: /notifications/i,
    enforceWidth: true,
  });
  const firstCard = page.locator(".ga-notif-card").first();
  await expect(firstCard).toBeVisible();
  // The provider shell may hydrate its interface language once on mount; the
  // notification feed itself must not fetch provider settings on load/reload.
  expect(
    settingsRequests.length,
    "notification feed must not add GET /settings/provider requests",
  ).toBeLessThanOrEqual(1);
  const settingsRequestsAfterLoad = settingsRequests.length;

  await expect(firstCard.locator(".ga-notif-tag")).toHaveText(/order completed/i);
  await expect(firstCard).toContainText("#ABrIL");
  await expect(firstCard).not.toContainText("available to checkout shortly");
  await expect(firstCard).toContainText(
    /available in your provider balance after the review window/i,
  );
  await expect(firstCard.locator(".ga-notif-urgent")).toContainText(/urgent/i);
  await expect(firstCard.locator(".ga-notif-chip")).toHaveText([
    "Order #ABrIL",
    "Online",
  ]);
  await expect(
    firstCard.getByRole("link", { name: /order completed/i }),
  ).toHaveAttribute("href", "/dashboard/orders/ABrIL");
  await expect(
    firstCard.getByRole("link", { name: /view order/i }),
  ).toHaveAttribute("href", "/dashboard/orders/ABrIL");
  await expect(firstCard.getByRole("link", { name: /^open$/i })).toHaveCount(0);
  await expect(firstCard.getByRole("button", { name: /^open$/i })).toHaveCount(0);

  const detailsToggle = firstCard.getByRole("button", { name: /^details$/i });
  await expect(detailsToggle).toHaveAttribute("aria-expanded", "false");
  await detailsToggle.click();
  await expect(
    firstCard.getByRole("button", { name: /^hide details$/i }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(firstCard.locator(".ga-notif-details")).toContainText("Visa");
  await expect(firstCard.locator(".ga-notif-details")).not.toContainText(/escrow/i);

  const firstCardTop = await firstCard.evaluate(
    (el) => el.getBoundingClientRect().top,
  );
  expect(firstCardTop).toBeLessThan(340);

  await page.getByRole("button", { name: /^mark all as read$/i }).click();
  const undoStatus = page
    .getByRole("status")
    .filter({ hasText: /all notifications marked as read\./i });
  await expect(undoStatus).toBeVisible();
  await expect(undoStatus.getByRole("button")).toHaveCount(0);
  const undoButton = page.getByRole("button", {
    name: /^undo mark all as read$/i,
  });
  await expect(undoButton).toBeVisible();

  const undoRequestPromise = page.waitForRequest(
    (request) =>
      request.url().endsWith("/notification/updateRead") &&
      request.method() === "PUT",
  );
  await undoButton.click();
  const undoRequest = await undoRequestPromise;
  const undoPayload = undoRequest.postDataJSON();
  expect(undoPayload.markAs).toBe("unread");
  expect(undoPayload.notificationIds.map(String).sort()).toEqual(["1", "2"]);
  await expect(undoStatus).toHaveCount(0);
  expect(settingsRequests.length).toBe(settingsRequestsAfterLoad);

  await expect(page.getByRole("button", { name: /preferences/i })).toHaveCount(0);
  const settingsLink = page.getByRole("link", {
    name: /notification settings/i,
  });
  await expect(settingsLink).toHaveAttribute(
    "href",
    "/dashboard/settings?section=notifications",
  );
  await settingsLink.click();
  await expect(page).toHaveURL(/\/dashboard\/settings\?section=notifications$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const switches = page.getByRole("switch");
  await expect(switches).toHaveCount(6);
  for (let index = 0; index < 6; index += 1) {
    const box = await switches.nth(index).boundingBox();
    expect(box?.height || 0).toBeGreaterThanOrEqual(44);
    expect(box?.width || 0).toBeGreaterThanOrEqual(44);
  }
  await expect(
    page.getByText(/these settings apply to everyone on your provider account/i),
  ).toBeVisible();
});
