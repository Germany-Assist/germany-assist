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

const escapeRegExp = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

const waitForSettled = async (page) => {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page
    .evaluate(() =>
      Promise.race([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]),
    )
    .catch(() => {});
  await page.waitForTimeout(150);
};

const waitForProfileHeading = async (page) => {
  await expect(
    page.getByRole("heading", { level: 1, name: /relocation package/i }),
  ).toBeVisible();
};

const getBookingAside = (page) => page.locator("aside").first();
const getBookingCard = (page) => page.locator("aside > section").first();
const getStickyBar = (page) =>
  page.locator("div.fixed.inset-x-0.bottom-0").first();

const switchLanguage = async (page, language) => {
  await page.evaluate(
    (code) => window.localStorage.setItem("ga_language", code),
    language,
  );
  await page.reload();
  await waitForSettled(page);
  await waitForProfileHeading(page);
};

const BOOK_NOW_LABELS = {
  en: "Book now",
  de: "Jetzt buchen",
  ar: "احجز الآن",
};

const createDeferred = () => {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

test("desktop 1440x900 keeps the booking panel and Book now above the fold in EN, DE and AR", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/service/srv_1");
  await waitForSettled(page);
  await waitForProfileHeading(page);

  let currentLanguage = "en";
  for (const language of ["en", "de", "ar"]) {
    if (currentLanguage !== language) {
      await switchLanguage(page, language);
      currentLanguage = language;
    }

    const asideBox = await getBookingAside(page).boundingBox();
    expect(asideBox, `${language} booking panel`).not.toBeNull();
    expect(
      asideBox.y,
      `${language} booking panel top`,
    ).toBeLessThanOrEqual(420.5);

    const bookNow = page
      .getByRole("button", {
        name: new RegExp(`^${escapeRegExp(BOOK_NOW_LABELS[language])}$`, "i"),
      })
      .filter({ visible: true })
      .first();
    await expect(bookNow, `${language} Book now`).toBeVisible();
    const buttonBox = await bookNow.boundingBox();
    expect(buttonBox, `${language} Book now rect`).not.toBeNull();
    expect(
      buttonBox.y + buttonBox.height,
      `${language} Book now bottom`,
    ).toBeLessThanOrEqual(900.5);
    await expectNoHorizontalScroll(page);
  }
});

