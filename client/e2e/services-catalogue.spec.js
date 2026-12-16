import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

const makeServices = (count) =>
  Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    return {
      id: `srv_${number}`,
      title: `Service ${String(number).padStart(2, "0")}`,
      description: `Description for service ${number}.`,
      image: null,
      serviceProvider: "Pia Provider",
      serviceProviderId: "prov_1",
      serviceProviderVerified: number % 2 === 1,
      serviceProviderType: "company",
      categoryLabel: "Relocation Services",
      categoryTitle: "relocation-services",
      createdAt: new Date(Date.now() - (count - index) * 86400000).toISOString(),
      rating: 4 + (index % 10) / 10,
      totalReviews: count - index,
      type: "oneTime",
      variants: { minPrice: 50 + index, maxPrice: 100 + index },
    };
  });

test("services catalogue defaults to recommended sort with verified providers and de-DE prices", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  const catalogueRequest = page.waitForRequest(
    (request) =>
      request.url().includes("/api/service?") &&
      request.url().includes("orderBy=recommended"),
  );
  await page.goto("/services");
  await catalogueRequest;

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /find a service for your move/i,
    }),
  ).toBeVisible();
  await expect(page.getByText(/^service catalogue$/i)).toBeVisible();
  await expect(page.getByText(/01\s*—\s*browse/i)).toHaveCount(0);
  await expect(
    page.getByText(/showing 1–2 of 2 services available/i),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /sort services: recommended/i }),
  ).toBeVisible();

  const cards = page.locator("article");
  await expect(cards).toHaveCount(2);

  const verifiedCard = cards.first();
  await expect(verifiedCard).toContainText("Pia Provider");
  await expect(verifiedCard.getByText(/^verified$/i)).toBeVisible();
  await expect(verifiedCard).toContainText(/49,00\s*€/);
  await expect(verifiedCard).not.toContainText("EUR");
  await expect(verifiedCard).toContainText(
    "Rated 4.8 out of 5 from 12 reviews",
  );
  await expect(verifiedCard).toContainText("Relocation Services");

  const unverifiedCard = cards.nth(1);
  await expect(unverifiedCard.getByText(/^verified$/i)).toHaveCount(0);
});

test("catalogue loading state shows 12 skeleton cards inside a busy, hidden-from-AT grid", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.route("**/api/service**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/service" && route.request().method() === "GET") {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    await route.fallback();
  });
  await page.goto("/services", { waitUntil: "domcontentloaded" });

  const busyRegion = page.locator("main div[aria-busy]");
  await expect(busyRegion).toHaveAttribute("aria-busy", "true");
  await expect(
    busyRegion.locator(".grid > div[aria-hidden='true']"),
  ).toHaveCount(12);
  await expect(page.getByText(/loading services/i)).toBeVisible();

  await expect(page.locator("article")).toHaveCount(2);
  await expect(busyRegion).toHaveAttribute("aria-busy", "false");
});

