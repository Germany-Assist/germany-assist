import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  financeSummary,
  freshFreelancerOptions,
} from "./support/mocks.js";
import {
  expectBannedCopyAbsent,
  expectNoHorizontalOverflow,
  expectOneH1,
  expectReadableText,
  expectTargetFloor,
} from "./support/providerAudit.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const eventsCard = (page) =>
  page
    .locator(".ga-card")
    .filter({ has: page.getByRole("heading", { level: 2, name: /^events$/i }) });

async function boxFor(locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, "element should have a bounding box").not.toBeNull();
  return box;
}

async function expectLinkTarget(page, name, minHeight = 44) {
  const link = page.getByRole("main").getByRole("link", { name }).first();
  await expect(link).toBeVisible();
  const box = await link.boundingBox();
  expect(box, `${name} link should have a bounding box`).not.toBeNull();
  expect(box.height).toBeGreaterThanOrEqual(minHeight - 0.5);
}

async function kpiColumnCount(page) {
  return page.evaluate(() => {
    const card = [...document.querySelectorAll(".ga-card")].find((item) =>
      item.textContent.includes("Available balance"),
    );
    const grid = card?.parentElement;
    if (!grid) return 0;
    const columns = getComputedStyle(grid).gridTemplateColumns;
    return columns.split(" ").filter(Boolean).length;
  });
}

const makeActionOrders = () => {
  const now = new Date().toISOString();
  const soon = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
  const overdue = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const later = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
  const base = {
    serviceId: "srv_1",
    serviceType: "oneTime",
    relatedId: "var_1",
    amount: 49,
    currency: "eur",
    createdAt: now,
    updatedAt: now,
    client: { id: "u1", name: "Carla Client", email: "carla@example.com" },
    dispute: null,
  };
  return [
    {
      ...base,
      orderId: "ord_pending",
      serviceTitle: "Pending acceptance order",
      status: "pending_acceptance",
      acceptanceDeadline: soon,
    },
    {
      ...base,
      orderId: "ord_soon",
      serviceTitle: "Active order due soon",
      status: "active",
      dueAt: soon,
    },
    {
      ...base,
      orderId: "ord_overdue",
      serviceTitle: "Active order overdue",
      status: "active",
      dueAt: overdue,
    },
    {
      ...base,
      orderId: "ord_normal",
      serviceTitle: "Active order in progress",
      status: "active",
      dueAt: later,
    },
    {
      ...base,
      orderId: "ord_dispute",
      serviceTitle: "Disputed order",
      status: "active",
      dueAt: later,
      dispute: { id: "dsp_1", status: "open" },
    },
    {
      ...base,
      orderId: "ord_cancel",
      serviceTitle: "Cancellation requested order",
      status: "active",
      dueAt: later,
      cancellationRequestedBy: "client",
    },
    {
      ...base,
      orderId: "ord_long",
      serviceTitle:
        "A very long service title that should wrap or truncate safely inside a narrow mobile action row without pushing the badge amount or chevron off screen",
      status: "active",
      dueAt: later,
    },
  ];
};

test("desktop order puts the action queue before KPIs, services and events", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");

  await expect(
    page.getByRole("heading", { level: 1, name: /welcome back, pia/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /get your services live/i }),
  ).toHaveCount(0);
  const action = await boxFor(
    page.getByRole("heading", { level: 2, name: /action needed/i }),
  );
  const kpi = await boxFor(
    page.getByText("Available balance", { exact: true }).first(),
  );
  const services = await boxFor(
    page.getByRole("heading", { level: 2, name: /your services/i }),
  );
  const events = await boxFor(
    page.getByRole("heading", { level: 2, name: /^events$/i }),
  );

  expect(action.y).toBeLessThan(kpi.y);
  expect(kpi.y).toBeLessThan(services.y);
  expect(services.y).toBeLessThan(events.y);
  await expect(eventsCard(page)).toContainText(
    /free live sessions from germany assist and your own events/i,
  );
  expect(await kpiColumnCount(page)).toBe(4);
  await expectOneH1(page);
  await expectNoHorizontalOverflow(page);
  await expectReadableText(page);
  await expectTargetFloor(page);
  await expectBannedCopyAbsent(page);
});

test("mobile puts the action queue before KPIs and services and keeps KPI columns readable", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, {
      data: makeActionOrders(),
      meta: { page: 1, totalPages: 1, total: 7 },
    }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");

  const action = await boxFor(
    page.getByRole("heading", { level: 2, name: /action needed/i }),
  );
  const kpi = await boxFor(
    page.getByText("Available balance", { exact: true }).first(),
  );
  const services = await boxFor(
    page.getByRole("heading", { level: 2, name: /your services/i }),
  );

  expect(action.y).toBeLessThan(kpi.y);
  expect(action.y).toBeLessThan(services.y);
  expect(action.y).toBeLessThan(500);
  expect(await kpiColumnCount(page)).toBe(2);
  await expectNoHorizontalOverflow(page);
  await expectTargetFloor(page);

  await page.setViewportSize({ width: 360, height: 800 });
  expect(await kpiColumnCount(page)).toBe(2);
  await expectNoHorizontalOverflow(page);

  await page.setViewportSize({ width: 320, height: 720 });
  expect(await kpiColumnCount(page)).toBe(1);
  await expectNoHorizontalOverflow(page);
  await expectTargetFloor(page);

  // Long titles and the row badge/amount/chevron stay inside the viewport.
  const clippedRows = await page.evaluate(() =>
    [...document.querySelectorAll('a[href^="/dashboard/orders/"]')]
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return { href: el.getAttribute("href"), left: rect.left, right: rect.right };
      })
      .filter((item) => item.left < -1 || item.right > window.innerWidth + 1),
  );
  expect(clippedRows).toEqual([]);
});