test("mobile sticky bar shows the package, opens the Change sheet, updates selection and URL, and keeps one primary", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "guest" });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 720 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/service/srv_1");
    await waitForSettled(page);
    await waitForProfileHeading(page);

    const bar = getStickyBar(page);
    await expect(bar).toBeVisible();
    const barBox = await bar.boundingBox();
    expect(barBox).not.toBeNull();
    expect(barBox.y).toBeLessThan(viewport.height);
    expect(barBox.y + barBox.height).toBeLessThanOrEqual(viewport.height + 1);
    expect(barBox.y + barBox.height).toBeGreaterThanOrEqual(
      viewport.height - 2,
    );
    await expect(bar).toContainText(/Basic/i);
    await expect(bar).toContainText(/49,00\s*€/);
    await expectNoHorizontalScroll(page);

    const barOverflow = await bar.evaluate((element) => {
      const offenders = [];
      const rootRect = element.getBoundingClientRect();
      if (rootRect.left < -1 || rootRect.right > window.innerWidth + 1) {
        offenders.push({ tag: element.tagName, text: "bar" });
      }
      element.querySelectorAll("*").forEach((child) => {
        const style = window.getComputedStyle(child);
        if (style.display === "none" || style.visibility === "hidden") return;
        const rect = child.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        if (rect.left < -1 || rect.right > window.innerWidth + 1) {
          offenders.push({
            tag: child.tagName,
            text: (child.textContent || "").trim().slice(0, 40),
            left: rect.left,
            right: rect.right,
          });
        }
      });
      return offenders;
    });
    expect(barOverflow, `bar overflow at ${viewport.width}px`).toEqual([]);

    const visiblePrimaries = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll("button, a")];
      return nodes
        .filter((element) => {
          const style = window.getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          if (
            style.display === "none" ||
            style.visibility === "hidden" ||
            rect.width === 0 ||
            rect.height === 0 ||
            rect.bottom <= 0 ||
            rect.top >= window.innerHeight ||
            rect.right <= 0 ||
            rect.left >= window.innerWidth
          ) {
            return false;
          }
          const className =
            typeof element.className === "string" ? element.className : "";
          if (!/\bbg-solid\b|\bbtn-primary\b/.test(className)) return false;
          return !element.closest('[aria-hidden="true"]');
        })
        .map((element) => ({
          text: (element.textContent || "").trim(),
          inBar: Boolean(
            element.closest("div.fixed.inset-x-0.bottom-0.lg\\:hidden") ||
              element.closest("div.fixed.inset-x-0.bottom-0"),
          ),
        }));
    });
    expect(
      visiblePrimaries,
      `only one visible filled primary at ${viewport.width}px`,
    ).toHaveLength(1);
    expect(visiblePrimaries[0].inBar).toBe(true);
    expect(visiblePrimaries[0].text).toMatch(/book now/i);

    const changeButton = bar.getByRole("button", { name: /^Change$/i });
    await expect(changeButton).toBeVisible();
    const changeBox = await changeButton.boundingBox();
    expect(changeBox.height).toBeGreaterThanOrEqual(43.5);
    expect(changeBox.width).toBeGreaterThanOrEqual(43.5);

    await changeButton.click();
    const dialog = page.getByRole("dialog", { name: /choose an option/i });
    await expect(dialog).toBeVisible();
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox.x).toBeGreaterThanOrEqual(-0.5);
    expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(
      viewport.width + 0.5,
    );
    expect(dialogBox.y).toBeGreaterThanOrEqual(-0.5);
    expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(
      viewport.height + 0.5,
    );
    await expectNoHorizontalScroll(page);

    const closeButton = dialog.getByRole("button", {
      name: /close options/i,
    });
    const closeBox = await closeButton.boundingBox();
    expect(closeBox.height).toBeGreaterThanOrEqual(43.5);
    expect(closeBox.width).toBeGreaterThanOrEqual(43.5);

    const basic = dialog.getByRole("button", { name: /^Basic/i });
    const premium = dialog.getByRole("button", { name: /^Premium/i });
    await expect(basic).toHaveAttribute("aria-pressed", "true");
    await expect(premium).toHaveAttribute("aria-pressed", "false");
    for (const option of [basic, premium]) {
      const optionBox = await option.boundingBox();
      expect(optionBox.height).toBeGreaterThanOrEqual(43.5);
    }

    // Focus is trapped inside the sheet and cycles between its controls.
    await expect(closeButton).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(premium).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(closeButton).toBeFocused();

    await premium.click();
    await expect(dialog).toHaveCount(0);
    await expect(bar).toContainText(/Premium/i);
    await expect(bar).toContainText(/129,00\s*€/);
    expect(new URL(page.url()).searchParams.get("option")).toBe("var_2");
    await expect(changeButton).toBeFocused();

    await changeButton.click();
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /^Premium/i }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      dialog.getByRole("button", { name: /^Basic/i }),
    ).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(changeButton).toBeFocused();
    await expectNoHorizontalScroll(page);
  }
});

