import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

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

test("path spotlight select values are concise and the goal description is linked", async ({
  page,
}) => {
  const expected = {
    en: { profession: "IT specialist", goal: "Work" },
    de: { profession: "IT-Spezialist", goal: "Arbeit" },
    ar: { profession: "أخصائي تقنية معلومات", goal: "عمل" },
  };

  for (const lang of ["en", "de", "ar"]) {
    for (const { width, height } of [
      { width: 320, height: 780 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize({ width, height });
      await setLanguage(page, lang);

      const info = await page.evaluate(() => {
        const profession = document.querySelector("#spotlight-profession");
        const goal = document.querySelector("#spotlight-goal");
        const helper = document.querySelector("#spotlight-goal-description");
        const card = goal.closest("div.rounded-2xl");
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
        const small = [...card.querySelectorAll("*")]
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
          .map((el) => `${el.textContent.trim().slice(0, 24)}`);
        const meta = [...card.querySelectorAll("p.font-mono")].find((p) =>
          p.textContent.includes("XP"),
        );
        return {
          profession: profession.options[profession.selectedIndex].text,
          goal: goal.options[goal.selectedIndex].text,
          professionHeight: profession.getBoundingClientRect().height,
          goalHeight: goal.getBoundingClientRect().height,
          describedBy: goal.getAttribute("aria-describedby"),
          helperText: helper?.textContent.trim() || "",
          small,
          metaHeight: meta?.getBoundingClientRect().height || 0,
          metaLineHeight: meta ? parseFloat(getComputedStyle(meta).lineHeight) : 0,
          overflow:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        };
      });

      expect(info.profession).toBe(expected[lang].profession);
      expect(info.goal).toBe(expected[lang].goal);
      expect(info.professionHeight).toBeGreaterThanOrEqual(44);
      expect(info.goalHeight).toBeGreaterThanOrEqual(44);
      expect(info.describedBy).toBe("spotlight-goal-description");
      expect(info.helperText.length).toBeGreaterThan(30);
      expect(info.small).toEqual([]);
      expect(info.metaHeight).toBeLessThanOrEqual(info.metaLineHeight * 2.2);
      expect(info.overflow).toBeLessThanOrEqual(1);
    }
  }
});

test("changing the goal updates the linked helper description", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const helper = page.locator("#spotlight-goal-description");
  const before = (await helper.textContent()).trim();
  await page.locator("#spotlight-goal").selectOption("study");
  await expect(helper).not.toHaveText(before);
  await expect(
    page.locator("#spotlight-goal"),
  ).toHaveAttribute("aria-describedby", "spotlight-goal-description");
  await expect(helper).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("path spotlight arrow flips in RTL", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setLanguage(page, "ar");

  const transform = await page.evaluate(() => {
    const goal = document.querySelector("#spotlight-goal");
    const card = goal.closest("div.rounded-2xl");
    const cta = [...card.querySelectorAll("a")].find((link) =>
      link.classList.contains("btn-secondary"),
    );
    return getComputedStyle(cta.querySelector("svg")).transform;
  });
  expect(transform).toBe("matrix(-1, 0, 0, -1, 0, 0)");
});

test("shared path page still works with condensed picker labels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/paths/software-engineer/EG?goal=work");
  await page.waitForLoadState("networkidle");

  await expect(
    page.getByRole("heading", { level: 1, name: /software engineer.*egypt/i }),
  ).toBeVisible();
  await expect(
    page.locator("#path-detail-goal"),
  ).toHaveAttribute("aria-describedby", "path-detail-goal-description");
  await expect(page.locator("#path-detail-goal-description")).toBeVisible();
  await expect(page.locator("#path-detail-profession")).toHaveValue(
    "software-engineer",
  );
  await expectNoHorizontalScroll(page);
});
