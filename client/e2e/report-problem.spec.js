import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
  supportReports,
} from "./support/mocks.js";
import enSupport from "../src/i18n/locales/en/support.js";
import deSupport from "../src/i18n/locales/de/support.js";
import arSupport from "../src/i18n/locales/ar/support.js";

const SUPPORT_LOCALES = { en: enSupport, de: deSupport, ar: arSupport };
const RAW_KEY =
  /\b(?:public|auth|client|provider|admin|service|route|home|common|nav|footer|legal|support|docs)\.[a-zA-Z0-9_.-]+/;
const SLA_COPY = /one business day|Werktag|يوم عمل/i;
const INTERNAL_RECIPIENTS = /amer@|amr@|germany-assist\.de/i;

async function setLanguage(page, code) {
  await page.addInitScript((language) => {
    window.localStorage.setItem("ga_language", language);
  }, code);
}

async function setTheme(page, theme) {
  await page.addInitScript((value) => {
    window.localStorage.setItem("ga_theme", value);
  }, theme);
}

async function expectFieldError(page, field, message) {
  await expect(field).toHaveAttribute("aria-invalid", "true");
  const describedText = await field.evaluate((element) => {
    const ids = (element.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter(Boolean);
    return ids
      .map((id) => document.getElementById(id)?.textContent || "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  });
  expect(describedText).toContain(message);
}

async function expectMonospaceText(locator) {
  const fontFamily = await locator.evaluate((element) => {
    let node = element;
    while (node && node !== document.body) {
      const family = getComputedStyle(node).fontFamily || "";
      if (/mono/i.test(family)) return family;
      node = node.parentElement;
    }
    return getComputedStyle(element).fontFamily || "";
  });
  expect(fontFamily).toMatch(/mono/i);
}

async function expectReportContentAccessible(page) {
  const result = await page.evaluate(() => {
    const root = document.querySelector("main") || document.body;
    const targets = [];
    const selector =
      'button, [role="button"], select, textarea, input, summary, a[href]';
    for (const element of root.querySelectorAll(selector)) {
      if (
        element.closest("[aria-hidden='true']") ||
        element.closest("[inert]") ||
        element.hidden
      ) {
        continue;
      }
      const style = getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      ) {
        continue;
      }
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const name = (
        element.getAttribute("aria-label") ||
        element.innerText ||
        element.textContent ||
        ""
      ).trim();
      const text = String(element.innerText || "").trim();
      const tooShort = rect.height < 43.5;
      const tooNarrow = (!name || !text) && rect.width < 43.5;
      if (tooShort || tooNarrow) {
        targets.push({
          tag: element.tagName,
          text: name.slice(0, 40),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    }
    const smallText = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.nodeValue?.trim();
      if (!text) continue;
      const element = node.parentElement;
      if (!element) continue;
      if (["SCRIPT", "STYLE", "NOSCRIPT", "OPTION", "SVG", "TEXT"].includes(element.tagName)) {
        continue;
      }
      if (element.closest("[aria-hidden='true']")) continue;
      const style = getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      ) {
        continue;
      }
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const size = parseFloat(style.fontSize);
      if (Number.isFinite(size) && size < 11) {
        smallText.push({ text: text.slice(0, 50), size, tag: element.tagName });
      }
    }
    return { targets, smallText };
  });
  expect(
    result.targets,
    `interactive targets below 44px: ${JSON.stringify(result.targets.slice(0, 10))}`,
  ).toEqual([]);
  expect(
    result.smallText,
    `text below 11px: ${JSON.stringify(result.smallText.slice(0, 10))}`,
  ).toEqual([]);
}

const ACTORS = [
  { role: "client", shell: "client" },
  { role: "provider", shell: "provider" },
  { role: "provider_rep", shell: "provider" },
  { role: "admin", shell: "client" },
  { role: "super_admin", shell: "client" },
];

for (const actor of ACTORS) {
  test(`${actor.role} opens the report form inside the dashboard shell`, async ({
    page,
  }) => {
    await installApiMocks(page, { role: actor.role });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard/report");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1").first()).toContainText(
      /report a problem/i,
    );
    await expect(page.getByText(/page not found/i)).toHaveCount(0);

    if (actor.shell === "provider") {
      await expect(page.locator("#ga-portal-sidebar")).toBeVisible();
      await expect(page.locator("#dashboard-sidebar")).toHaveCount(0);
      await expect(
        page
          .locator("#ga-portal-sidebar")
          .getByRole("link", { name: /report a problem/i })
          .first(),
      ).toBeVisible();
    } else {
      await expect(page.locator("#dashboard-sidebar")).toBeVisible();
      await expect(page.locator("#ga-portal-sidebar")).toHaveCount(0);
      await expect(
        page
          .locator("#dashboard-sidebar")
          .getByRole("link", { name: /report a problem/i })
          .first(),
      ).toBeVisible();
    }

    const category = page.getByLabel(/what is this about/i).first();
    await expect(category).toBeVisible();
    await expect(category).toHaveValue("");
    await expect(category.locator("option").first()).toHaveText(
      "Choose a topic",
    );

    const emailLink = page.locator(
      'a[href="mailto:support@germany-assist.com"]',
    );
    await expect(emailLink).toBeVisible();
    const emailBox = await emailLink.boundingBox();
    expect(emailBox).not.toBeNull();
    expect(emailBox.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(1);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(INTERNAL_RECIPIENTS);
    expect(bodyText).not.toMatch(/one business day/i);
  });
}

for (const language of ["en", "de", "ar"]) {
  test(`report page is translated and fits 320px in ${language}`, async ({
    page,
  }) => {
    await setLanguage(page, language);
    if (language === "ar") await setTheme(page, "dark");
    const actor = language === "ar" ? "provider_rep" : language === "de" ? "provider" : "client";
    await installApiMocks(page, { role: actor });
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/dashboard/report");

    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      language === "ar" ? "rtl" : "ltr",
    );
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1").first()).toHaveText(
      SUPPORT_LOCALES[language]["support.report.title"],
    );
    await expect(
      page.locator('a[href="mailto:support@germany-assist.com"]'),
    ).toBeVisible();

    const bodyText = (await page.locator("body").innerText()).replace(
      /[\w.+-]+@[\w.-]+/g,
      "",
    );
    expect(bodyText).not.toMatch(RAW_KEY);
    expect(bodyText).not.toMatch(SLA_COPY);
    await expectNoHorizontalScroll(page);
    await expectReportContentAccessible(page);
  });
}

test("client validates fields, sends a report with a reference and sees it in history", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/report");

  const category = page.getByLabel(/what is this about/i);
  const subject = page.getByLabel(/^subject/i);
  const details = page.getByLabel(/^details/i);

  await page.getByRole("button", { name: /send report/i }).click();

  await expectFieldError(page, category, "Choose a topic.");
  await expectFieldError(
    page,
    subject,
    "Enter a subject between 3 and 150 characters.",
  );
  await expectFieldError(page, details, "Add at least 10 characters of detail.");
  await expect(category).toBeFocused();
  await expect(page.getByText("Choose a topic.", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Enter a subject between 3 and 150 characters."),
  ).toBeVisible();
  await expect(page.getByText("Add at least 10 characters of detail.")).toBeVisible();

  await category.selectOption("technical");
  await expect(page.getByText("Choose a topic.", { exact: true })).toHaveCount(0);
  await subject.fill("Upload fails on service editor");
  await details.fill("The document upload fails every time I submit it.");
  await page.getByRole("button", { name: /send report/i }).click();

  const success = page.getByRole("status").filter({ hasText: /report sent/i });
  await expect(success).toBeVisible();
  await expect(success).toContainText("SR-2026-TEST01");
  await expect(success).toContainText("Upload fails on service editor");
  await expect(success).toContainText("Technical problem");
  await expect(success).toContainText("client@example.com");

  const reference = success
    .locator(".font-mono")
    .filter({ hasText: "SR-2026-TEST01" })
    .first();
  await expect(reference).toBeVisible();
  await expectMonospaceText(reference);

  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(document.activeElement?.closest('[role="status"]')),
      ),
    )
    .toBe(true);
  const focusState = await page.evaluate(() => ({
    tag: document.activeElement?.tagName || "",
    inStatus: Boolean(document.activeElement?.closest('[role="status"]')),
  }));
  expect(focusState.tag).not.toBe("BODY");
  expect(focusState.inStatus).toBe(true);

  await page.getByRole("link", { name: /view your reports/i }).click();
  const historyHeading = page.getByRole("heading", {
    name: /your reports/i,
  });
  await expect(historyHeading).toBeVisible();
  await expect(historyHeading).toBeFocused();

  const history = page.locator("#reports");
  await expect(history.getByText("SR-2026-TEST01").first()).toBeVisible();
  const received = history.getByText("Received", { exact: true }).first();
  await expect(received).toBeVisible();
  await expect(received.locator("span.rounded-full")).toHaveCount(1);
  await history.locator("summary").first().click();
  await expect(
    history.getByText(
      "The document upload fails every time I submit it.",
    ),
  ).toBeVisible();

  await page.getByRole("button", { name: /send another report/i }).click();
  await expect(page.getByRole("button", { name: /send report/i })).toBeVisible();
  await expect(page.getByLabel(/^subject/i)).toHaveValue("");
  await expect(page.getByLabel(/^details/i)).toHaveValue("");
  await expect(page.getByLabel(/what is this about/i)).toHaveValue("");
  await expect(page.getByText(/report sent/i)).toHaveCount(0);
  await expect(page.locator("#reports").getByText("SR-2026-TEST01").first()).toBeVisible();
});