test("guest option selection survives the sign-in round trip via ?option=", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "guest" });

  const continuityFixture = {
    ...serviceDetail,
    variants: [
      { id: "var_basic", label: "Basic", price: 899, deliveryTime: 14 },
      { id: "var_standard", label: "Standard", price: 1348.5, deliveryTime: 10 },
      { id: "var_premium", label: "Premium", price: 1798, deliveryTime: 7 },
    ],
  };
  await page.route("**/api/service/srv_1", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, continuityFixture);
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/service/srv_1");
  await waitForSettled(page);
  await waitForProfileHeading(page);

  // No automatic ?option= write on initial mount.
  expect(new URL(page.url()).searchParams.get("option")).toBeNull();

  const bar = getStickyBar(page);
  await bar.getByRole("button", { name: /^Change$/i }).click();
  const dialog = page.getByRole("dialog", { name: /choose an option/i });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^Standard/i }).click();
  await expect(dialog).toHaveCount(0);
  expect(new URL(page.url()).searchParams.get("option")).toBe("var_standard");
  await expect(bar).toContainText(/Standard/i);
  await expect(bar).toContainText(/1\.348,50\s*€/);

  await bar.getByRole("button", { name: /^Book now$/i }).click();
  await expect(page).toHaveURL(/\/signin\?next=/);
  const signInUrl = page.url();
  expect(signInUrl).toContain("option%3Dvar_standard");
  const next = new URL(signInUrl).searchParams.get("next");
  expect(next).toContain("/service/srv_1");
  expect(next).toContain("option=var_standard");

  await page.goto("/service/srv_1?option=var_standard");
  await waitForSettled(page);
  await waitForProfileHeading(page);

  const returnedBar = getStickyBar(page);
  const aside = getBookingAside(page);
  await expect(returnedBar).toContainText(/Standard/i);
  await expect(returnedBar).toContainText(/1\.348,50\s*€/);
  await expect(aside).toContainText(/1\.348,50\s*€/);
  await expect(
    aside.getByRole("button", { name: /^Standard/i }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(aside).toContainText(/Standard/i);
});

test("payment protection block copy is complete and truthful in EN, DE and AR", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/service/srv_1");
  await waitForSettled(page);
  await waitForProfileHeading(page);

  const expectations = {
    en: {
      title: "How booking works",
      protect: "14-day review window",
      accept: "3 days",
      confirm: "Confirm delivery",
      terms: "Read the terms",
      category: "Relocation",
    },
    de: {
      title: "So läuft die Buchung",
      protect: "14-tägigen Prüfungsfrist",
      accept: "3 Tage",
      confirm: "Bestätige die Lieferung",
      terms: "AGB lesen",
      category: "Umzug",
    },
    ar: {
      title: "كيف يتم الحجز",
      protect: "14 يومًا",
      accept: "3 أيام",
      confirm: "أكّد التسليم",
      terms: "اقرأ الشروط",
      category: "الانتقال",
    },
  };
  const bannedCopy =
    /escrow|treuhand|الضمان|day\(s\)|tag\(en\)|\(s\)/i;

  let currentLanguage = "en";
  for (const language of ["en", "de", "ar"]) {
    if (currentLanguage !== language) {
      await switchLanguage(page, language);
      currentLanguage = language;
    }
    const expected = expectations[language];
    const asideText = await getBookingCard(page).evaluate(
      (element) => element.textContent || "",
    );
    const bodyText = await page.locator("body").innerText();

    expect(bodyText, `${language} banned copy`).not.toMatch(bannedCopy);
    for (const value of [
      expected.title,
      expected.protect,
      expected.accept,
      expected.confirm,
      expected.terms,
      expected.category,
    ]) {
      expect(asideText, `${language} sidebar copy: ${value}`).toContain(value);
    }

    const termsLink = page
      .getByRole("link", {
        name: new RegExp(escapeRegExp(expected.terms), "i"),
      })
      .filter({ visible: true })
      .first();
    await expect(termsLink).toBeVisible();
    await expect(termsLink).toHaveAttribute("href", "/legal/terms");
  }
});

