import { test, expect } from "@playwright/test";
import { installApiMocks, settings } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

test("notifications map order completion correctly, format IDs, compact controls and undo mark-all", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  let items = [
    {
      id: 1,
      title: "Order completed",
      message: "Successfully completed order ABrIL of service \"Visa\". Your money will be available to checkout shortly",
      type: "info",
      category: "orders",
      tag: "service_created",
      isRead: false,
      createdAt: new Date().toISOString(),
      link: "/dashboard/orders/ABrIL",
      linkType: "order",
      metadata: { orderId: "ABrIL" },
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
  ];
  const updates = [];
  await page.route("**/api/settings/provider", (route) => json(route, settings));
  await page.route("**/api/notification**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (path.endsWith("/markAllAsRead") && request.method() === "PUT") {
      items = items.map((item) => ({ ...item, isRead: true }));
      return json(route, { success: true });
    }
    if (path.endsWith("/updateRead") && request.method() === "PUT") {
      const payload = request.postDataJSON();
      updates.push(payload);
      const ids = new Set((payload.notificationIds || []).map(String));
      const isRead = payload.markAs !== "unread";
      items = items.map((item) => (ids.has(String(item.id)) ? { ...item, isRead } : item));
      return json(route, { success: true });
    }
    if (path.endsWith("/notification")) {
      const isRead = url.searchParams.get("isRead");
      const list = isRead === "false" ? items.filter((item) => !item.isRead) : items;
      return json(route, {
        notifications: list,
        meta: { total: list.length, pages: 1, unread: items.filter((item) => !item.isRead).length },
      });
    }
    return json(route, { success: true });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/notifications", { heading: /notifications/i });
  await expect(page.locator(".ga-notif-tag").first()).toHaveText(/order completed/i);
  await expect(page.locator(".ga-notif-card").first()).toContainText("#ABrIL");
  await expect(page.locator(".ga-notif-card").first()).not.toContainText("available to checkout shortly");
  const firstCardTop = await page.locator(".ga-notif-card").first().evaluate((el) => el.getBoundingClientRect().top);
  expect(firstCardTop).toBeLessThan(340);

  await page.getByRole("button", { name: /preferences/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("switch")).toHaveCount(6);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: /mark all read/i }).click();
  await expect(page.getByRole("status").filter({ has: page.getByRole("button", { name: /^undo$/i }) })).toBeVisible();
  await page.getByRole("button", { name: /^undo$/i }).click();
  await expect.poll(() => updates.some((item) => item.markAs === "unread" && item.notificationIds.includes(1))).toBe(true);
});
