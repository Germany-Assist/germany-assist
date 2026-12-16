import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

test("password form errors are inline, persistent and focus the first invalid field", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/settings", { heading: /^settings$/i });
  await page.getByRole("button", { name: /update password/i }).click();
  const current = page.getByLabel(/current password/i);
  await expect(current).toHaveAttribute("aria-invalid", "true");
  await expect(current).toBeFocused();
  await expect(page.getByText(/enter your current password/i)).toBeVisible();
  await expect(page.getByText(/enter a new password/i)).toBeVisible();
  await current.fill("CurrentPass1!");
  await expect(page.getByText(/enter your current password/i)).toHaveCount(0);
  await expect(page.getByText(/use 8\+ characters/i)).toBeVisible();
});

test("verification replaces approved forms with summary and sanitises upload filenames", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  const now = new Date().toISOString();
  await page.route("**/api/verification-requests/provider/profile", (route) =>
    json(route, {
      success: true,
      data: [
        { id: "req_identity", type: "identity", status: "approved", updatedAt: now, assets: [] },
        {
          id: "req_cat",
          type: "category",
          status: "approved",
          relatedId: "cat_german",
          credentialKey: "teaching_certificate",
          updatedAt: now,
          assets: [],
        },
      ],
    }),
  );
  await page.route("**/api/verification-requests/provider/meta", (route) =>
    json(route, { success: true, data: { credentials: [{ key: "teaching_certificate", label: "Teaching certificate" }], categories: [{ title: "german-language", label: "German Language", categoryId: "cat_german", credentials: ["teaching_certificate"] }] } }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/verification", { heading: /verification centre/i });
  await expect(page.getByRole("button", { name: /submit for review/i })).toHaveCount(0);
  await expect(page.getByText(/this verification is already approved/i).first()).toBeVisible();
  await expect(page.getByText(/nothing is simulated/i)).toHaveCount(0);

  // A rejected identity is submittable and the upload control shows a clean filename.
  await page.route("**/api/verification-requests/provider/profile", (route) =>
    json(route, {
      success: true,
      data: [
        { id: "req_identity", type: "identity", status: "rejected", adminNote: "Retake photo", updatedAt: now, assets: [] },
      ],
    }),
  );
  await page.goto("/dashboard/verification");
  const fileInput = page.locator('input[type="file"]');
  await expect(fileInput).toBeVisible();
  await fileInput.setInputFiles({
    name: "Screenshot 2026-12-10 at 8.53.17â€¯am.png",
    mimeType: "image/png",
    buffer: Buffer.from("png"),
  });
  await expect(page.getByText(/Screenshot 2026-12-10 at 8\.53\.17/)).toBeVisible();
  await expect(page.getByText(/â€/)).toHaveCount(0);
});
