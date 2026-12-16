import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ga:analytics:consent:v1",
      JSON.stringify({ analytics: false, marketing: false, version: "1" }),
    );
  });
  await installApiMocks(page, { role: "guest" });
});

async function setLanguage(page, lang) {
  await page.goto("/");
  await page.evaluate((code) => {
    localStorage.setItem("ga_language", code);
  }, lang);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((resolve) => setTimeout(resolve, 1500))])).catch(() => {});
}

test("hero and trust strip use truthful payment wording in EN, DE and AR", async ({
  page,
}) => {
  const expectations = {
    en: {
      trustTitle: "Protected payments",
      trustReview: "14-day review window",
      planFooter: "Payment protected",
      eventsFragment: "upcoming and past sessions",
    },
    de: {
      trustTitle: "Geschützte Zahlungen",
      trustReview: "14-tägigen Prüfungsfrist",
      planFooter: "Zahlung geschützt",
      eventsFragment: "kommenden und vergangenen Sitzungen",
    },
    ar: {
      trustTitle: "مدفوعات محمية",
      trustReview: "14 يومًا",
      planFooter: "الدفع محمي",
      eventsFragment: "القادمة والسابقة",
    },
  };

  for (const lang of ["en", "de", "ar"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setLanguage(page, lang);
    const bodyText = (await page.locator("body").innerText()).replace(
      /\s+/g,
      " ",
    );
    const lowerBody = bodyText.toLowerCase();

    expect(bodyText).not.toMatch(
      /escrow|treuhand|الضمان|\blibrary\b|bibliothek|مكتبتك/i,
    );
    const expected = expectations[lang];
    expect(lowerBody).toContain(expected.trustTitle.toLowerCase());
    expect(lowerBody).toContain(expected.trustReview.toLowerCase());
    expect(lowerBody).toContain(expected.planFooter.toLowerCase());
    expect(lowerBody).toContain(expected.eventsFragment.toLowerCase());
  }
});

test("primary CTA stays within the 1440x900 viewport in EN, DE and AR", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  for (const lang of ["en", "de", "ar"]) {
    await setLanguage(page, lang);
    const cta = page.locator("main a.btn-primary").first();
    await expect(cta).toBeVisible();
    const box = await cta.boundingBox();
    expect(box.y, `${lang} CTA top`).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, `${lang} CTA bottom`).toBeLessThanOrEqual(900);
  }
});

test("hero has no text below 11px, no lone EUR in the plan card and settles without transform", async ({
  page,
}) => {
  for (const { width, height } of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((resolve) => setTimeout(resolve, 1500))])).catch(() => {});
    await page.waitForTimeout(900);

    const info = await page.evaluate(() => {
      const visible = (el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          rect.width > 1 &&
          rect.height > 1
        );
      };
      const small = [...document.querySelectorAll("main *, footer *")]
        .filter((el) => {
          if (!visible(el)) return false;
          if (
            ![...el.childNodes].some(
              (node) => node.nodeType === 3 && node.textContent.trim(),
            )
          ) {
            return false;
          }
          return parseFloat(getComputedStyle(el).fontSize) < 11;
        })
        .map((el) => `${el.textContent.trim().slice(0, 30)}`);
      const plan = document.querySelector("main .shadow-soft");
      const fade = document.querySelector(".animate-fade-up");
      return {
        small,
        planText: plan ? plan.textContent.replace(/\s+/g, " ").trim() : "",
        fadeTransform: fade ? getComputedStyle(fade).transform : null,
      };
    });

    expect(info.small).toEqual([]);
    expect(info.planText).toContain("Payment protected");
    expect(info.planText).not.toMatch(/\bEUR\b/);
    expect(info.fadeTransform).toBe("none");
  }
});

test("reduced motion disables the hero entrance animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const motion = await page.evaluate(() => {
    const fade = document.querySelector(".animate-fade-up");
    const style = getComputedStyle(fade);
    return { animationName: style.animationName, transform: style.transform };
  });
  expect(motion.animationName).toBe("none");
  expect(motion.transform).toBe("none");
});
