import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  serviceDetail,
} from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const CONSENT_KEY = "ga:analytics:consent:v1";

const reviewFixtures = [
  {
    id: "rev_1",
    rating: 5,
    body: "Clear guidance from the first call to the final checklist.",
    user: { id: "usr_a", name: "Anna Becker" },
  },
  {
    id: "rev_2",
    rating: 5,
    body: "The Anmeldung appointment was booked within a week.",
    user: { id: "usr_b", name: "Omar Haddad" },
  },
  {
    id: "rev_3",
    rating: 4,
    body: "Helpful feedback on my CV and interview preparation.",
    user: { id: "usr_c", name: "Lena Fischer" },
  },
  {
    id: "rev_4",
    rating: 5,
    body: "Precise answers about the visa documents I needed.",
    user: { id: "usr_d", name: "Jonas Weber" },
  },
  {
    id: "rev_5",
    rating: 4,
    body: "Good overview of housing search options in Berlin.",
    user: { id: "usr_e", name: "Sara Klein" },
  },
  {
    id: "rev_6",
    rating: 5,
    body: "Responsive and well organised throughout the move.",
    user: { id: "usr_f", name: "Daniel Roth" },
  },
];

const dismissConsent = async (page) => {
  await page.addInitScript((key) => {
    try {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          analytics: false,
          marketing: false,
          version: "1",
          decidedAt: "2026-12-01T10:00:00.000Z",
        }),
      );
    } catch {
      // localStorage may be unavailable for non-http documents.
    }
  }, CONSENT_KEY);
};

const mockServiceDetail = async (page, body) => {
  await page.route("**/api/service/srv_1", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return typeof body === "function" ? body(route) : json(route, body);
  });
};

const findSmallText = async (rootLocator) =>
  rootLocator.evaluate((root) => {
    const results = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      const text = (node.textContent || "").trim();
      const parent = node.parentElement;
      node = walker.nextNode();
      if (!text || !parent) continue;
      const style = window.getComputedStyle(parent);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = parent.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const fontSize = parseFloat(style.fontSize);
      if (fontSize < 11) {
        results.push({
          text: text.slice(0, 80),
          fontSize,
          tag: parent.tagName,
        });
      }
    }
    return results;
  });

test("contradictory aggregate shows count, rating, unavailable state and retry recovery", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "guest" });
  let serviceGets = 0;
  await mockServiceDetail(page, (route) => {
    serviceGets += 1;
    if (serviceGets === 1) {
      return json(route, {
        ...serviceDetail,
        rating: 4.9,
        totalReviews: 6,
        reviews: [],
      });
    }
    return json(route, {
      ...serviceDetail,
      rating: 4.9,
      totalReviews: 6,
      reviews: reviewFixtures.slice(0, 4),
    });
  });

  await page.goto("/service/srv_1");

  const reviewsSection = page.locator("#reviews");
  await expect(
    page.getByRole("heading", { level: 2, name: "Reviews" }),
  ).toBeVisible();
  await expect(
    reviewsSection.getByRole("img", {
      name: "Average rating: 4.9 out of 5",
    }),
  ).toBeVisible();
  await expect(
    reviewsSection.getByText("6 Reviews", { exact: true }),
  ).toBeVisible();
  await expect(
    reviewsSection.getByText(
      "Reviews couldn't be displayed right now. Try again.",
    ),
  ).toBeVisible();
  await expect(reviewsSection.getByText(/No reviews yet/)).toHaveCount(0);

  const retry = reviewsSection.getByRole("button", {
    name: /^Try again$/i,
  });
  await expect(retry).toBeVisible();
  await retry.click();

  await expect.poll(() => serviceGets).toBeGreaterThanOrEqual(2);
  await expect(
    reviewsSection.getByText(reviewFixtures[0].body),
  ).toBeVisible();
});

test("zero aggregate renders the empty state without a rating or count", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "guest" });
  await mockServiceDetail(page, {
    ...serviceDetail,
    rating: 0,
    totalReviews: 0,
    reviews: [],
  });

  await page.goto("/service/srv_1");

  const reviewsSection = page.locator("#reviews");
  await expect(
    page.getByRole("heading", { level: 2, name: "Reviews" }),
  ).toBeVisible();
  await expect(
    reviewsSection.getByText(
      "No reviews yet. Be the first to share your experience.",
    ),
  ).toBeVisible();
  await expect(
    reviewsSection.getByRole("img", { name: /Average rating/i }),
  ).toHaveCount(0);
  await expect(reviewsSection.getByText(/^\d+ Reviews$/)).toHaveCount(0);
  await expect(
    reviewsSection.getByRole("button", { name: "Show all reviews" }),
  ).toHaveCount(0);
});