test("client draft survives reload and can be discarded", async ({ page }) => {
  await installApiMocks(page, { role: "client" });
  await page.goto("/dashboard/report");

  const subject = page.getByLabel(/^subject/i);
  const details = page.getByLabel(/^details/i);
  await subject.fill("Draft subject");
  await details.fill("Draft details that survive a page reload.");

  await page.waitForFunction(() =>
    Object.keys(window.sessionStorage).some((key) =>
      key.startsWith("ga_report_draft_"),
    ),
  );

  await page.reload();
  await expect(page.getByText("We restored your saved draft.")).toBeVisible();
  await expect(page.getByLabel(/^subject/i)).toHaveValue("Draft subject");
  await expect(page.getByLabel(/^details/i)).toHaveValue(
    "Draft details that survive a page reload.",
  );

  await page.getByRole("button", { name: /discard draft/i }).click();
  await expect(page.getByText("We restored your saved draft.")).toHaveCount(0);
  await expect(page.getByLabel(/^subject/i)).toHaveValue("");
  await expect(page.getByLabel(/^details/i)).toHaveValue("");
  const draftKeys = await page.evaluate(() =>
    Object.keys(window.sessionStorage).filter((key) =>
      key.startsWith("ga_report_draft_"),
    ),
  );
  expect(draftKeys).toEqual([]);
});

