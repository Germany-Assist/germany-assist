import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

const coverImage = {
  url: "https://example.com/approval-cover.webp",
  mediaType: "image",
  thumb: false,
};

const variants = {
  variants: [{ id: "var_gate_1", label: "Standard", price: 79, deliveryTime: 5 }],
  minPrice: 79,
  maxPrice: 79,
};

const extraAdminServices = [
  {
    id: "srv_admin_missing_cover",
    title: "Visa Help Without Cover",
    description:
      "A focused visa consultation covering documents, appointments and next steps for your application.",
    type: "oneTime",
    status: "pending",
    isPaused: false,
    rejectionReason: null,
    serviceProvider: "Pia Provider",
    categoryLabel: "Visa & Immigration",
    views: 0,
    rating: 0,
    totalReviews: 0,
    assets: [],
    variants,
  },
  {
    id: "srv_admin_low_quality",
    title: "Visa consultation",
    description: "SDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSD",
    type: "oneTime",
    status: "pending",
    isPaused: false,
    rejectionReason: null,
    serviceProvider: "Pia Provider",
    categoryLabel: "Visa & Immigration",
    views: 0,
    rating: 0,
    totalReviews: 0,
    assets: [coverImage],
    variants,
  },
  {
    id: "srv_admin_archived_no_cover",
    title: "Archived Listing Without Cover",
    description:
      "An archived listing kept for restore testing with a clear and complete description.",
    type: "oneTime",
    status: "archived",
    isPaused: false,
    rejectionReason: "Superseded listing",
    serviceProvider: "New Ecole",
    categoryLabel: "Career Coaching",
    views: 0,
    rating: 0,
    totalReviews: 0,
    assets: [],
    variants,
  },
];

test("admin approval blocks missing covers and low-quality copy, and approves a complete listing", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin", extraAdminServices });
  await page.goto("/dashboard/services");
  await expect(
    page.getByRole("heading", { name: /admin services console/i }),
  ).toBeVisible();

  const missingCoverRow = page
    .getByRole("row")
    .filter({ hasText: "Visa Help Without Cover" });
  await missingCoverRow.getByRole("button", { name: /^approve$/i }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /confirm approval/i })
    .click();
  const coverError = page
    .getByRole("dialog")
    .filter({ hasText: /cover image is required/i });
  await expect(coverError).toBeVisible();
  await coverError.getByRole("button", { name: /^close$/i }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    missingCoverRow.getByText(/^pending review$/i).first(),
  ).toBeVisible();

  const lowQualityRow = page
    .getByRole("row")
    .filter({ hasText: "Visa consultation" });
  await lowQualityRow.getByRole("button", { name: /^approve$/i }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /confirm approval/i })
    .click();
  const qualityError = page
    .getByRole("dialog")
    .filter({ hasText: /placeholder or repeated text/i });
  await expect(qualityError).toBeVisible();
  await qualityError.getByRole("button", { name: /^close$/i }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    lowQualityRow.getByText(/^pending review$/i).first(),
  ).toBeVisible();

  const archivedRow = page
    .getByRole("row")
    .filter({ hasText: "Archived Listing Without Cover" });
  await archivedRow.getByRole("button", { name: /^restore$/i }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^restore$/i })
    .click();
  const restoreError = page
    .getByRole("dialog")
    .filter({ hasText: /cover image is required/i });
  await expect(restoreError).toBeVisible();
  await restoreError.getByRole("button", { name: /^close$/i }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(archivedRow.getByRole("button", { name: /^restore$/i })).toBeVisible();

  const validRow = page
    .getByRole("row")
    .filter({ hasText: "Pending Visa Sprint" });
  await validRow.getByRole("button", { name: /^approve$/i }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /confirm approval/i })
    .click();
  await expect(
    page.getByRole("dialog").filter({ hasText: /approved/i }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^close$/i })
    .click();
  await expect(validRow.getByText(/^approved$/i).first()).toBeVisible();
});

test("admin service profile shows the same approval gate errors", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin", extraAdminServices });
  await page.goto("/admin/service/srv_admin_missing_cover");
  await expect(
    page.getByRole("heading", { name: /visa help without cover/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^approve$/i }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /confirm approval/i })
    .click();
  const coverError = page
    .getByRole("dialog")
    .filter({ hasText: /cover image is required/i });
  await expect(coverError).toBeVisible();
  await coverError.getByRole("button", { name: /^close$/i }).click();
  await expect(page.getByText(/^pending review$/i).first()).toBeVisible();

  await page.goto("/admin/service/srv_admin_low_quality");
  await expect(
    page.getByRole("heading", { name: /visa consultation/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^approve$/i }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /confirm approval/i })
    .click();
  const qualityError = page
    .getByRole("dialog")
    .filter({ hasText: /placeholder or repeated text/i });
  await expect(qualityError).toBeVisible();
  await qualityError.getByRole("button", { name: /^close$/i }).click();
  await expect(page.getByText(/^pending review$/i).first()).toBeVisible();
});
