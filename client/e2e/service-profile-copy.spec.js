import { test, expect } from "@playwright/test";
import { installApiMocks, serviceDetail } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const copyFixture = {
  ...serviceDetail,
  rating: 0,
  totalReviews: 0,
  reviews: [],
  deliveryMode: "hybrid",
  category: { id: 7, title: "relocation-services", label: "Relocation Services" },
  subCategory: {
    id: 63,
    title: "bureaucracy-support",
    label: "Bureaucracy Support",
  },
  requirements: ["Passport copy", "Anmeldung appointment confirmation"],
  serviceProvider: {
    ...serviceDetail.serviceProvider,
    badges: [],
  },
};

const BANNED_COPY =
  /(?:escrow|Treuhand|الضمان|\(s\)|day\(s\)|Tag\(en\)|Internal server error|Improper Role|Providers cannot start an enquiry)/i;

async function openInLanguage(page, language) {
  if (language === "en") {
    await page.goto("/service/srv_1");
  } else {
    await page.evaluate((code) => localStorage.setItem("ga_language", code), language);
    await page.goto("/service/srv_1");
  }
  await page.waitForLoadState("networkidle");
  await page
    .evaluate(() =>
      Promise.race([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]),
    )
    .catch(() => {});
  await expect(
    page.getByRole("heading", { level: 1, name: /relocation package/i }),
  ).toBeVisible();
}

test("service profile copy stays truthful and localized in EN, DE and AR", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.route("**/api/service/srv_1", (route) => json(route, copyFixture));

  const expectations = {
    en: {
      category: "Relocation Services",
      subcategory: "Bureaucracy Support",
      paymentTitle: "How booking works",
      terms: "Read the terms",
      requirements: "What you need to prepare",
    },
    de: {
      category: "Umzugsservices",
      subcategory: "Behördenunterstützung",
      paymentTitle: "So läuft die Buchung",
      terms: "AGB lesen",
      requirements: "Was du vorbereiten musst",
    },
    ar: {
      category: "خدمات الانتقال",
      subcategory: "دعم الإجراءات الحكومية",
      paymentTitle: "كيف يتم الحجز",
      terms: "اقرأ الشروط",
      requirements: "ما يجب تجهيزه",
    },
  };

  for (const language of ["en", "de", "ar"]) {
    await openInLanguage(page, language);
    const expected = expectations[language];
    const bodyText = await page.locator("body").innerText();

    const lowerBody = bodyText.toLowerCase();
    expect(bodyText, `${language} service copy`).not.toMatch(BANNED_COPY);
    expect(bodyText, `${language} category`).toContain(expected.category);
    expect(bodyText, `${language} subcategory`).toContain(expected.subcategory);
    expect(lowerBody, `${language} payment title`).toContain(
      expected.paymentTitle.toLowerCase(),
    );
    expect(lowerBody, `${language} terms link`).toContain(
      expected.terms.toLowerCase(),
    );
    expect(lowerBody, `${language} requirements`).toContain(
      expected.requirements.toLowerCase(),
    );
    expect(bodyText, `${language} protected payment`).toMatch(/14|١٤/);
    expect(bodyText, `${language} provider link`).toMatch(
      /view provider profile|anbieterprofil ansehen|عرض ملف مقدّم الخدمة/i,
    );

    const title = await page.title();
    expect(title).toContain("Relocation package");
    expect(title).toContain(expected.category);
    expect(title).toMatch(/germany assist/i);

    await expect(
      page.getByRole("link", { name: new RegExp(expected.terms, "i") }),
    ).toHaveAttribute("href", "/legal/terms");
    await expect(
      page.getByRole("link", {
        name: /view provider profile|anbieterprofil ansehen|عرض ملف مقدّم الخدمة/i,
      }),
    ).toHaveAttribute("href", "/service-provider/7");
  }
});
