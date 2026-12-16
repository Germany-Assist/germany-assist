import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  serviceList,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

const fullServices = Array.from({ length: 10 }).map((_, index) => ({
  ...serviceList[index % 2],
  id: `srv_x${index + 1}`,
  title: `Service ${index + 1}`,
  description: `Description for service ${index + 1}.`,
  serviceProvider: `Provider ${index + 1}`,
  categoryTitle: index % 2 === 0 ? "relocation" : "visa",
  categoryLabel: index % 2 === 0 ? "Relocation" : "Visa",
  createdAt: new Date(
    Date.now() - (index + 1) * 24 * 60 * 60 * 1000,
  ).toISOString(),
}));

const fullCategories = [
  { title: "career-coaching", label: "Career Coaching" },
  { title: "certificate-recognition", label: "Certificate Recognition" },
  { title: "german-language", label: "German Language" },
  { title: "translation-services", label: "Translation Services" },
  { title: "visa-immigration", label: "Visa & Immigration" },
  { title: "recruitment-services", label: "Recruitment Services" },
  { title: "relocation-services", label: "Relocation Services" },
  {
    title: "university-student-services",
    label: "University Student Services",
  },
  { title: "visa", label: "Visa" },
].map((category, index) => ({
  id: index + 1,
  ...category,
  subcategories: [],
}));

async function setup(page, { full = false, lang = "en" } = {}) {
  await page.addInitScript((code) => {
    localStorage.setItem("ga_language", code);
    localStorage.setItem(
      "ga:analytics:consent:v1",
      JSON.stringify({ analytics: false, marketing: false, version: "1" }),
    );
  }, lang);
  await installApiMocks(page, {
    role: "guest",
    ...(full ? { services: fullServices } : {}),
  });
  if (full) {
    await page.route("**/api/meta**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ categories: fullCategories }),
      }),
    );
  }
}

test("event spotlight shows a skeleton while events load and never claims no sessions", async ({
  page,
}) => {
  await setup(page);
  let releaseEvents;
  const gate = new Promise((resolve) => {
    releaseEvents = resolve;
  });
  await page.route("**/api/events?**", async (route) => {
    await Promise.race([
      gate,
      new Promise((resolve) => setTimeout(resolve, 8000)),
    ]);
    return route.fallback();
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const spotlight = page.locator("main .snap-x");
  await expect(spotlight.locator('[role="status"]')).toHaveAttribute(
    "aria-label",
    /loading events/i,
  );
  await expect(page.getByText(/no sessions scheduled/i)).toHaveCount(0);

  releaseEvents();
  await expect(
    spotlight.getByRole("link", { name: /view session/i }),
  ).toBeVisible();
  await expect(page.getByText(/no sessions scheduled/i)).toHaveCount(0);
});

test("failed events show an explicit unavailable state with retry", async ({
  page,
}) => {
  await setup(page);
  let eventRequests = 0;
  await page.route("**/api/events?**", (route) => {
    eventRequests += 1;
    if (eventRequests === 1) {
      return route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "boom" }),
      });
    }
    return route.fallback();
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const spotlight = page.locator("main .snap-x");
  await expect(
    spotlight.getByRole("heading", { name: /events unavailable/i }),
  ).toBeVisible();
  await expect(page.getByText(/no sessions scheduled/i)).toHaveCount(0);
  await expect(
    spotlight.getByRole("link", { name: /browse events/i }),
  ).toHaveAttribute("href", "/events");

  await spotlight.getByRole("button", { name: /try again/i }).click();
  await expect(
    spotlight.getByRole("link", { name: /view session/i }),
  ).toBeVisible();
  expect(eventRequests).toBeGreaterThanOrEqual(2);
  await expect(
    spotlight.getByRole("heading", { name: /events unavailable/i }),
  ).toHaveCount(0);
});