test("profile contact support deep link preselects topic and removes page context", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/profile");

  const contact = page.getByRole("link", { name: /contact support/i });
  await expect(contact).toBeVisible();
  const contactHref = await contact.getAttribute("href");
  expect(contactHref).toBeTruthy();
  const contactUrl = new URL(contactHref, "http://localhost");
  expect(contactUrl.pathname).toBe("/dashboard/report");
  expect(contactUrl.searchParams.get("from")).toBe("/dashboard/profile");
  expect(contactUrl.searchParams.get("category")).toBe("account");
  const contactBox = await contact.boundingBox();
  expect(contactBox).not.toBeNull();
  expect(contactBox.height).toBeGreaterThanOrEqual(44);

  await contact.click();
  await expect(page).toHaveURL(/\/dashboard\/report\?/);
  const reportUrl = new URL(page.url());
  expect(reportUrl.pathname).toBe("/dashboard/report");
  expect(reportUrl.searchParams.get("from")).toBe("/dashboard/profile");
  expect(reportUrl.searchParams.get("category")).toBe("account");

  const category = page.getByLabel(/what is this about/i);
  await expect(category).toHaveValue("account");
  const selectedLabel = await category.evaluate(
    (element) => element.selectedOptions[0]?.textContent || "",
  );
  expect(selectedLabel).toBe("Account or login");

  const contextCard = page.getByText("About this page", { exact: true }).locator("..");
  await expect(contextCard).toBeVisible();
  await expect(contextCard).toContainText("/dashboard/profile");
  const remove = contextCard.getByRole("button", { name: /remove/i });
  const removeBox = await remove.boundingBox();
  expect(removeBox).not.toBeNull();
  expect(removeBox.height).toBeGreaterThanOrEqual(44);
  await remove.click();
  await expect(page.getByText("About this page", { exact: true })).toHaveCount(0);
});