test("empty badges are not rendered but existing badges render as compact chips", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 2, name: /your services/i })).toBeVisible();
  await expect(page.getByText("Badges", { exact: true })).toHaveCount(0);
  await expect(
    page.getByText(/no qualification badges yet|no badges yet/i),
  ).toHaveCount(0);
  await expect(page.getByText("🏅")).toHaveCount(0);

  await page.route("**/api/serviceProvider/me/badges", (route) =>
    json(route, {
      data: [
        {
          key: "certified_teacher",
          name: "Certified Teacher",
          kind: "qualification",
          description: "Teaching credential for Goethe, TELC, TestDaF.",
          icon: "🎓",
        },
        {
          key: "top_rated",
          name: "Top Rated",
          kind: "performance",
          description: "Top 10% of the category.",
          icon: "⚡",
        },
      ],
    }),
  );
  await page.reload();
  await expect(page.getByText("Certified Teacher")).toBeVisible();
  await expect(page.getByText("Top Rated")).toBeVisible();
  await expect(page.getByText("Performance", { exact: true })).toBeVisible();
  await expect(page.getByText(/🎓|⚡|🏅/)).toHaveCount(0);
  await expect(page.getByText("Badges", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("main").getByRole("link", { name: /verification/i }),
  ).toHaveAttribute("href", "/dashboard/verification");
  await expectLinkTarget(page, /verification/i);
  await expectTargetFloor(page);
  await expectNoHorizontalOverflow(page);
});

test("fresh owner never sees the duplicate amber note while the setup card is visible", async ({
  page,
}) => {
  // Verified email + pending identity: ADR 0016 gates email-unverified
  // accounts out of the dashboard entirely, so the setup card is exercised
  // with the email step already done.
  await installApiMocks(page, {
    ...freshFreelancerOptions,
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");

  await expect(
    page.getByRole("heading", { name: /get your services live/i }),
  ).toBeVisible();
  const blockedCopy = page.getByText(
    /identity verification must be approved before services can be created|you need an approved identity and a verified category credential/i,
  );
  await expect(blockedCopy).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /open setup guide/i }).first(),
  ).toHaveAttribute("href", "/dashboard/getting-started");

  await page
    .getByRole("button", { name: /hide setup guide from dashboard/i })
    .click();
  await expect(blockedCopy).toBeVisible();
  await expect(
    page.getByRole("link", { name: /open verification centre/i }).first(),
  ).toHaveAttribute("href", "/dashboard/verification");
});

