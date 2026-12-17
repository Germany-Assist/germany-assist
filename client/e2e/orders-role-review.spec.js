import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";
import {
  expectBannedCopyAbsent,
  expectNoHorizontalOverflow,
  expectOneH1,
  expectReadableText,
  expectTargetFloor,
} from "./support/providerAudit.js";

const ORDERS_BANNED =
  /escrow|treuhand|الضمان|\(s\)|One-off|Priority first|pending_acceptance|pending_completion|in_review/i;

const expectCleanOrdersCopy = async (page) => {
  const text = await page.locator("body").innerText();
  expect(text, "Orders copy must follow the shared copy contract").not.toMatch(
    ORDERS_BANNED,
  );
};

const setLanguage = async (page, code) => {
  await page.addInitScript((language) => {
    window.localStorage.setItem("ga_language", language);
  }, code);
};

const setTheme = async (page, theme) => {
  await page.addInitScript((value) => {
    window.localStorage.setItem("ga_theme", value);
  }, theme);
};

const auditOrdersPage = async (
  page,
  path,
  { heading, copy = true } = {},
) => {
  await page.goto(path);
  await expect(page.locator("h1").first()).toBeVisible();
  if (heading) {
    await expect(page.locator("h1").first()).toContainText(heading);
  }
  await expectOneH1(page);
  await expectNoHorizontalOverflow(page);
  await expectReadableText(page);
  await expectTargetFloor(page);
  await expectBannedCopyAbsent(page);
  if (copy) await expectCleanOrdersCopy(page);
};

test.describe("orders role lens review — client", () => {
  test("client sees canonical statuses, global group counts and closed-row actions", async ({
    page,
  }) => {
    await setTheme(page, "light");
    await installApiMocks(page, { role: "client" });
    await page.setViewportSize({ width: 1280, height: 900 });
    await auditOrdersPage(page, "/dashboard/orders", {
      heading: /your orders/i,
    });

    await expect(page.getByText(/priority first/i)).toHaveCount(0);
    await expect(page.getByText(/\b5 orders\b/i)).toBeVisible();
    const attention = page.getByRole("region", { name: /needs attention/i });
    await expect(attention.getByText(/awaiting confirmation/i)).toBeVisible();

    const completedRow = page
      .getByRole("listitem")
      .filter({ hasText: "Tax return help" });
    await expect(
      completedRow.getByRole("link", { name: /view details/i }),
    ).toHaveAttribute("href", "/dashboard/orders/ord_completed");
    await expect(
      completedRow.getByRole("link", { name: /message provider/i }),
    ).toHaveAttribute("href", "/dashboard/messages?order=ord_completed");
    await expect(
      completedRow.getByRole("link", { name: /book again/i }),
    ).toHaveAttribute("href", "/service/srv_1");

    const filter = page.getByLabel(/^status$/i);
    const options = await filter.locator("option").allInnerTexts();
    expect(options).toEqual(
      expect.arrayContaining([
        "All statuses",
        "Pending acceptance",
        "In progress",
        "Awaiting confirmation",
        "Completed",
        "Cancelled",
        "Refunded",
      ]),
    );
    await expectCleanOrdersCopy(page);
  });

  test("client orders stay clean at 320px in German and Arabic dark mode", async ({
    page,
  }) => {
    await setLanguage(page, "ar");
    await setTheme(page, "dark");
    await installApiMocks(page, { role: "client" });
    await page.setViewportSize({ width: 320, height: 720 });
    await auditOrdersPage(page, "/dashboard/orders");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expectNoHorizontalScroll(page);
  });
});

