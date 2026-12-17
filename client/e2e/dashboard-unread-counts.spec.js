import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

const ROLE_MATRIX = [
  {
    role: "client",
    sidebarId: "dashboard-sidebar",
    notifications: 2,
    messages: 1,
  },
  {
    role: "admin",
    sidebarId: "dashboard-sidebar",
    profile: { unReadNotifications: 3 },
    notifications: 3,
    messages: null,
  },
  {
    role: "super_admin",
    sidebarId: "dashboard-sidebar",
    profile: { unReadNotifications: 4 },
    notifications: 4,
    messages: null,
  },
  {
    role: "provider",
    sidebarId: "ga-portal-sidebar",
    notifications: 1,
    messages: 1,
  },
  {
    role: "provider_rep",
    sidebarId: "ga-portal-sidebar",
    notifications: 1,
    messages: 1,
  },
];

for (const entry of ROLE_MATRIX) {
  test(`${entry.role} dashboard sidebar shows unread notification and message counts`, async ({
    page,
  }) => {
    const conversationRequests = [];
    page.on("request", (request) => {
      try {
        if (new URL(request.url()).pathname === "/api/chat/conversations") {
          conversationRequests.push(request.url());
        }
      } catch {
        // Ignore non-HTTP requests.
      }
    });
    await installApiMocks(page, {
      role: entry.role,
      profile: entry.profile,
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard");

    const sidebar = page.locator(`#${entry.sidebarId}`);
    const notifications = sidebar.locator(
      'a[href="/dashboard/notifications"]',
    );
    await expect(notifications).toBeVisible();
    const notificationBadge = notifications.locator(
      '[data-unread-badge="true"]',
    );
    await expect(notificationBadge).toHaveText(String(entry.notifications));
    await expect(notificationBadge).toHaveAttribute(
      "aria-label",
      `${entry.notifications} unread`,
    );
    await expect(notificationBadge).toHaveAttribute("aria-live", "polite");
    await expect(notifications).toHaveAccessibleName(
      new RegExp(`${entry.notifications} unread`, "i"),
    );

    const messages = sidebar.locator('a[href="/dashboard/messages"]');
    if (entry.messages == null) {
      await expect(messages).toHaveCount(0);
      // Roles without a Messages tab never fetch the conversation list.
      await page.waitForTimeout(100);
      expect(conversationRequests).toEqual([]);
    } else {
      await expect(messages).toBeVisible();
      const messageBadge = messages.locator('[data-unread-badge="true"]');
      await expect(messageBadge).toHaveText(String(entry.messages));
      await expect(messageBadge).toHaveAttribute(
        "aria-label",
        `${entry.messages} unread`,
      );
      await expect(messageBadge).toHaveAttribute("aria-live", "polite");
      await expect(messages).toHaveAccessibleName(
        new RegExp(`${entry.messages} unread`, "i"),
      );
    }

    // The badge sits at the row end, after the tab label.
    const row = await notifications.evaluate((el) => {
      const badge = el.querySelector('[data-unread-badge="true"]');
      const labelText = el.textContent.replace(badge?.textContent || "", "");
      const label = Array.from(el.querySelectorAll("span")).find(
        (span) => span.textContent.trim() === labelText.trim(),
      );
      const labelRect = label?.getBoundingClientRect();
      const badgeRect = badge?.getBoundingClientRect();
      const rowRect = el.getBoundingClientRect();
      return {
        hasLabel: Boolean(labelRect && badgeRect),
        afterLabel: Boolean(
          labelRect && badgeRect && badgeRect.left >= labelRect.right - 1,
        ),
        rowEnd: Boolean(badgeRect && badgeRect.right <= rowRect.right + 1),
      };
    });
    expect(row.hasLabel).toBe(true);
    expect(row.afterLabel).toBe(true);
    expect(row.rowEnd).toBe(true);
  });
}

test("sidebar unread pills cap the visible count at 99+", async ({ page }) => {
  await installApiMocks(page, {
    role: "client",
    profile: { unReadNotifications: 120 },
  });
  await page.route("**/api/chat/conversations", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [
          {
            id: "conv_many",
            participants: [],
            unread: 130,
            updatedAt: new Date().toISOString(),
          },
        ],
      }),
    }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");

  const sidebar = page.locator("#dashboard-sidebar");
  const notificationBadge = sidebar.locator(
    'a[href="/dashboard/notifications"] [data-unread-badge="true"]',
  );
  await expect(notificationBadge).toHaveText("99+");
  await expect(notificationBadge).toHaveAttribute("aria-label", "120 unread");

  const messageBadge = sidebar.locator(
    'a[href="/dashboard/messages"] [data-unread-badge="true"]',
  );
  await expect(messageBadge).toHaveText("99+");
  await expect(messageBadge).toHaveAttribute("aria-label", "130 unread");
});

test("unread sidebar counts update live and clear after reading", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");

  const sidebar = page.locator("#dashboard-sidebar");
  const notifications = sidebar.locator(
    'a[href="/dashboard/notifications"]',
  );
  const messages = sidebar.locator('a[href="/dashboard/messages"]');
  await expect(
    notifications.locator('[data-unread-badge="true"]'),
  ).toHaveText("2");
  await expect(messages.locator('[data-unread-badge="true"]')).toHaveText("1");

  await page.evaluate(() => {
    const channel = new BroadcastChannel("ga-notifications");
    channel.postMessage({ type: "changed", reason: "read", unread: 0 });
    channel.close();
  });
  await expect(
    notifications.locator('[data-unread-badge="true"]'),
  ).toHaveCount(0);
  await expect(notifications).toHaveText("Notifications");

  await messages.click();
  await expect(page).toHaveURL(/\/dashboard\/messages$/);
  await expect(messages.locator('[data-unread-badge="true"]')).toHaveText("1");
  await page.getByRole("button", { name: /pia provider/i }).click();
  await expect(messages.locator('[data-unread-badge="true"]')).toHaveCount(0);
  await expect(messages).toHaveText("Messages");
});

test("mobile provider drawer keeps unread counts visible in Arabic at 320px", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.addInitScript(() => {
    window.localStorage.setItem("ga_language", "ar");
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/dashboard");

  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.locator('button[aria-controls="ga-portal-sidebar"]').click();
  const sidebar = page.locator("#ga-portal-sidebar");
  await expect(sidebar).toBeVisible();
  await expect(
    sidebar.locator('a[href="/dashboard/notifications"] [data-unread-badge="true"]'),
  ).toHaveText("1");
  await expect(
    sidebar.locator('a[href="/dashboard/messages"] [data-unread-badge="true"]'),
  ).toHaveText("1");
  await expect(
    sidebar.locator('a[href="/dashboard/notifications"] [data-unread-badge="true"]'),
  ).toHaveAttribute("aria-label", "1 غير مقروء");
  await expectNoHorizontalScroll(page);
});