test("review list opens a focus-trapped side panel with real counts", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "guest" });
  await mockServiceDetail(page, {
    ...serviceDetail,
    rating: 4.8,
    totalReviews: 12,
    reviews: reviewFixtures.slice(0, 4),
  });
  await page.route("**/api/review/service/srv_1", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, reviewFixtures);
  });

  await page.goto("/service/srv_1");

  const reviewsSection = page.locator("#reviews");
  await expect(
    reviewsSection.getByRole("heading", { level: 2, name: "Reviews" }),
  ).toBeVisible();
  await expect(
    reviewsSection.getByRole("img", {
      name: "Average rating: 4.8 out of 5",
    }),
  ).toBeVisible();
  await expect(
    reviewsSection.getByText("12 Reviews", { exact: true }),
  ).toBeVisible();
  await expect(
    reviewsSection.getByRole("img", { name: /^Rated / }),
  ).toHaveCount(4);
  await expect(
    reviewsSection.getByRole("heading", { level: 3, name: "Anna Becker" }),
  ).toBeVisible();

  const showAll = reviewsSection.getByRole("button", {
    name: "Show all reviews",
  });
  await expect(showAll).toBeVisible();

  const panel = page.locator(
    '[role="dialog"][aria-modal="true"][aria-label="All reviews"]',
  );
  await expect(panel).not.toBeVisible();
  await expect
    .poll(() => panel.evaluate((el) => Boolean(el.closest("[inert]"))))
    .toBe(true);

  await showAll.click();
  await expect(panel).toBeVisible();
  await expect
    .poll(() => panel.evaluate((el) => !el.closest("[inert]")))
    .toBe(true);
  await expect(panel.getByText("6 verified experiences")).toBeVisible();
  await expect(panel.getByText(reviewFixtures[5].body)).toBeVisible();

  const closeButton = panel.getByRole("button", {
    name: "Close reviews panel",
  });
  const closeBox = await closeButton.boundingBox();
  expect(closeBox.width).toBeGreaterThanOrEqual(43.5);
  expect(closeBox.height).toBeGreaterThanOrEqual(43.5);

  const activeInsidePanel = () =>
    panel.evaluate((el) => el.contains(document.activeElement));
  await expect.poll(activeInsidePanel).toBe(true);

  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press("Tab");
    await expect.poll(activeInsidePanel).toBe(true);
  }
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press("Shift+Tab");
    await expect.poll(activeInsidePanel).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(panel).not.toBeVisible();
  await expect
    .poll(() => panel.evaluate((el) => Boolean(el.closest("[inert]"))))
    .toBe(true);
  await expect(showAll).toBeFocused();
});

test("review prompt is secondary and review controls meet target and type floors", async ({
  page,
}) => {
  await dismissConsent(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await installApiMocks(page, { role: "client", reviewEligible: true });
  await mockServiceDetail(page, {
    ...serviceDetail,
    rating: 4.8,
    totalReviews: 12,
    reviews: reviewFixtures.slice(0, 4),
  });
  await page.route("**/api/review/service/srv_1", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, reviewFixtures);
  });
  await page.route("**/api/order/client/owned-service/srv_1", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, { data: [] });
  });

  await page.goto("/service/srv_1");

  const reviewsSection = page.locator("#reviews");
  await expect(
    reviewsSection.getByRole("heading", { level: 2, name: "Reviews" }),
  ).toBeVisible();
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(
    reviewsSection.getByRole("heading", { level: 3, name: "Anna Becker" }),
  ).toBeVisible();

  const leaveButton = reviewsSection.getByRole("button", {
    name: "Leave a review",
  });
  await expect(leaveButton).toBeVisible();
  const promptClasses = await leaveButton.evaluate((el) => el.className);
  expect(promptClasses).toContain("btn-secondary");
  expect(promptClasses).not.toContain("btn-primary");

  expect(await findSmallText(reviewsSection)).toEqual([]);

  await leaveButton.click();
  const dialog = page.getByRole("dialog", { name: "Leave a review" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("heading", { level: 3, name: "Leave a review" }),
  ).toBeVisible();

  const closeButton = dialog.getByRole("button", {
    name: "Close review dialog",
  });
  const closeBox = await closeButton.boundingBox();
  expect(closeBox.width).toBeGreaterThanOrEqual(43.5);
  expect(closeBox.height).toBeGreaterThanOrEqual(43.5);

  const starButtons = dialog.getByRole("button", {
    name: /^Rate \d out of 5$/,
  });
  await expect(starButtons).toHaveCount(5);
  for (let i = 0; i < 5; i += 1) {
    const box = await starButtons.nth(i).boundingBox();
    expect(box.width, `star ${i + 1} width`).toBeGreaterThanOrEqual(43.5);
    expect(box.height, `star ${i + 1} height`).toBeGreaterThanOrEqual(43.5);
  }

  const dialogOverflow = await dialog.evaluate(
    (el) => el.scrollWidth - el.clientWidth,
  );
  expect(dialogOverflow).toBeLessThanOrEqual(1);

  const helperFontSizes = await dialog
    .locator("#review-body-help, #review-body-help *")
    .evaluateAll((els) =>
      els.map((el) => parseFloat(getComputedStyle(el).fontSize)),
    );
  expect(helperFontSizes.length).toBeGreaterThan(0);
  for (const size of helperFontSizes) {
    expect(size).toBeGreaterThanOrEqual(11);
  }

  expect(await findSmallText(dialog)).toEqual([]);

  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(leaveButton).toBeFocused();
  await expectNoHorizontalScroll(page);
});