test("purchase-state loading hides Book now until the access check resolves", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 390, height: 844 });

  const gate = createDeferred();
  await page.route("**/api/order/client/owned-service/srv_1", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    await gate.promise;
    return json(route, { data: [] });
  });

  try {
    await page.goto("/service/srv_1", { waitUntil: "domcontentloaded" });
    await waitForProfileHeading(page);

    const bar = getStickyBar(page);
    await expect(bar).toBeVisible();
    const checkingInBar = bar.getByRole("button", {
      name: /checking your access/i,
    });
    await expect(checkingInBar).toBeVisible();
    await expect(checkingInBar).toHaveAttribute("aria-busy", "true");
    await expect(checkingInBar).toBeDisabled();

    const checkingInCard = getBookingCard(page).getByRole("button", {
      name: /checking your access/i,
    });
    await expect(checkingInCard).toBeVisible();
    await expect(checkingInCard).toHaveAttribute("aria-busy", "true");

    await expect(page.getByRole("button", { name: /^Book now$/i })).toHaveCount(
      0,
    );
    await expect(bar).not.toContainText(/book now/i);

    gate.resolve();
    await expect(
      bar.getByRole("button", { name: /^Book now$/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^Book now$/i }).filter({ visible: true }),
    ).toHaveCount(1);
  } finally {
    gate.resolve();
  }
});

test("purchase-state error shows a retryable access error with an orders fallback and recovers", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 390, height: 844 });

  let failOwned = true;
  await page.route("**/api/order/client/owned-service/srv_1", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    if (failOwned) {
      return json(route, { message: "Internal server error" }, 500);
    }
    return json(route, { data: [] });
  });

  await page.goto("/service/srv_1");
  await waitForSettled(page);
  await waitForProfileHeading(page);

  const bar = getStickyBar(page);
  const alert = page
    .getByRole("alert")
    .filter({ hasText: /couldn't check your existing orders/i })
    .first();
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(/already own this option/i);
  await expect(page.locator("body")).not.toContainText(
    "Internal server error",
  );

  const ordersLink = page
    .getByRole("link", { name: /view my orders/i })
    .filter({ visible: true })
    .first();
  await expect(ordersLink).toBeVisible();
  await expect(ordersLink).toHaveAttribute("href", "/dashboard/orders");

  const retry = alert.getByRole("button", { name: /^Try again$/i }).first();
  await expect(retry).toBeVisible();
  const retryBox = await retry.boundingBox();
  expect(retryBox.height).toBeGreaterThanOrEqual(43.5);

  const stickyRetry = bar
    .getByRole("button", { name: /^Try again$/i })
    .filter({ visible: true })
    .first();
  await expect(stickyRetry).toBeVisible();
  await expect(stickyRetry).toHaveAttribute("type", "button");

  await expect(page.getByRole("button", { name: /^Book now$/i })).toHaveCount(
    0,
  );

  failOwned = false;
  await retry.click();
  await expect(bar.getByRole("button", { name: /^Book now$/i })).toBeVisible();
});