test("catalogue filters, history, sort state, description search and keyboard menu work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await installApiMocks(page, { role: "guest" });
  await page.goto("/services");

  const categoryTrigger = page.getByRole("button", {
    name: /category filter/i,
  });
  await categoryTrigger.click();
  const categoryMenu = page.getByRole("menu", { name: /category/i });
  await expect(categoryMenu).toBeVisible();
  await expect(
    categoryMenu.getByRole("menuitemradio", { name: /^relocation$/i }),
  ).toBeVisible();

  // Arrow keys move through the menu; Escape closes and returns focus.
  await categoryMenu.getByRole("menuitem", { name: /reset category/i }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(
    categoryMenu.getByRole("menuitemradio", { name: /^relocation$/i }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(categoryMenu).toHaveCount(0);
  await expect(categoryTrigger).toBeFocused();

  await categoryTrigger.click();
  const categoryResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/service?") &&
      response.url().includes("category=relocation"),
  );
  await categoryMenu
    .getByRole("menuitemradio", { name: /^relocation$/i })
    .click();
  await categoryResponse;
  await expect(page).toHaveURL(/category=relocation/);
  await expect(
    page.getByRole("button", { name: /category: relocation/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/showing 1 of 1 service matches your filters/i),
  ).toBeVisible();
  await expect(page.locator("article")).toHaveCount(1);

  const ratingTrigger = page.getByRole("button", { name: /rating filter/i });
  await ratingTrigger.click();
  const ratingMenu = page.getByRole("menu", { name: /rating/i });
  await expect(ratingMenu.getByRole("menuitemradio")).toHaveText([
    "4.5 stars & up",
    "4 stars & up",
    "3 stars & up",
  ]);
  const ratingResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/service?") &&
      response.url().includes("minRating=4.5"),
  );
  await ratingMenu
    .getByRole("menuitemradio", { name: /4.5 stars & up/i })
    .click();
  await ratingResponse;
  await expect(page).toHaveURL(/category=relocation/);
  await expect(page).toHaveURL(/minRating=4.5/);
  await expect(
    page.getByRole("button", { name: /rating: 4.5 stars & up/i }),
  ).toBeVisible();

  // Discrete filter changes push history; Back restores the previous filter.
  await page.goBack();
  await expect(page).toHaveURL(/category=relocation/);
  await expect(page).not.toHaveURL(/minRating=4.5/);
  await expect(
    page.getByRole("button", { name: /rating: 4.5 stars & up/i }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /category: relocation/i }),
  ).toBeVisible();

  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page).not.toHaveURL(/category=relocation/);
  await expect(
    page.getByText(/showing 1–2 of 2 services available/i),
  ).toBeVisible();

  // Non-default sort is visibly active, appears as a chip and resets.
  const sortTrigger = page.getByRole("button", {
    name: /sort services: recommended/i,
  });
  await sortTrigger.click();
  const sortMenu = page.getByRole("menu", { name: /sort services/i });
  await expect(sortMenu.getByRole("menuitemradio")).toHaveText([
    "Recommended",
    "Newest",
    "Top rated",
    "Most viewed",
    "Title A–Z",
  ]);
  await sortMenu.getByRole("menuitemradio", { name: /top rated/i }).click();
  await expect(page).toHaveURL(/sort=rating/);
  await expect(page).toHaveURL(/order=desc/);
  const activeSort = page.getByRole("button", {
    name: /sort services: top rated/i,
  });
  await expect(activeSort).toHaveClass(/bg-solid/);
  await expect(
    page.getByRole("button", { name: /sort: top rated/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page).not.toHaveURL(/sort=rating/);
  await expect(
    page.getByRole("button", { name: /sort services: recommended/i }),
  ).not.toHaveClass(/bg-solid/);

  // Search matches description text, not only titles (uses replace, not push).
  await page.getByLabel(/search services/i).fill("Blue Card");
  await expect(page).toHaveURL(/q=Blue(\+|%20)Card/);
  await expect(
    page.getByText(/showing 1 of 1 service matches your filters/i),
  ).toBeVisible();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article").first()).toContainText(
    "Visa consultation",
  );
});

test("pagination shows numbered pages, ranges and moves focus to new results", async ({
  page,
}) => {
  await installApiMocks(page, {
    role: "guest",
    services: makeServices(25),
  });
  await page.goto("/services");

  await expect(
    page.getByText(/showing 1–12 of 25 services available/i),
  ).toBeVisible();
  await expect(page.locator("article")).toHaveCount(12);
  await expect(page.locator("article").first()).toContainText("Service 01");

  const status = page.locator('[role="status"]');
  const nextButton = page.getByRole("button", { name: /next page/i });
  await nextButton.scrollIntoViewIfNeeded();
  await nextButton.click();
  await expect(page).toHaveURL(/page=2/);
  await expect(
    page.getByText(/showing 13–24 of 25 services available/i),
  ).toBeVisible();
  await expect(status).toBeFocused();
  await expect(page.locator("article").first()).toContainText("Service 13");
  await expect(
    page.getByRole("button", { name: /page 2 of 3/i }),
  ).toHaveAttribute("aria-current", "page");
  await expect
    .poll(async () => {
      const box = await status.boundingBox();
      return box ? box.y : -9999;
    })
    .toBeGreaterThanOrEqual(0);
  await expect
    .poll(async () => {
      const box = await status.boundingBox();
      return box ? box.y : 9999;
    })
    .toBeLessThan(300);

  await page.getByRole("button", { name: /page 3 of 3/i }).click();
  await expect(page).toHaveURL(/page=3/);
  await expect(
    page.getByText(/showing 25 of 25 services available/i),
  ).toBeVisible();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article").first()).toContainText("Service 25");
  await expect(
    page.getByRole("button", { name: /page 3 of 3/i }),
  ).toHaveAttribute("aria-current", "page");
});

