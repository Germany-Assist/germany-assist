import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  providerService,
  providerTimelineService,
} from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

const PAGE_TEXT = (page) => page.locator("body").innerText();

test("services list uses listing-type labels, one add action and 44px targets", async ({
  page,
}) => {
  await installApiMocks(page, {
    role: "provider",
    providerServices: [providerService, providerTimelineService],
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/services", {
    heading: /my services/i,
  });

  await expect(page.locator("h1")).toHaveText(/my services/i);
  await expect(
    page.getByRole("search", { name: /filter services/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /add service/i }).first(),
  ).toBeVisible();

  const table = page.locator("table").first();
  await expect(table.getByText(/^one-time$/i).first()).toBeVisible();
  await expect(table.getByText(/^course$/i).first()).toBeVisible();
  const text = await PAGE_TEXT(page);
  expect(text).not.toMatch(
    /\b(students?|enrolled|enrolments?|enrollments?|cohorts?)\b/i,
  );
});

test("one-time service workspace speaks in bookings and clients", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/services/srv_1", {
    heading: /relocation package/i,
  });

  await expect(page.getByText(/^bookings$/i).first()).toBeVisible();
  await expect(page.getByText(/^3 booked$/i).first()).toBeVisible();
  await expect(
    page.getByText(/everyone who booked this service/i).first(),
  ).toBeVisible();
  await expect(page.getByText(/gross booking value/i).first()).toBeVisible();
  await expect(page.getByText(/bookings per option/i).first()).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: /search clients/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: /^booked$/i }).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/^active now$/i).first(),
  ).toBeVisible();

  const text = await PAGE_TEXT(page);
  expect(text).not.toMatch(
    /\b(students?|enrolled|enrolments?|enrollments?|cohorts?)\b/i,
  );
});

test("course and timeline workspace keeps enrolments and students vocabulary", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/services/srv_timeline", {
    heading: /scholarship application sprint/i,
  });

  await expect(page.getByText(/^enrollments$/i).first()).toBeVisible();
  await expect(page.getByText(/^7 enrolled$/i).first()).toBeVisible();
  await expect(
    page.getByText(/everyone who joined this service/i).first(),
  ).toBeVisible();
  await expect(page.getByText(/gross enrollment value/i).first()).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: /search enrolled people/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: /^enrolled$/i }).first(),
  ).toBeVisible();

  const text = await PAGE_TEXT(page);
  expect(text).toMatch(/enrollments/i);
  expect(text).not.toMatch(/\bbooked\b/i);
});

test("one-time and course workspaces stay inside 320px", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 320, height: 720 });
  for (const path of [
    "/dashboard/services",
    "/dashboard/services/srv_1",
    "/dashboard/services/srv_timeline",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    const overflow = await page.evaluate(() => {
      const root = document.documentElement;
      return (
        Math.max(root.scrollWidth, document.body.scrollWidth) -
        window.innerWidth
      );
    });
    expect(overflow, `${path} must not scroll horizontally at 320px`).toBeLessThanOrEqual(
      1,
    );
  }
});
