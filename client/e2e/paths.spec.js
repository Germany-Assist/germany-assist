import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
});

test("paths index previews real scenarios and explains the badges", async ({
  page,
}) => {
  await page.goto("/paths");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /relocation path built around your profession/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: /start from a real scenario/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: /badges you can earn/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /open this path/i }),
  ).toHaveCount(6);
  await expectNoHorizontalScroll(page);
});

test("a customer can complete a path step and earn the first badge", async ({
  page,
}) => {
  await page.goto("/paths");
  await page.getByRole("link", { name: /open this path/i }).first().click();

  await expect(page).toHaveURL(/\/paths\/software-engineer\/IN\?goal=work/);
  await expect(
    page.getByRole("heading", { level: 1, name: /software engineer.*india/i }),
  ).toBeVisible();
  await expect(page.getByText(/your progress/i)).toBeVisible();
  await expect(page.getByText(/0 \/ \d+ XP/)).toBeVisible();

  await page.getByRole("checkbox").first().check();

  await expect(page.getByText(/1 of \d+ steps complete/i)).toBeVisible();
  await expect(page.getByText(/30 \/ \d+ XP/)).toBeVisible();
  await expect(page.getByText(/^first move$/i)).toBeVisible();
  await expect(page.getByText(/^earned$/i).first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await expect(page.getByText(/30 \/ \d+ XP/)).toBeVisible();
  await expect(page.getByText(/^earned$/i).first()).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("signed-in progress sync carries xp, level and path dimensions", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });

  let syncPayload = null;
  await page.route("**/api/analytics/paths/progress**", async (route) => {
    if (route.request().method() === "PUT") {
      syncPayload = route.request().postDataJSON();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: syncPayload }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true, data: [] }),
    });
  });

  await page.goto("/paths/software-engineer/IN?goal=work");
  await expect(page.getByText(/your progress/i)).toBeVisible();
  await page.getByRole("checkbox").first().check();

  await expect
    .poll(() => syncPayload?.xp)
    .toBe(30);
  expect(syncPayload.completed["quick-check"]).toBeTruthy();
  expect(syncPayload.profession).toBe("software-engineer");
  expect(syncPayload.goal).toBe("work");
  expect(syncPayload.nationality).toBe("IN");
  expect(typeof syncPayload.level).toBe("string");
});