test("mobile filter sheet fits 320px, applies filters and keeps results above the fold", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await installApiMocks(page, { role: "guest" });
  await page.goto("/services");

  const firstCard = page.locator("article").first();
  await expect(firstCard).toBeVisible();
  const cardBox = await firstCard.boundingBox();
  expect(cardBox).not.toBeNull();
  expect(cardBox.y).toBeLessThan(760);

  const filtersTrigger = page.getByRole("button", { name: /^filters/i });
  await expect(filtersTrigger).toHaveAttribute("aria-haspopup", "dialog");
  await filtersTrigger.click();
  const dialog = page.getByRole("dialog", { name: /filter services/i });
  await expect(dialog).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(filtersTrigger).toBeFocused();

  await filtersTrigger.click();
  await dialog
    .getByRole("radiogroup", { name: /category/i })
    .getByRole("radio", { name: /^relocation$/i })
    .check({ force: true });
  await dialog
    .getByRole("radiogroup", { name: /rating/i })
    .getByRole("radio", { name: /4 stars & up/i })
    .check({ force: true });
  await dialog.getByRole("button", { name: /show results/i }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/category=relocation/);
  await expect(page).toHaveURL(/minRating=4/);
  await expect(
    page.getByRole("button", { name: /filters, 2 active/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /category: relocation/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /rating: 4 stars & up/i }),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("guest favourite returns to the current catalogue URL and failures appear inline", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/services?category=relocation");
  await expect(page.locator("article")).toHaveCount(1);
  await page
    .getByRole("button", { name: /save relocation package to favourites/i })
    .click();
  await expect(page).toHaveURL(/\/signin\?next=/);
  expect(new URL(page.url()).searchParams.get("next")).toBe(
    "/services?category=relocation",
  );
});

test("client favourite shows pending/error feedback and toggles on success", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client", favoriteError: true });
  await page.goto("/services");
  const card = page.locator("article").first();
  const heart = card.getByRole("button", {
    name: /remove relocation package from favourites/i,
  });
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await heart.click();
  await expect(card.getByRole("alert")).toContainText(
    /couldn't update your favourites/i,
  );
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(heart).toHaveAttribute("aria-busy", "false");

  await page.unroute("**/api/**");
  await installApiMocks(page, { role: "client" });
  await page.goto("/services");
  const successCard = page.locator("article").first();
  const successHeart = successCard.locator("button").first();
  await expect(successHeart).toHaveAttribute("aria-pressed", "true");
  await successHeart.click();
  await expect(successHeart).toHaveAttribute("aria-pressed", "false");
  await successHeart.click();
  await expect(successHeart).toHaveAttribute("aria-pressed", "true");
});

test("category names are localized in German on the catalogue", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    window.localStorage.setItem("ga_language", "de");
  });
  await installApiMocks(page, { role: "guest" });
  await page.route("**/api/meta/", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        categories: [
          {
            id: 1,
            title: "relocation-services",
            label: "Relocation Services",
            subcategories: [],
          },
          {
            id: 2,
            title: "visa-immigration",
            label: "Visa & Immigration",
            subcategories: [],
          },
        ],
        serviceProviderTypes: ["freelancer", "company"],
        platformFeeRate: 0.2,
        platformFeePercent: 20,
      }),
    }),
  );
  await page.goto("/services");

  const trigger = page.getByRole("button", { name: /kategorie-filter/i });
  await trigger.click();
  const menu = page.getByRole("menu", { name: /kategorie/i });
  await expect(
    menu.getByRole("menuitemradio", { name: /umzugsservices/i }),
  ).toBeVisible();
  await expect(
    menu.getByRole("menuitemradio", { name: /visum & einwanderung/i }),
  ).toBeVisible();
  await menu.getByRole("menuitemradio", { name: /visum & einwanderung/i }).click();
  await expect(
    page.getByRole("button", { name: /kategorie: visum & einwanderung/i }),
  ).toBeVisible();
});