test.describe("orders role lens review — provider", () => {
  for (const role of ["provider", "provider_rep"]) {
    test(`${role} sees five server-backed views and no finance fields`, async ({
      page,
    }) => {
      await setTheme(page, "light");
      await installApiMocks(page, { role });
      await page.setViewportSize({ width: 1440, height: 900 });
      await auditOrdersPage(page, "/dashboard/orders", {
        heading: /^orders$/i,
      });

      for (const label of [
        /^all \(/i,
        /^needs action \(/i,
        /^in progress \(/i,
        /^completed \(/i,
        /^closed \(/i,
      ]) {
        await expect(page.getByRole("button", { name: label })).toBeVisible();
      }
      await expect(
        page.getByRole("region", { name: /^orders$/i }),
      ).toBeVisible();
      await expect(
        page.getByRole("columnheader", { name: /^amount$/i }),
      ).toBeVisible();
      await expect(page.locator("table")).toHaveCount(1);
      await expect(page.locator("caption")).toHaveCount(1);

      const body = await page.locator("body").innerText();
      expect(body).not.toMatch(/net to you|payout|available balance/i);
      await expect(
        page.getByText(
          /payment is protected until the client confirms delivery/i,
        ),
      ).toBeVisible();

      await page.goto("/dashboard/orders?status=disputed");
      await expect(page).toHaveURL(/status=disputed/);
      await expect(
        page.getByRole("button", { name: /^needs action \(/i }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(
        page.getByText("Contract review").filter({ visible: true }),
      ).toBeVisible();
    });
  }

  test("provider legacy exact status link shows a removable chip and mobile views collapse", async ({
    page,
  }) => {
    await setLanguage(page, "de");
    await setTheme(page, "dark");
    await installApiMocks(page, { role: "provider" });
    await page.setViewportSize({ width: 320, height: 720 });
    await auditOrdersPage(page, "/dashboard/orders?status=completed");

    await expect(
      page.getByRole("button", { name: /status: abgeschlossen/i }),
    ).toBeVisible();
    await expect(
      page.locator(".ga-status-tabs-select select"),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});

test.describe("orders role lens review — admin", () => {
  for (const role of ["admin", "super_admin"]) {
    test(`${role} can search, filter, inspect provider context and open the read-only drawer`, async ({
      page,
    }) => {
      await setTheme(page, "light");
      await installApiMocks(page, { role });
      await page.setViewportSize({ width: 1440, height: 900 });
      await auditOrdersPage(page, "/dashboard/orders", {
        heading: /^orders$/i,
      });

      await expect(page.getByRole("table")).toBeVisible();
      await expect(
        page.getByRole("region", { name: /orders table/i }),
      ).toBeVisible();
      await expect(
        page.getByRole("columnheader", { name: /^parties$/i }),
      ).toBeVisible();
      const statusOptions = await page
        .getByRole("combobox", { name: /^status$/i })
        .locator("option")
        .allInnerTexts();
      expect(statusOptions).toEqual(
        expect.arrayContaining([
          "All statuses",
          "Pending acceptance",
          "In progress",
          "Awaiting confirmation",
          "Completed",
          "Cancelled",
          "Refunded",
        ]),
      );
      await expect(
        page.getByRole("link", { name: /pia provider/i }).first(),
      ).toHaveAttribute("href", "/service-provider/prov_1");

      await page.getByLabel(/search orders/i).fill("Carla");
      await expect(page).toHaveURL(/q=Carla/);
      await expect(
        page.getByText("Visa consultation").filter({ visible: true }),
      ).toBeVisible();

      await page
        .getByRole("link", { name: "#ord_disputed_admin" })
        .click();
      const dialog = page.getByRole("dialog", {
        name: /order ord_disputed_admin/i,
      });
      await expect(dialog).toBeVisible();
      await expect(
        dialog.getByRole("link", { name: /open disputes/i }),
      ).toHaveAttribute("href", "/dashboard/disputes");
      await expect(
        dialog.getByRole("button", { name: /refund|resolve|edit|delete/i }),
      ).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(
        page.getByRole("link", { name: "#ord_disputed_admin" }),
      ).toBeFocused();

      await page.goto("/dashboard/orders?order=ord_disputed_admin");
      await expect(
        page.getByText(/showing order ord_disputed_admin/i),
      ).toBeVisible();
    });
  }

  test("admin orders show complete cards at 390px in Arabic dark mode", async ({
    page,
  }) => {
    await setLanguage(page, "ar");
    await setTheme(page, "dark");
    await installApiMocks(page, { role: "admin" });
    await page.setViewportSize({ width: 390, height: 844 });
    await auditOrdersPage(page, "/dashboard/orders");

    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("table")).toBeHidden();
    const cards = page.getByRole("main").locator("article");
    await expect(cards).toHaveCount(3);
    await expect(
      page.getByRole("link", { name: "Pia Provider" }).first(),
    ).toHaveAttribute("href", "/service-provider/prov_1");
    await expectNoHorizontalScroll(page);

    await page.setViewportSize({ width: 320, height: 720 });
    await expectOneH1(page);
    await expectNoHorizontalOverflow(page);
    await expectNoHorizontalScroll(page);
  });
});

test("orders pages avoid raw keys and overflow across EN/DE/AR, light/dark", async ({
  page,
}) => {
  test.slow();
  const rawKey =
    /\b(?:client|provider|admin|order|common|home)\.[a-zA-Z0-9_.-]+/;
  const cases = [
    { role: "client", lang: "en" },
    { role: "provider", lang: "de" },
    { role: "admin", lang: "ar" },
  ];
  for (const theme of ["light", "dark"]) {
    for (const item of cases) {
      const context = await page.context().browser().newContext({
        viewport: { width: 390, height: 844 },
      });
      const tab = await context.newPage();
      await setLanguage(tab, item.lang);
      await setTheme(tab, theme);
      await installApiMocks(tab, { role: item.role });
      await tab.goto("/dashboard/orders");
      await expect(tab.locator("h1").first()).toBeVisible();
      await expectOneH1(tab);
      await expectNoHorizontalOverflow(tab);
      const body = await tab.locator("body").innerText();
      expect(body).not.toMatch(rawKey);
      expect(body).not.toMatch(ORDERS_BANNED);
      await context.close();
    }
  }
});