test("home discovery counts unique rendered services and never duplicates cards", async ({
  page,
}) => {
  await setup(page, { full: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await expect(
    page.locator("#discover-results [role=status]").first(),
  ).toHaveText(/showing 10 of 10 services/i);
  const hrefs = await page
    .locator('main a[href^="/service/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs).toHaveLength(10);
  expect(new Set(hrefs).size).toBe(10);
});

test("tiny catalogue shows spotlights without duplicating them in the grid", async ({
  page,
}) => {
  await setup(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await expect(
    page.locator("#discover-results [role=status]").first(),
  ).toHaveText(/showing 2 of 2 services/i);
  const hrefs = await page
    .locator('main a[href^="/service/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs).toHaveLength(2);
  expect(new Set(hrefs).size).toBe(2);
  await expect(
    page.locator('#discover-results a[href^="/service/"]'),
  ).toHaveCount(0);
});

test("phones cap the discovery grid at four cards with view-all CTA and meet layout targets", async ({
  page,
}) => {
  await setup(page, { full: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((resolve) => setTimeout(resolve, 1500))])).catch(() => {});

  await expect(
    page.locator("#discover-results [role=status]").first(),
  ).toHaveText(/showing 6 of 10 services/i);
  await expect(
    page.locator('#discover-results a[href^="/service/"]'),
  ).toHaveCount(4);
  const cta = page.locator('#discover-results a[href="/services"]');
  await expect(cta).toBeVisible();
  await expect(cta).toContainText(/view all 10 services/i);

  const layout = await page.evaluate(() => {
    const allServices = [...document.querySelectorAll('main a[href^="/service/"]')];
    const gridServices = [
      ...document.querySelectorAll('#discover-results a[href^="/service/"]'),
    ];
    const top = (el) => el.getBoundingClientRect().top + window.scrollY;
    return {
      docHeight: document.documentElement.scrollHeight,
      firstServiceTop: top(allServices[0]),
      firstGridTop: top(gridServices[0]),
    };
  });
  expect(layout.firstServiceTop).toBeLessThanOrEqual(2100);
  expect(layout.firstGridTop).toBeLessThanOrEqual(2350);
  expect(layout.docHeight).toBeLessThanOrEqual(6300);
  await expectNoHorizontalScroll(page);

  await page.setViewportSize({ width: 320, height: 780 });
  await page.waitForTimeout(150);
  await expect(
    page.locator('#discover-results a[href^="/service/"]'),
  ).toHaveCount(4);
  await expectNoHorizontalScroll(page);
});

test("filtered phone view keeps category context in count and view-all CTA", async ({
  page,
}) => {
  await setup(page, { full: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?category=visa");
  await page.waitForLoadState("networkidle");

  await expect(
    page.locator("#discover-results [role=status]").first(),
  ).toHaveText(/showing 4 of 5 matching services/i);
  await expect(
    page.locator('#discover-results a[href^="/service/"]'),
  ).toHaveCount(4);
  const filteredLinks = page.getByRole("link", {
    name: /view all visa services \(5\)/i,
  });
  await expect(filteredLinks).toHaveCount(2);
  for (const link of await filteredLinks.all()) {
    await expect(link).toHaveAttribute("href", "/services?category=visa");
  }
});

test("filtered desktop view preserves the category when viewing all services", async ({
  page,
}) => {
  await setup(page, { full: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?category=visa");
  await page.waitForLoadState("networkidle");

  await expect(
    page.locator("#discover-results [role=status]").first(),
  ).toHaveText(/showing 5 of 5 matching services/i);
  const headerLink = page.getByRole("link", {
    name: /view all visa services \(5\)/i,
  });
  await expect(headerLink).toHaveCount(1);
  await expect(headerLink).toHaveAttribute("href", "/services?category=visa");
  await headerLink.click();
  await expect(page).toHaveURL(/\/services\?category=visa/);
});

test("events view links to all events and event cards expose full context", async ({
  page,
}) => {
  await setup(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await page
    .locator("#discover-category-rail")
    .getByRole("button", { name: /^events$/i })
    .click();
  await expect(page).toHaveURL(/category=events/);
  await expect(
    page.locator("#discover-results [role=status]").first(),
  ).toHaveText(/1 upcoming event/i);
  await expect(
    page.getByRole("link", { name: /view all events/i }),
  ).toHaveAttribute("href", "/events");

  const card = page.getByRole("link", { name: /blue card q&a/i });
  await expect(card).toBeVisible();
  expect(await card.getAttribute("aria-label")).toBeNull();
  await expect(card).toHaveAccessibleName(
    /Free.*\d{2} \w{3} \d{4} · \d{2}:\d{2}.*Blue Card Q&A.*Hosted by Germany Assist/i,
  );
});

test("Arabic view isolates prices in LTR and flips forward arrows", async ({
  page,
}) => {
  await setup(page, { lang: "ar" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const result = await page.evaluate(() => {
    const spotlight = document.querySelector('.snap-x a[href^="/service/"]');
    const price = spotlight?.querySelector("bdi");
    const arrows = [...document.querySelectorAll("main svg.lucide-arrow-right")];
    return {
      priceText: price?.textContent.trim() || "",
      priceDir: price?.getAttribute("dir") || null,
      priceComputedDir: price ? getComputedStyle(price).direction : null,
      spotlightHasEUR: spotlight?.textContent.includes("EUR") || false,
      arrowCount: arrows.length,
      arrowTransforms: arrows.map((icon) => getComputedStyle(icon).transform),
    };
  });

  expect(result.priceText).toMatch(/49,00\s*€/);
  expect(result.priceDir).toBe("ltr");
  expect(result.priceComputedDir).toBe("ltr");
  expect(result.spotlightHasEUR).toBe(false);
  expect(result.arrowCount).toBeGreaterThan(0);
  for (const transform of result.arrowTransforms) {
    expect(transform).toBe("matrix(-1, 0, 0, -1, 0, 0)");
  }
});

test("category rail fits all categories at 1440 and exposes a scroll affordance on phones", async ({
  page,
}) => {
  await setup(page, { full: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const desktop = await page.evaluate(() => {
    const rail = document.querySelector("#discover-category-rail");
    const railRect = rail.getBoundingClientRect();
    const buttons = [...rail.querySelectorAll("button")];
    return {
      buttonCount: buttons.length,
      overflow: rail.scrollWidth - rail.clientWidth,
      paddingStart: parseFloat(getComputedStyle(rail).paddingLeft),
      allInside: buttons.every((button) => {
        const rect = button.getBoundingClientRect();
        return rect.left >= railRect.left - 1 && rect.right <= railRect.right + 1;
      }),
      clippedLabels: buttons.filter((button) => {
        const label = button.querySelectorAll("span")[1];
        return (
          !label ||
          label.scrollWidth > label.clientWidth + 1 ||
          label.scrollHeight > label.clientHeight + 1
        );
      }).length,
    };
  });
  expect(desktop.buttonCount).toBe(11);
  expect(desktop.overflow).toBeLessThanOrEqual(1);
  expect(desktop.allInside).toBe(true);
  expect(desktop.clippedLabels).toBe(0);
  expect(desktop.paddingStart).toBeGreaterThanOrEqual(4);
  await expect(
    page.locator('[aria-controls="discover-category-rail"]'),
  ).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  const next = page.getByRole("button", { name: /scroll categories forward/i });
  await expect(next).toBeVisible();
  const before = await page
    .locator("#discover-category-rail")
    .evaluate((el) => Math.abs(el.scrollLeft));
  await next.click();
  await page.waitForTimeout(450);
  const after = await page
    .locator("#discover-category-rail")
    .evaluate((el) => Math.abs(el.scrollLeft));
  expect(after).toBeGreaterThan(before);
  await expect(
    page.getByRole("button", { name: /scroll categories back/i }),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("services error state shows one clear unavailable message", async ({
  page,
}) => {
  await setup(page);
  await page.route("**/api/service?**", (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ message: "boom" }),
    }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  await expect(
    page.locator("#discover-results [role=status]").first(),
  ).toHaveText(/services unavailable/i);
  await expect(page.getByText(/we couldn't load services/i)).toHaveCount(1);
  await expect(
    page.locator("#discover-results").getByRole("alert"),
  ).toBeVisible();
  await expect(
    page.locator("#discover-results").getByRole("button", {
      name: /try again/i,
    }),
  ).toBeVisible();
});
