import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

test.describe("admin changelog", () => {
  test("admin reads releases, links and filters", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/changelog");

    await expect(
      page.getByRole("heading", { level: 1, name: /changelog/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /every platform change, in plain language/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /see what changed with every deploy/i,
      }),
    ).toBeVisible();
    await expect(page.getByText(/latest release/i)).toBeVisible();
    await expect(
      page.getByRole("link", { name: /changelog in the admin dashboard/i }),
    ).toHaveAttribute("href", "/dashboard/changelog");
    await expect(page.getByText("Admins", { exact: true })).toBeVisible();
    await expect(page.getByText("Super admins", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /commit 0883a1d/i }),
    ).toHaveAttribute(
      "href",
      "https://github.com/Germany-Assist/germany-assist/commit/0883a1d",
    );
    await expect(
      page.getByRole("link", { name: /^abcdef1/i }),
    ).toHaveAttribute(
      "href",
      "https://github.com/Germany-Assist/germany-assist/commit/abcdef1234567890abcdef1234567890abcdef12",
    );
    await expect(page.getByText("/service/:serviceId")).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: /4 of 4 releases shown/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /^fix/i }).click();
    await expect(
      page.getByRole("heading", {
        name: /provider orders stay visible from request to completion/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /see what changed with every deploy/i,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("status").filter({ hasText: /1 of 4 releases shown/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /^maintenance/i }).click();
    await expect(
      page.getByRole("heading", { name: /no changes match this filter/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: /show all releases/i }).click();
    await expect(
      page.getByRole("heading", {
        name: /see what changed with every deploy/i,
      }),
    ).toBeVisible();
  });

  test("super admin sees the changelog alongside documentation", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.goto("/dashboard/changelog");

    await expect(
      page.getByRole("link", { name: /changelog/i }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /documentation/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /see what changed with every deploy/i,
      }),
    ).toBeVisible();
  });

  test("clients do not get a changelog entry or page", async ({ page }) => {
    await installApiMocks(page, { role: "client" });
    await page.goto("/dashboard");

    await expect(
      page.getByRole("link", { name: /changelog/i }),
    ).toHaveCount(0);

    await page.goto("/dashboard/changelog");
    await expect(
      page.getByText(/see what changed with every deploy/i),
    ).toHaveCount(0);
  });

  test("changelog translates to German and Arabic at 320px", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      if (!window.localStorage.getItem("ga_language")) {
        window.localStorage.setItem("ga_language", "de");
      }
    });
    await installApiMocks(page, { role: "admin" });
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/dashboard/changelog");

    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /jede plattformänderung, verständlich erklärt/i,
      }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expectNoHorizontalScroll(page);

    await page.evaluate(() => {
      window.localStorage.setItem("ga_language", "ar");
    });
    await page.reload();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /كل تغيير في المنصة بلغة واضحة/i,
      }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expectNoHorizontalScroll(page);
  });
});
