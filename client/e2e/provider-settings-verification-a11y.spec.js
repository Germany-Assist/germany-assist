import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

test("password form errors are inline, persistent and focus the first invalid field", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/settings", {
    heading: /^settings$/i,
  });
  await page.getByRole("button", { name: /update password/i }).click();
  const current = page.getByLabel(/current password/i);
  await expect(current).toHaveAttribute("aria-invalid", "true");
  await expect(current).toBeFocused();
  await expect(page.getByText(/enter your current password/i)).toBeVisible();
  await expect(page.getByText(/enter a new password/i)).toBeVisible();
  await current.fill("CurrentPass1!");
  await expect(page.getByText(/enter your current password/i)).toHaveCount(0);
  await expect(page.getByText(/use at least 8 characters/i)).toHaveCount(1);
});

test("settings has four tabs, no report form or refresh header, and keeps retry on load errors", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/settings");

  await expect(
    page.getByRole("heading", { level: 1, name: /^settings$/i }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^refresh$/i })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /report a problem/i }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /report a problem/i }),
  ).toHaveCount(0);

  // Four tabs remain, each with a 44px target and pressed state.
  const tabs = page.locator("button.ga-btn-ghost[aria-pressed]");
  await expect(tabs).toHaveCount(4);
  for (let index = 0; index < 4; index += 1) {
    const box = await tabs.nth(index).boundingBox();
    expect(box).not.toBeNull();
    expect(box.height).toBeGreaterThanOrEqual(43.5);
  }

  // Keyboard activation switches section and preserves the URL state.
  const billingTab = page.getByRole("button", { name: /payment & billing/i });
  await billingTab.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/dashboard\/settings\?section=billing$/);
  await expect(billingTab).toHaveAttribute("aria-pressed", "true");

  // Login email stays a read-only value, not an editable input.
  await page.getByRole("button", { name: /account & security/i }).click();
  await expect(page.getByText("provider@example.com")).toBeVisible();
  await expect(
    page.locator('input[value="provider@example.com"]'),
  ).toHaveCount(0);

  // Load failures keep an explicit retry action without a header refresh.
  await page.route("**/api/settings/provider", (route) =>
    json(route, { message: "Settings unavailable" }, 500),
  );
  await page.goto("/dashboard/settings");
  await expect(
    page.getByText(/could not load settings/i).first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /try again/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^refresh$/i })).toHaveCount(0);
});

