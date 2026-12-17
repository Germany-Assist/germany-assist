import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

test.describe("platform documentation", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "ga:analytics:consent:v1",
        JSON.stringify({ analytics: false, marketing: false, version: "1" }),
      );
    });
  });

  test("super admin reads the operations manual", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.goto("/dashboard/documentation");

    await expect(
      page.getByRole("heading", { level: 1, name: /admin operations/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /start with the overview/i,
      }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: /guide sections/i })
        .or(page.getByRole("button", { name: /contents/i })),
    ).toBeVisible();
    await expect(
      page.getByText(/pending service approvals/i).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /go to this page/i }).first(),
    ).toBeVisible();

    const notifications = page.locator("#notifications");
    await expect(
      notifications.getByRole("heading", { level: 2, name: /notifications/i }),
    ).toBeVisible();
    await expect(
      notifications.getByRole("link", { name: /go to this page/i }),
    ).toHaveAttribute("href", "/dashboard/notifications");

    const support = page.locator("#support");
    await expect(
      support.getByRole("heading", { level: 2, name: /support reports/i }),
    ).toBeVisible();
    await expect(
      support.getByRole("link", { name: /go to this page/i }),
    ).toHaveAttribute("href", "/dashboard/support-reports");

    const profile = page.locator("#profile");
    await expect(profile.getByText(/Use Report a problem if something is wrong/)).toBeVisible();
  });

  test("search narrows the manual to matching guides", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.goto("/dashboard/documentation");

    await page.getByLabel(/search the guide/i).fill("stripe test payout");

    await expect(
      page.getByRole("heading", { level: 2, name: /pay out a provider/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /start with the overview/i,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("status").filter({ hasText: /1 of 14 guides match/i }),
    ).toBeVisible();

    await page.getByLabel(/search the guide/i).fill("no-such-action");
    await expect(
      page.getByText(/no guide matches .no-such-action/i),
    ).toBeVisible();

    await page.getByRole("button", { name: /^clear search$/i }).click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /start with the overview/i,
      }),
    ).toBeVisible();
  });

  test("regular admins do not see the documentation entry", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard");

    await expect(
      page.getByRole("link", { name: /documentation/i }),
    ).toHaveCount(0);
  });

  test("documentation fits a 320px screen", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/dashboard/documentation");

    await expect(
      page.getByRole("heading", { level: 1, name: /admin operations/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /contents/i }).click();
    await expect(
      page.getByRole("link", { name: /pay out a provider/i }),
    ).toBeVisible();

    await expectNoHorizontalScroll(page);
  });
});
