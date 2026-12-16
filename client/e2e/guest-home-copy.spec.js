import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import enPublic from "../src/i18n/locales/en/public.js";
import dePublic from "../src/i18n/locales/de/public.js";
import arPublic from "../src/i18n/locales/ar/public.js";
import enAnalytics from "../src/i18n/locales/en/analytics.js";
import deAnalytics from "../src/i18n/locales/de/analytics.js";
import arAnalytics from "../src/i18n/locales/ar/analytics.js";

const LOCALES = {
  en: { public: enPublic, analytics: enAnalytics },
  de: { public: dePublic, analytics: deAnalytics },
  ar: { public: arPublic, analytics: arAnalytics },
};

const HOME_KEY_PREFIXES = [
  "public.hero.",
  "public.trust.",
  "public.discover.",
  "public.serviceGrid.",
  "public.services.resultMatch",
  "analytics.consent.",
];

const BANNED_COPY =
  /escrow|treuhand|الضمان|\blibrary\b|bibliothek|مكتبتك|service offer|leistungsangebot|عرض خدمة|\(s\)/i;

test("homepage locale keys are renamed, present in EN/DE/AR and free of banned claims", () => {
  const requiredKeys = [
    "public.hero.paymentProtectedShort",
    "public.hero.paymentProtected",
    "public.trust.protectedTitle",
    "public.trust.protectedBody",
    "public.discover.spotlightLabel",
    "public.discover.viewAllCategory",
    "public.discover.viewAllEvents",
    "public.discover.viewAllTotal",
    "public.discover.eventsUnavailable",
    "public.discover.servicesUnavailable",
    "public.services.resultMatchOne",
    "public.services.resultMatchMany",
    "analytics.consent.bodyShort",
  ];
  const removedKeys = [
    "public.hero.escrowShort",
    "public.hero.escrow",
    "public.trust.escrowTitle",
    "public.trust.escrowBody",
    "public.discover.offerLabel",
    "public.discover.openEventAria",
  ];

  for (const [code, locale] of Object.entries(LOCALES)) {
    const messages = { ...locale.public, ...locale.analytics };

    for (const key of requiredKeys) {
      expect(typeof messages[key], `${code} ${key}`).toBe("string");
      expect(messages[key].trim(), `${code} ${key}`).not.toBe("");
    }
    for (const key of removedKeys) {
      expect(messages[key], `${code} should not contain ${key}`).toBeUndefined();
    }

    const homeEntries = Object.entries(messages).filter(([key]) =>
      HOME_KEY_PREFIXES.some((prefix) => key.startsWith(prefix)),
    );
    expect(homeEntries.length).toBeGreaterThan(10);
    for (const [key, value] of homeEntries) {
      expect(value, `${code} ${key}`).not.toMatch(BANNED_COPY);
    }
    expect(
      Object.keys(locale.public).filter(
        (key) =>
          ["public.hero.", "public.trust.", "public.discover."].some((prefix) =>
            key.startsWith(prefix),
          ) && /escrow|offerLabel|openEventAria/i.test(key),
      ),
      `${code} homepage keys should not keep escrow/offer names`,
    ).toEqual([]);
  }
});

test("rendered guest home uses approved payment wording and no banned phrases in EN/DE/AR", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ga:analytics:consent:v1",
      JSON.stringify({ analytics: false, marketing: false, version: "1" }),
    );
  });
  await installApiMocks(page, { role: "guest" });

  const expectations = {
    en: {
      trustTitle: "Protected payments",
      trustReview: "14-day review window",
      planFooter: "Payment protected",
      spotlights: "Service spotlight",
      eventsBody: "browse upcoming and past sessions",
    },
    de: {
      trustTitle: "Geschützte Zahlungen",
      trustReview: "14-tägigen Prüfungsfrist",
      planFooter: "Zahlung geschützt",
      spotlights: "Weitere Leistung",
      eventsBody: "kommenden und vergangenen Sitzungen",
    },
    ar: {
      trustTitle: "مدفوعات محمية",
      trustReview: "14 يومًا",
      planFooter: "الدفع محمي",
      spotlights: "خدمة إضافية",
      eventsBody: "القادمة والسابقة",
    },
  };

  await page.setViewportSize({ width: 1440, height: 900 });

  for (const lang of ["en", "de", "ar"]) {
    await page.goto("/");
    await page.evaluate((code) => {
      localStorage.setItem("ga_language", code);
    }, lang);
    await page.reload();
    await page.waitForLoadState("networkidle");

    const bodyText = (await page.locator("body").innerText()).replace(
      /\s+/g,
      " ",
    );
    const lowerBody = bodyText.toLowerCase();
    expect(bodyText).not.toMatch(BANNED_COPY);
    expect(bodyText).not.toMatch(
      /no sessions scheduled|keine sitzungen geplant|لا توجد جلسات مجدولة/i,
    );
    const expected = expectations[lang];
    expect(lowerBody).toContain(expected.trustTitle.toLowerCase());
    expect(lowerBody).toContain(expected.trustReview.toLowerCase());
    expect(lowerBody).toContain(expected.planFooter.toLowerCase());
    expect(lowerBody).toContain(expected.spotlights.toLowerCase());
    expect(lowerBody).toContain(expected.eventsBody.toLowerCase());
  }
});

test("analytics consent stays concise and honest in EN/DE/AR", () => {
  const expectations = {
    en: /nothing is tracked until you accept/i,
    de: /nichts wird erfasst, bevor du zustimmst/i,
    ar: /لا يتم تتبّع أي شيء قبل موافقتك/i,
  };
  for (const [code, locale] of Object.entries(LOCALES)) {
    expect(locale.analytics["analytics.consent.bodyShort"]).toMatch(
      expectations[code],
    );
    expect(locale.analytics["analytics.consent.accept"]).toBeTruthy();
    expect(locale.analytics["analytics.consent.decline"]).toBeTruthy();
  }
});