test("abuse category shows safety guidance and technical shows automatic context", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client" });
  await page.goto("/dashboard/report");

  const category = page.getByLabel(/what is this about/i);
  await category.selectOption("abuse");
  await expect(page.getByText("If someone is in immediate danger")).toBeVisible();
  await expect(
    page.getByText(
      "Call 112 or your local emergency number. This form is not monitored around the clock.",
    ),
  ).toBeVisible();
  await expect(
    page.getByLabel(/related order or service/i),
  ).toBeVisible();

  await category.selectOption("technical");
  await expect(
    page.getByText(
      "Included automatically: page, language, theme and app version.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText("If someone is in immediate danger"),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /remove/i }).click();
  await expect(
    page.getByText(
      "Included automatically: page, language, theme and app version.",
    ),
  ).toHaveCount(0);
});

for (const statusCode of [500, 429]) {
  test(`server ${statusCode} keeps typed values and shows localized safe copy`, async ({
    page,
  }) => {
    await installApiMocks(page, {
      role: "client",
      supportSubmitError: statusCode,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard/report");

    await page.getByLabel(/what is this about/i).selectOption("technical");
    const subject = page.getByLabel(/^subject/i);
    const details = page.getByLabel(/^details/i);
    await subject.fill("Upload fails");
    await details.fill("The document upload fails every time I submit it.");
    await page.getByRole("button", { name: /send report/i }).click();

    const alert = page
      .getByRole("alert")
      .filter({
        hasText:
          statusCode === 429
            ? /several reports recently|try again later/i
            : /could not send your report/i,
      })
      .first();
    await expect(alert).toBeVisible();
    await expect(alert).toContainText("support@germany-assist.com");

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(INTERNAL_RECIPIENTS);
    expect(bodyText).not.toMatch(
      /Too many requests|Could not deliver your report by email/i,
    );
    await expect(subject).toHaveValue("Upload fails");
    await expect(details).toHaveValue(
      "The document upload fails every time I submit it.",
    );

    const emailLink = page
      .locator('a[href="mailto:support@germany-assist.com"]')
      .first();
    await expect(emailLink).toBeVisible();
    const emailBox = await emailLink.boundingBox();
    expect(emailBox).not.toBeNull();
    expect(emailBox.height).toBeGreaterThanOrEqual(44);
    await expectNoHorizontalScroll(page);
  });
}

test("report history empty state explains saved reports", async ({ page }) => {
  await installApiMocks(page, { role: "client" });
  await page.goto("/dashboard/report");
  const history = page.locator("#reports");
  await expect(
    history.getByRole("heading", { name: /your reports/i }),
  ).toBeVisible();
  await expect(
    history.getByText(
      "Reports you send will appear here with a reference number.",
    ),
  ).toBeVisible();
});

test("reporter history lists seeded reports with status labels and dots", async ({
  page,
}) => {
  await installApiMocks(page, { role: "client", supportReports });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/report");

  const history = page.locator("#reports");
  for (const reference of [
    "SR-2026-A1B2C3",
    "SR-2026-J1K2L3",
    "SR-2026-G7H8I9",
  ]) {
    await expect(history.getByText(reference).first()).toBeVisible();
  }
  for (const label of ["Received", "In review", "Resolved"]) {
    const status = history.getByText(label, { exact: true }).first();
    await expect(status).toBeVisible();
    await expect(status.locator("span.rounded-full")).toHaveCount(1);
    await expect(status.locator("span.rounded-full")).toBeVisible();
  }
  await history.locator("summary").first().click();
  await expect(
    history.getByText(
      "The session booked for 12 December did not take place and the provider has not replied.",
    ),
  ).toBeVisible();
});

for (const role of ["admin", "super_admin"]) {
  test(`${role} support reports queue lists, filters, searches and counts`, async ({
    page,
  }) => {
    await installApiMocks(page, { role, supportReports });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard/support-reports");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: /support reports/i }),
    ).toBeVisible();

    const sidebar = page.locator("#dashboard-sidebar");
    await expect(
      sidebar.getByRole("link", { name: /support reports/i }).first(),
    ).toBeVisible();
    await expect(
      sidebar.getByRole("link", { name: /report a problem/i }).first(),
    ).toBeVisible();

    const tabs = page.getByRole("group", { name: /support reports/i });
    await expect(tabs.getByRole("button", { name: /^all/i })).toContainText("4");
    await expect(tabs.getByRole("button", { name: /received/i })).toContainText(
      "1",
    );
    await expect(tabs.getByRole("button", { name: /in review/i })).toContainText(
      "2",
    );
    await expect(tabs.getByRole("button", { name: /resolved/i })).toContainText(
      "1",
    );

    const referenceLink = page.getByRole("link", {
      name: /SR-2026-A1B2C3/i,
    });
    await expect(referenceLink).toBeVisible();
    await expectMonospaceText(referenceLink);
    await expect(
      page.getByText("Provider has not delivered the session").first(),
    ).toBeVisible();
    await expect(page.getByText("Received", { exact: true }).first()).toBeVisible();

    await tabs.getByRole("button", { name: /resolved/i }).click();
    await expect(
      page.getByRole("link", { name: /SR-2026-G7H8I9/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /SR-2026-A1B2C3/i }),
    ).toHaveCount(0);

    await tabs.getByRole("button", { name: /^all/i }).click();
    const search = page.getByRole("searchbox", { name: /search reports/i });
    await search.fill("payout");
    await page
      .getByRole("search")
      .getByRole("button", { name: /^search$/i })
      .click();
    await expect(
      page.getByRole("link", { name: /SR-2026-D4E5F6/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /SR-2026-A1B2C3/i }),
    ).toHaveCount(0);

    await page.setViewportSize({ width: 320, height: 720 });
    await expectNoHorizontalScroll(page);
  });
}

test("admin updates report status lifecycle, saves a note and replies by email", async ({
  page,
}) => {
  const patchLog = [];
  const options = {
    role: "admin",
    supportReports,
    supportPatchLog: patchLog,
  };
  await installApiMocks(page, options);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/support-reports/rpt_1");

  await expect(page.locator("h1")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: /support report/i }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "The session booked for 12 December did not take place and the provider has not replied.",
    ),
  ).toBeVisible();
  await expect(page.getByText("/dashboard/orders/ord_1")).toBeVisible();
  await expect(page.getByText("Carla Client").first()).toBeVisible();
  await expect(page.getByText("client@example.com").first()).toBeVisible();

  const reference = page.getByText("SR-2026-A1B2C3").first();
  await expect(reference).toBeVisible();
  await expectMonospaceText(reference);

  const note = page.getByLabel(/internal note/i);
  await note.fill("Checked with the reporter.");
  await page.getByRole("button", { name: /save note/i }).click();
  await expect(page.getByText("Internal note saved.")).toBeVisible();
  expect(patchLog).toHaveLength(1);
  expect(patchLog[0]).toMatchObject({
    id: "rpt_1",
    payload: { internalNote: "Checked with the reporter." },
  });

  await page.getByRole("button", { name: /start review/i }).click();
  const markResolved = page.getByRole("button", { name: /mark resolved/i });
  await expect(markResolved).toBeVisible();
  await markResolved.click();
  const reopen = page.getByRole("button", { name: /reopen to in review/i });
  await expect(reopen).toBeVisible();
  await reopen.click();
  await expect(page.getByRole("button", { name: /mark resolved/i })).toBeVisible();

  const statuses = patchLog
    .map((entry) => entry.payload.status)
    .filter(Boolean);
  expect(statuses).toEqual(["in_review", "resolved", "in_review"]);

  const reply = page.getByRole("link", { name: /reply by email/i });
  await expect(reply).toBeVisible();
  const replyHref = await reply.getAttribute("href");
  expect(replyHref).toMatch(/^mailto:client@example\.com\?subject=/);
  expect(replyHref).toContain(encodeURIComponent("Re: [SR-2026-A1B2C3]"));
  const replySubject = new URLSearchParams(
    replyHref.slice(replyHref.indexOf("?") + 1),
  ).get("subject");
  expect(replySubject).toMatch(/^Re:/);
  expect(replySubject).toContain("SR-2026-A1B2C3");
  const replyBox = await reply.boundingBox();
  expect(replyBox).not.toBeNull();
  expect(replyBox.height).toBeGreaterThanOrEqual(44);

  await page.setViewportSize({ width: 320, height: 720 });
  await expectNoHorizontalScroll(page);
});