test("operations rep sees the operations subtitle, no earnings copy and a non-duplicate active hint", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider_rep" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");

  const subtitle = page.locator("h1 + p").first();
  await expect(subtitle).toBeVisible();
  await expect(subtitle).toContainText(
    /orders, listings and client activity/i,
  );
  await expect(subtitle).not.toContainText(/earnings/i);
  await expect(page.getByText(/snapshot of your earnings/i)).toHaveCount(0);
  await expect(page.getByText("Available balance", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Pending earnings", { exact: true })).toHaveCount(0);
  await expect(
    page.getByText("Active orders", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Orders you still need to deliver", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/^1 in progress$/i)).toHaveCount(0);
});

test("events card shows the next upcoming event, a truthful empty state and a compact error state", async ({
  page,
}) => {
  const eventDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const nextEvent = {
    id: "evt_next",
    title: "Next Live Session",
    description: "A live Q&A session.",
    eventDate: eventDate.toISOString().slice(0, 10),
    startTime: "18:00",
    endTime: "19:00",
    eventStartAt: eventDate.toISOString(),
    capacity: 100,
    registeredCount: 12,
    status: "active",
    isOwner: false,
  };

  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/events/provider/mine**", (route) =>
    json(route, {
      data: [nextEvent],
      stats: { active: 1, totalRegistrations: 12 },
      meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
    }),
  );
  await page.goto("/dashboard");
  const card = eventsCard(page);
  await expect(card).toContainText(/next event/i);
  await expect(card).toContainText("Next Live Session");
  await expect(card).toContainText("12 / 100 registered");
  await expect(card).not.toContainText(/active events/i);
  await expect(card).not.toContainText(/total registrations/i);
  await expectLinkTarget(page, /browse/i);

  await page.route("**/api/events/provider/mine**", (route) =>
    json(route, {
      data: [],
      stats: { active: 0, totalRegistrations: 0 },
      meta: { page: 1, limit: 5, total: 0, totalPages: 1 },
    }),
  );
  await page.reload();
  const emptyCard = eventsCard(page);
  await expect(emptyCard).toContainText(/no upcoming events/i);
  await expect(emptyCard).not.toContainText("Next Live Session");
  await expect(emptyCard).not.toContainText(/active events/i);
  await expect(emptyCard).not.toContainText(/total registrations/i);
  await expectLinkTarget(page, /browse/i);

  await page.route("**/api/events/provider/mine**", (route) =>
    json(route, { message: "Events unavailable" }, 500),
  );
  await page.reload();
  const errorCard = eventsCard(page);
  await expect(errorCard).toContainText(/events unavailable/i);
  await expect(errorCard).not.toContainText(/active events/i);
  await expect(errorCard).not.toContainText(/total registrations/i);
  await expectLinkTarget(page, /browse/i);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("action queue states an explicit reason per row and keeps a single order-detail link", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, {
      data: makeActionOrders(),
      meta: { page: 1, totalPages: 1, total: 7 },
    }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");

  await expect(
    page.getByText(/orders needing attention: 7/i),
  ).toBeVisible();
  await expect(page.getByText(/accept by .* · due soon/i)).toBeVisible();
  await expect(page.getByText(/complete by .* · due soon/i)).toBeVisible();
  await expect(page.getByText(/complete by .* · overdue/i)).toBeVisible();
  await expect(page.getByText(/in progress · complete by/i).first()).toBeVisible();
  await expect(page.getByText(/dispute under review/i)).toBeVisible();
  await expect(
    page.getByText(/client requested cancellation/i),
  ).toBeVisible();

  const disputedRow = page.locator('a[href="/dashboard/orders/ord_dispute"]');
  await expect(disputedRow).toBeVisible();
  await expect(disputedRow).toContainText(/dispute under review/i);
  await expect(disputedRow.locator("button")).toHaveCount(0);
  await expect(disputedRow.locator("svg").last()).toBeVisible();
});

test("empty action queue shows the all caught up state", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, { data: [], meta: { page: 1, totalPages: 1, total: 0 } }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");
  await expect(page.getByText(/all caught up/i).first()).toBeVisible();
  await expect(
    page.getByText(/no pending or active orders right now/i),
  ).toBeVisible();
});

test("dashboard standalone links meet the 44px target floor", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/payouts/provider/summary", (route) =>
    json(route, { ...financeSummary, openDisputes: 2 }),
  );
  await page.route("**/api/serviceProvider/me/badges", (route) =>
    json(route, {
      data: [
        {
          key: "certified_teacher",
          name: "Certified Teacher",
          kind: "qualification",
          description: "Teaching credential.",
        },
      ],
    }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");

  await expectLinkTarget(page, /verification/i);
  await expectLinkTarget(page, /all services/i);
  await expectLinkTarget(page, /all orders/i);
  await expectLinkTarget(page, /open disputes/i);
  await expectLinkTarget(page, /browse/i);
  await expectTargetFloor(page);
});

test("Arabic RTL rotates dashboard arrow icons and removes literal arrow glyphs", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.addInitScript(() => localStorage.setItem("ga_language", "ar"));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const links = page.locator("a.ga-target-link");
  await expect(links.first()).toBeVisible();
  expect(await links.count()).toBeGreaterThanOrEqual(3);
  const texts = await links.allInnerTexts();
  expect(texts.join(" ")).not.toContain("→");
  expect(texts.join(" ")).not.toContain("←");

  const arrowTransforms = await page
    .locator('a.ga-target-link svg[class*="rtl:rotate-180"]')
    .evaluateAll((icons) =>
      icons.map((icon) => getComputedStyle(icon).transform),
    );
  expect(arrowTransforms.length).toBeGreaterThanOrEqual(3);
  expect(arrowTransforms.every((transform) => transform !== "none")).toBe(true);
});

test("dashboard fits 320 and 390 in light and dark mode with one h1 and readable text", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/order/serviceProvider/getAll**", (route) =>
    json(route, {
      data: makeActionOrders(),
      meta: { page: 1, totalPages: 1, total: 7 },
    }),
  );

  for (const theme of ["light", "dark"]) {
    await page.goto("/dashboard");
    await page.evaluate(
      ({ value }) => window.localStorage.setItem("ga_theme", value),
      { value: theme },
    );
    await page.reload();
    const html = page.locator("html");
    if (theme === "dark") {
      await expect(html).toHaveClass(/dark/);
    } else {
      await expect(html).not.toHaveClass(/dark/);
    }
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 320, height: 720 },
    ]) {
      await page.setViewportSize(viewport);
      await expectOneH1(page);
      await expectNoHorizontalOverflow(page);
      await expectReadableText(page);
      await expectTargetFloor(page);
      await expectBannedCopyAbsent(page);
      await expect(
        page.getByRole("heading", { level: 2, name: /action needed/i }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 2, name: /your services/i }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 2, name: /^events$/i }),
      ).toBeVisible();
    }
  }
});