test("verification replaces approved forms with one summary and sanitises upload filenames", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const now = new Date().toISOString();
  await page.route("**/api/verification-requests/provider/profile", (route) =>
    json(route, {
      success: true,
      data: [
        {
          id: "req_identity",
          type: "identity",
          status: "approved",
          updatedAt: now,
          assets: [],
        },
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
    json(route, {
      success: true,
      data: {
        credentials: [
          { key: "teaching_certificate", label: "Teaching certificate" },
        ],
        categories: [
          {
            title: "german-language",
            label: "German Language",
            categoryId: "cat_german",
            credentials: ["teaching_certificate"],
          },
        ],
      },
    }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/verification", {
    heading: /verification centre/i,
  });
  await expect(
    page.getByRole("button", { name: /submit for review/i }),
  ).toHaveCount(0);
  await expect(
    page.getByText(/this verification is approved and on record/i),
  ).toHaveCount(1);
  await expect(
    page.getByText(/continue to your requests below/i),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /^verification status$/i }),
  ).toHaveCount(0);
  await expect(
    page.getByText(/credentials on record:\s*1\b.*requests on record:\s*1/i),
  ).toBeVisible();
  await expect(
    page.getByText(/no document is attached to this request/i).first(),
  ).toBeVisible();
  await expect(page.getByText(/nothing is simulated/i)).toHaveCount(0);

  // Pending category: single state summary, no upload form, no duplicate card.
  await page.route("**/api/verification-requests/provider/profile", (route) =>
    json(route, {
      success: true,
      data: [
        {
          id: "req_identity",
          type: "identity",
          status: "approved",
          updatedAt: now,
          assets: [],
        },
        {
          id: "req_cat",
          type: "category",
          status: "pending",
          relatedId: "cat_german",
          credentialKey: "teaching_certificate",
          updatedAt: now,
          assets: [],
        },
      ],
    }),
  );
  await page.goto("/dashboard/verification");
  await expect(
    page.getByText(/all available verification types are approved or under review/i),
  ).toBeVisible();
  await expect(
    page.getByText(/this verification is approved and on record/i),
  ).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(page.getByText(/under review/i).first()).toBeVisible();

  // Action needed: a rejected identity is submittable and the upload control
  // shows a clean filename with the reviewer note and no "below" wording.
  await page.route("**/api/verification-requests/provider/profile", (route) =>
    json(route, {
      success: true,
      data: [
        {
          id: "req_identity",
          type: "identity",
          status: "rejected",
          adminNote: "Retake photo",
          updatedAt: now,
          assets: [],
        },
      ],
    }),
  );
  await page.goto("/dashboard/verification");
  const fileInput = page.locator('input[type="file"]');
  await expect(fileInput).toBeVisible();
  await expect(page.getByText(/retake photo/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /submit again/i })).toBeVisible();
  await expect(
    page.getByText(/continue to your requests below/i),
  ).toHaveCount(0);
  await fileInput.setInputFiles({
    name: "Screenshot 2026-12-10 at 8.53.17â€¯am.png",
    mimeType: "image/png",
    buffer: Buffer.from("png"),
  });
  await expect(
    page.getByText(/Screenshot 2026-12-10 at 8\.53\.17/),
  ).toBeVisible();
  await expect(page.getByText(/â€/)).toHaveCount(0);
});

test("report page labels support contacts, keeps 44px mail links and handles error and success states", async ({
  page,
}) => {
  const options = { role: "provider", supportSubmitError: 500 };
  await installApiMocks(page, options);
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/report", {
    heading: /report a problem/i,
  });
  await expect(
    page.getByText(/usually reply within one business day/i),
  ).toHaveCount(0);
  await expect(
    page.getByText(/we will reply to/i).first(),
  ).toBeVisible();

  // One canonical support address from meta, never internal recipients.
  const supportEmail = page.locator(
    'a[href="mailto:support@germany-assist.com"]',
  );
  await expect(supportEmail).toBeVisible();
  const emailBox = await supportEmail.boundingBox();
  expect(emailBox).not.toBeNull();
  expect(emailBox.height).toBeGreaterThanOrEqual(43.5);
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(1);
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toMatch(/amer@|amr@|germany-assist\.de/i);

  // Validation errors stay inline next to their fields.
  await page.getByRole("button", { name: /send report/i }).click();
  await expect(page.getByText("Choose a topic.", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Enter a subject between 3 and 150 characters."),
  ).toBeVisible();
  await expect(
    page.getByText("Add at least 10 characters of detail."),
  ).toBeVisible();

  const category = page.getByLabel(/what is this about|category|topic/i).first();
  await category.selectOption("technical");
  const subject = page.getByLabel(/^subject/i);
  const details = page.getByLabel(/^details/i);
  await subject.fill("Upload fails");
  await details.fill("The document upload fails every time I submit it.");

  // Server error keeps typed values and shows localized copy, not raw server text.
  await page.getByRole("button", { name: /send report/i }).click();
  await expect(page.getByText(/could not send your report/i).first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText("amer@germany-assist.de");
  await expect(subject).toHaveValue("Upload fails");
  await expect(details).toHaveValue(
    "The document upload fails every time I submit it.",
  );

  // Success renders a referenced status confirmation with a reset action.
  options.supportSubmitError = 0;
  await page.getByRole("button", { name: /send report/i }).click();
  const sentStatus = page
    .getByRole("status")
    .filter({ hasText: /report sent/i });
  await expect(sentStatus).toBeVisible();
  await expect(
    sentStatus.getByText("SR-2026-TEST01", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /send another report/i }),
  ).toBeVisible();
});
