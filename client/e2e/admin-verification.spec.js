import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "admin" });
});

test("verification centre opens the pending queue first and switches tabs", async ({
  page,
}) => {
  await page.goto("/dashboard/service-providers/verification");

  await expect(
    page.getByRole("heading", { name: /verification center/i }).first(),
  ).toBeVisible();

  const pendingTab = page.getByRole("button", { name: /^pending/i });
  await expect(pendingTab).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Request req_pending_identity")).toBeVisible();
  await expect(page.getByText("Request req_approved_identity")).toHaveCount(0);
  await expect(page.getByText("Pia Provider").first()).toBeVisible();
  await expect(
    page.getByRole("link", { name: /view profile/i }).first(),
  ).toHaveAttribute("href", "/service-provider/7");

  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: /download document/i })
    .first()
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("passport.pdf");

  const approvedTab = page.getByRole("button", { name: /^approved/i });
  await approvedTab.click();

  await expect(approvedTab).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Request req_approved_identity")).toBeVisible();
  await expect(page.getByText("Request req_pending_identity")).toHaveCount(0);

  const adminRequestTab = page.getByRole("button", {
    name: /admin requested changes/i,
  });
  await adminRequestTab.click();
  await expect(page.getByText("Request req_admin_request")).toBeVisible();

  const rejectedTab = page.getByRole("button", { name: /^rejected/i });
  await rejectedTab.click();
  await expect(page.getByText("Request req_rejected_identity")).toBeVisible();
});

test("blocks approving a category before the provider's identity is approved", async ({
  page,
}) => {
  await page.goto("/dashboard/service-providers/verification");

  const categoryRow = page
    .getByRole("row")
    .filter({ hasText: "Request req_pending_category" });

  await expect(
    categoryRow.getByText("Approve the provider's identity verification first."),
  ).toBeVisible();
  await expect(
    categoryRow.getByRole("button", { name: /^approve$/i }),
  ).toBeDisabled();

  const adminRequestRow = page
    .getByRole("row")
    .filter({ hasText: "Request req_admin_request" });
  await page
    .getByRole("button", { name: /admin requested changes/i })
    .click();
  await expect(
    adminRequestRow.getByRole("button", { name: /^approve$/i }),
  ).toBeEnabled();
});

test("verification centre fits a 320px screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/dashboard/service-providers/verification");

  await expect(
    page.getByRole("heading", { name: /verification center/i }).first(),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});