for (const role of ["client", "provider"]) {
  test(`${role} cannot open the admin support queue`, async ({ page }) => {
    await installApiMocks(page, { role, supportReports });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard");

    const sidebarId = role === "client" ? "#dashboard-sidebar" : "#ga-portal-sidebar";
    await expect(
      page.locator(sidebarId).getByRole("link", { name: /support reports/i }),
    ).toHaveCount(0);

    const forbidden = await page.evaluate(async () => {
      const response = await fetch("/api/reports/admin");
      return response.status;
    });
    expect(forbidden).toBe(403);

    await page.goto("/dashboard/support-reports");
    await expect(page.getByText("SR-2026-A1B2C3")).toHaveCount(0);
    await expect(
      page.getByText("Provider has not delivered the session"),
    ).toHaveCount(0);
    // The client shell must not offer the admin queue route.
    await expect(
      page.getByRole("link", { name: /support reports/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { level: 1, name: /^support reports$/i }),
    ).toHaveCount(0);
  });
}

test("provider settings report section redirects and has no report tab", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/settings?section=report");
  await expect(page).toHaveURL(/\/dashboard\/report(?:\?|$)/);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1").first()).toContainText(
    /report a problem/i,
  );

  await page.goto("/dashboard/settings");
  await expect(
    page.getByRole("heading", { level: 1, name: /^settings$/i }),
  ).toBeVisible();
  const tabs = page.locator("button.ga-btn-ghost[aria-pressed]");
  await expect(tabs).toHaveCount(4);
  for (let index = 0; index < 4; index += 1) {
    await expect(tabs.nth(index)).not.toHaveText(/report/i);
  }
  await expect(
    page.locator("main").getByRole("heading", { name: /report a problem/i }),
  ).toHaveCount(0);
});

