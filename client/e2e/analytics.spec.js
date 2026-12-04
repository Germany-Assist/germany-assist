import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

const TABS = [
  "Overview",
  "Traffic & Geography",
  "Registrations",
  "Marketplace",
  "Revenue",
  "Retention",
  "Trust & Ops",
  "Guided Paths",
];

test("guest is redirected from analytics to sign-in", async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/dashboard/analytics");
  await expect(page).toHaveURL(/\/signin\?next=/);
});

test("admin cannot see the analytics page", async ({ page }) => {
  await installApiMocks(page, { role: "admin" });
  await page.goto("/dashboard/analytics");
  await expect(
    page.getByRole("heading", { name: /^analytics$/i }),
  ).toHaveCount(0);
});

test("super admin sees the single analytics page with all tabs", async ({
  page,
  isMobile,
}) => {
  await installApiMocks(page, { role: "super_admin" });

  if (!isMobile) {
    await page.goto("/dashboard");
    await expect(
      page.getByRole("link", { name: /^analytics$/i }),
    ).toBeVisible();
  }

  await page.goto("/dashboard/analytics");
  await expect(
    page.getByRole("heading", { name: /^analytics$/i }).last(),
  ).toBeVisible();
  await expect(
    page.getByText(/super admin only/i),
  ).toBeVisible();

  for (const tab of TABS) {
    await expect(page.getByRole("button", { name: tab })).toBeVisible();
  }

  await page.getByRole("button", { name: "Registrations" }).click();
  await expect(
    page.getByRole("heading", { name: /registrations and activation/i }),
  ).toBeVisible();
});