test("owned option panel shows order status, next step and order link, and lets unowned options be booked", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "client" });
  await page.route("**/api/order/client/checkIfBought/srv_1", (route) =>
    json(route, ["var_1"]),
  );
  await page.route("**/api/order/client/owned-service/srv_1", (route) =>
    json(route, {
      data: [
        {
          id: "ord_9",
          serviceId: "srv_1",
          serviceType: "oneTime",
          optionId: "var_1",
          optionLabel: "Basic",
          status: "pending_acceptance",
          dueAt: null,
          timelineId: null,
          dispute: null,
        },
      ],
    }),
  );

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/service/srv_1");
  await waitForSettled(page);
  await waitForProfileHeading(page);

  const aside = getBookingAside(page);
  await expect(aside).toContainText("You own this option");
  await expect(aside).toContainText("Awaiting provider acceptance");
  await expect(aside).toContainText(
    "The provider has 3 days to accept or decline.",
  );

  const orderLink = page
    .locator('a[href="/dashboard/orders/ord_9"]')
    .filter({ visible: true })
    .first();
  await expect(orderLink).toBeVisible();
  await expect(orderLink).toContainText(/view order/i);
  await expect(orderLink).toHaveAttribute("href", "/dashboard/orders/ord_9");
  await expect(getStickyBar(page)).toBeHidden();
  await expect(page.getByRole("button", { name: /^Book now$/i })).toHaveCount(
    0,
  );

  const messageButton = page
    .getByRole("button", { name: /message about your order/i })
    .filter({ visible: true })
    .first();
  await expect(messageButton).toBeVisible();

  // Selecting another option keeps the owned note and allows booking it.
  await aside.getByRole("button", { name: /^Premium/i }).click();
  expect(new URL(page.url()).searchParams.get("option")).toBe("var_2");
  await expect(aside).toContainText(
    "You own another option of this service",
  );
  await expect(aside.getByText("You own this option")).toHaveCount(0);
  const bookNow = page
    .getByRole("button", { name: /^Book now$/i })
    .filter({ visible: true })
    .first();
  await expect(bookNow).toBeVisible();

  // On mobile the single visible primary is the sticky bar's View order.
  await page.setViewportSize({ width: 390, height: 844 });
  await aside.getByRole("button", { name: /^Basic/i }).click();
  expect(new URL(page.url()).searchParams.get("option")).toBe("var_1");
  const bar = getStickyBar(page);
  await expect(bar).toBeVisible();
  const barOrderLink = bar
    .getByRole("link", { name: /view order/i })
    .filter({ visible: true })
    .first();
  await expect(barOrderLink).toBeVisible();
  await expect(barOrderLink).toHaveAttribute(
    "href",
    "/dashboard/orders/ord_9",
  );
  const visibleOrderLinks = await page
    .locator('a[href="/dashboard/orders/ord_9"]')
    .filter({ visible: true })
    .count();
  expect(visibleOrderLinks).toBe(1);
  await expect(bar.getByRole("button", { name: /^Book now$/i })).toHaveCount(0);
  await expect(aside).toContainText("Awaiting provider acceptance");
  await expectNoHorizontalScroll(page);
});

test("changing the selected option clears a booking error without exposing raw backend text", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/order/client/checkIfBought/srv_1", (route) =>
    json(route, []),
  );
  await page.route("**/api/order/client/owned-service/srv_1", (route) =>
    json(route, { data: [] }),
  );
  await page.route(/\/api\/order\/pay\?/, (route) =>
    json(route, { message: "Internal server error" }, 500),
  );

  await page.goto("/service/srv_1");
  await waitForSettled(page);
  await waitForProfileHeading(page);

  const aside = getBookingCard(page);
  const bookNow = page
    .getByRole("button", { name: /^Book now$/i })
    .filter({ visible: true })
    .first();
  await expect(bookNow).toBeVisible();
  await bookNow.click();

  const alert = page
    .getByRole("alert")
    .filter({ hasText: /could not start checkout/i })
    .first();
  await expect(alert).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    "Internal server error",
  );
  await expect(
    alert.getByRole("button", { name: /^Try again$/i }),
  ).toBeVisible();

  await aside.getByRole("button", { name: /^Premium/i }).click();
  expect(new URL(page.url()).searchParams.get("option")).toBe("var_2");
  await expect(
    page.getByRole("alert").filter({ hasText: /checkout/i }),
  ).toHaveCount(0);
  await expect(aside).not.toContainText(/could not start checkout/i);
});

