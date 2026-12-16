import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "guest" });
});

test("guest home shows real services and honest copy", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: /find the right specialist/i }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /explore services/i })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /relocation package/i }).first(),
  ).toBeVisible();
  await expect(page.getByText(/42 new roles/i)).toHaveCount(0);
  await expect(page.getByText(/match rate/i)).toHaveCount(0);
});

test("guest home discovery filters categories and surfaces new services, spotlights, and events", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 2, name: /find your next step/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^all$/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/new listing/i)).toBeVisible();
  await expect(page.getByText(/service spotlight/i)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /view session/i }),
  ).toBeVisible();
  await expect(page.getByText(/blue card q&a/i).first()).toBeVisible();

  const categoryResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/service?") &&
      response.url().includes("category=visa"),
  );
  await page.getByRole("button", { name: /^visa$/i }).click();
  await categoryResponse;

  await expect(page).toHaveURL(/category=visa/);
  await expect(
    page.getByRole("button", { name: /^visa$/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText(/showing 1 of 1 matching service/i),
  ).toBeVisible();
  const filteredLink = page.getByRole("link", {
    name: /view all visa services/i,
  });
  await expect(filteredLink).toHaveAttribute("href", "/services?category=visa");

  await page.getByRole("button", { name: /^events$/i }).click();
  await expect(page).toHaveURL(/category=events/);
  await expect(page.getByText(/1 upcoming event/i)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /view all events/i }),
  ).toHaveAttribute("href", "/events");
  await expect(
    page.getByRole("link", { name: /blue card q&a/i }),
  ).toBeVisible();
});

test("client timeline highlights provider updates, newest first, with replies", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.goto("/timeline/tl_1");

  await expect(
    page.getByRole("heading", { level: 1, name: /april sprint/i }),
  ).toBeVisible();
  await expect(page.getByText(/pia provider/i).first()).toBeVisible();

  const newest = page.locator("article").first();
  await expect(newest).toContainText(/welcome to the april sprint/i);
  await expect(newest.getByText(/^provider$/i)).toBeVisible();

  await newest.getByRole("button", { name: /1 comment/i }).click();
  await expect(
    page.getByText(/how do i prepare for the first session/i),
  ).toBeVisible();

  await page.getByRole("button", { name: /^reply$/i }).first().click();
  await expect(page.getByText(/replying to carla client/i)).toBeVisible();
  await page
    .getByLabel(/write a comment/i)
    .fill("Bring your passport and transcript to the first session.");
  await page.getByRole("button", { name: /send message/i }).click();
  await expect(
    page.getByText(/bring your passport and transcript/i),
  ).toBeVisible();
});

test("service profile keeps the gallery compact and booking reachable", async ({
  page,
}) => {  await page.goto("/service/srv_1");

  await expect(
    page.getByRole("heading", { level: 1, name: /relocation package/i }),
  ).toBeVisible();

  const mainImage = page.locator('img[alt*="image 1"]').first();
  await expect(mainImage).toBeVisible();
  const box = await mainImage.boundingBox();
  expect(box?.height || 0).toBeLessThanOrEqual(380);

  await expect(page.getByText(/no media/i)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /^book now$/i }).filter({ visible: true }).first(),
  ).toBeVisible();

  // One-time services are package based; a legacy session calendar is hidden.
  await expect(page.getByText(/^2 sessions$/i)).toHaveCount(0);
  await expect(page.getByText(/^3 h total$/i)).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /open meeting link/i }),
  ).toHaveCount(0);
});

test("service profile explains the provider's badges on hover", async ({
  page,
}) => {
  await page.goto("/service/srv_1");

  const providerSection = page.locator(
    'section[aria-labelledby="service-provided-by"]',
  );
  await expect(providerSection).toBeVisible();
  await expect(
    providerSection.getByRole("link", { name: /pia provider/i }),
  ).toBeVisible();
  await expect(providerSection.getByText(/^provided by$/i)).toBeVisible();

  const qualificationBadge = providerSection.getByRole("button", {
    name: /certified teacher/i,
  });
  const performanceBadge = providerSection.getByRole("button", {
    name: /top rated.*performance/i,
  });
  await expect(qualificationBadge).toBeVisible();
  await expect(performanceBadge).toBeVisible();

  await expect(
    providerSection.getByText(/hover or tap a badge/i),
  ).toBeVisible();
  await qualificationBadge.hover();
  await expect(
    providerSection.getByText(/teaching credential for goethe/i),
  ).toBeVisible();

  await performanceBadge.hover();
  await expect(
    providerSection.getByText(/top 10% of the category/i),
  ).toBeVisible();
});

test("services catalogue shows counts, filters, and EUR cards", async ({ page }) => {
  await page.goto("/services");

  await expect(
    page.getByRole("heading", { level: 1, name: /find a service for your move/i }),
  ).toBeVisible();
  await expect(page.getByText(/2 services available/i)).toBeVisible();

  const viewport = page.viewportSize();
  if (viewport && viewport.width < 640) {
    await page.getByRole("button", { name: /^filters/i }).click();
    await page
      .getByRole("radiogroup", { name: /rating/i })
      .getByRole("radio", { name: /4 stars & up/i })
      .check({ force: true });
    await page.getByRole("button", { name: /show results/i }).click();
  } else {
    await page.getByRole("button", { name: /rating filter/i }).click();
    await page.getByRole("menuitemradio", { name: /4 stars & up/i }).click();
  }

  await expect(page).toHaveURL(/minRating=4/);
  await expect(page.getByText(/rating: 4 stars & up/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /clear filters/i })).toBeVisible();
  await expect(page.getByText(/49,00\s*€/)).toBeVisible();
});

test("404 page uses the shared shell and recovery links", async ({ page }) => {
  await page.goto("/this-route-does-not-exist");

  await expect(
    page.getByRole("heading", { level: 1, name: /page not found/i }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /browse services/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /back to home/i })).toBeVisible();
});

test("legal pages are real and linked from the footer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /^terms of service$/i })).toBeVisible();
  await page.getByRole("link", { name: /^terms of service$/i }).click();

  await expect(page).toHaveURL(/\/legal\/terms/);
  await expect(
    page.getByRole("heading", { level: 1, name: /terms of service/i }),
  ).toBeVisible();
  await expect(page.getByText(/template/i).first()).toBeVisible();
});

test("events page renders live events", async ({ page }) => {
  await page.goto("/events");
  await expect(page.getByText(/blue card q&a/i)).toBeVisible();
});

test("mobile navigation opens, navigates, and closes", async ({ page }) => {
  const viewport = page.viewportSize();
  test.skip(viewport.width >= 1280, "desktop layout has a permanent nav");

  await page.goto("/");
  const trigger = page.getByRole("button", { name: /open navigation menu/i });
  await expect(trigger).toBeVisible();
  await trigger.click();

  await expect(
    page.getByRole("button", { name: /close navigation menu/i }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("navigation", { name: /mobile navigation/i }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: /mobile navigation/i })
    .getByRole("link", { name: /^services$/i })
    .click();
  await expect(page).toHaveURL(/\/services/);
  await expect(
    page.getByRole("button", { name: /open navigation menu/i }),
  ).toHaveAttribute("aria-expanded", "false");
});