test("admin sees the notification failure warning on an affected report", async ({
  page,
}) => {
  await installApiMocks(page, { role: "admin", supportReports });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/support-reports/rpt_4");

  await expect(
    page.getByText("Email notification failed for this report."),
  ).toBeVisible();
  await expect(page.getByText("Attached context")).toBeVisible();
  await expect(page.getByText("test-build")).toBeVisible();
});

test("admin support queue shows an honest empty state", async ({ page }) => {
  await installApiMocks(page, { role: "admin", supportReports: [] });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/support-reports");

  await expect(
    page.getByRole("heading", { level: 1, name: /support reports/i }),
  ).toBeVisible();
  await expect(page.getByText("No support reports")).toBeVisible();
  await expect(
    page.getByText(
      "Reports submitted from any dashboard will appear here.",
    ),
  ).toBeVisible();
});

test("provider report page renders provider primitives and supports reduced motion", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider_rep" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/report");

  await expect(page.locator("#ga-portal-sidebar")).toHaveCount(1);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator(".ga-card").first()).toBeVisible();
  await expect(page.locator("select.ga-input").first()).toBeVisible();
  await expect(page.locator("textarea.ga-input").first()).toBeVisible();

  const category = page.getByLabel(/what is this about/i);
  await category.focus();
  await page.keyboard.press("Tab");
  const subject = page.getByLabel(/^subject/i);
  await expect(subject).toBeFocused();
  await page.keyboard.press("Tab");
  const details = page.getByLabel(/^details/i);
  await expect(details).toBeFocused();
  await page.keyboard.press("Tab");
  const send = page.getByRole("button", { name: /send report/i });
  await expect(send).toBeFocused();
});