test("RTL flips the owned Open timeline arrow and uses the app language for dates", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 1280, height: 900 });

  const timelineFixture = {
    ...serviceDetail,
    type: "timeline",
    variants: [],
    timelines: [
      {
        id: "tl_1",
        label: "April",
        price: 149,
        startDate: "2027-01-04T10:00:00.000Z",
        endDate: "2027-01-31T10:00:00.000Z",
        sessions: [{ date: "2027-01-12", start: "09:00", end: "10:30" }],
      },
    ],
  };
  await page.route("**/api/service/srv_1", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, timelineFixture);
  });
  await page.route("**/api/order/client/checkIfBought/srv_1", (route) =>
    json(route, []),
  );
  await page.route("**/api/order/client/owned-service/srv_1", (route) =>
    json(route, {
      data: [
        {
          id: "ord_tl_1",
          serviceId: "srv_1",
          serviceType: "timeline",
          optionId: "tl_1",
          optionLabel: "April",
          status: "active",
          dueAt: null,
          timelineId: "tl_1",
          dispute: null,
        },
      ],
    }),
  );

  await page.goto("/service/srv_1");
  await waitForSettled(page);
  await waitForProfileHeading(page);
  await switchLanguage(page, "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const openTimeline = page
    .locator('a[href="/timeline/tl_1"]')
    .filter({ visible: true })
    .first();
  await expect(openTimeline).toBeVisible();
  const arrowTransform = await openTimeline.locator("svg").first().evaluate(
    (element) => window.getComputedStyle(element).transform,
  );
  expect(arrowTransform).not.toBe("none");
  const matrixMatch = arrowTransform.match(/matrix\(([^)]+)\)/);
  expect(matrixMatch, `arrow transform: ${arrowTransform}`).not.toBeNull();
  const [a, , , d] = matrixMatch[1].split(",").map(Number);
  expect(a).toBeLessThan(-0.99);
  expect(d).toBeLessThan(-0.99);

  const expectedStart = new Intl.DateTimeFormat("ar-DE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date("2027-01-04T10:00:00.000Z"));
  const asideText = await getBookingAside(page).innerText();
  expect(asideText).toContain(expectedStart);
  expect(asideText).not.toContain("Jan");
});

test("delivery day copy uses grammatical Intl units in EN, DE and AR", async ({
  page,
}) => {
  await dismissConsent(page);
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 1280, height: 900 });

  const dayFixture = {
    ...serviceDetail,
    variants: [
      { id: "var_a", label: "One", price: 10, deliveryTime: 1 },
      { id: "var_b", label: "Two", price: 20, deliveryTime: 2 },
      { id: "var_c", label: "Three", price: 30, deliveryTime: 3 },
    ],
  };
  await page.route("**/api/service/srv_1", (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    return json(route, dayFixture);
  });

  await page.goto("/service/srv_1");
  await waitForSettled(page);
  await waitForProfileHeading(page);

  const expectations = {
    en: {
      prefix: "Delivery time",
      days: ["1 day", "2 days", "3 days"],
    },
    de: {
      prefix: "Lieferzeit",
      days: ["1 Tag", "2 Tage", "3 Tage"],
    },
    ar: {
      prefix: "مدة التسليم",
      days: ["يوم", "يومان", "3 أيام"],
    },
  };

  let currentLanguage = "en";
  for (const language of ["en", "de", "ar"]) {
    if (currentLanguage !== language) {
      await switchLanguage(page, language);
      currentLanguage = language;
    }
    const expected = expectations[language];
    const optionButtons = getBookingAside(page).locator(
      "button[aria-pressed]",
    );
    await expect(optionButtons).toHaveCount(3);
    const optionTexts = await optionButtons.allInnerTexts();
    expected.days.forEach((dayText, index) => {
      const pattern = new RegExp(
        `${escapeRegExp(expected.prefix)}\\s*:\\s*${escapeRegExp(
          dayText,
        )}(?=\\s|$)`,
      );
      expect(
        optionTexts[index],
        `${language} option ${index + 1}`,
      ).toMatch(pattern);
    });

    const bodyText = await page.locator("body").innerText();
    expect(bodyText, `${language} pseudo plural`).not.toMatch(
      /day\(s\)|tag\(en\)|\(s\)/i,
    );
    expect(bodyText, `${language} raw Arabic day plural`).not.toMatch(
      /3\s*يوم(?:\s|$)/,
    );
  }
});
