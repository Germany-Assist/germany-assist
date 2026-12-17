import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

const DASHBOARD_ROLES = [
  {
    actor: "client",
    role: "client",
    sidebarId: "dashboard-sidebar",
  },
  {
    actor: "admin",
    role: "admin",
    sidebarId: "dashboard-sidebar",
  },
  {
    actor: "super_admin",
    role: "super_admin",
    sidebarId: "dashboard-sidebar",
  },
  {
    actor: "service_provider_root",
    role: "provider",
    sidebarId: "ga-portal-sidebar",
  },
  {
    actor: "service_provider_rep",
    role: "provider_rep",
    sidebarId: "ga-portal-sidebar",
  },
];

const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "narrow", width: 320, height: 720 },
];

async function waitForDashboard(page) {
  await page.waitForLoadState("networkidle");
  await expect(page.locator("main h1").first()).toBeVisible();
  await page
    .evaluate(() =>
      Promise.race([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]),
    )
    .catch(() => {});
  await page.waitForTimeout(250);
}

async function openSidebar(page) {
  if (page.viewportSize().width >= 1024) return;
  const trigger = page.getByRole("button", { name: /open navigation menu/i });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const aside = document.querySelector("#dashboard-sidebar, #ga-portal-sidebar");
        return aside ? aside.getBoundingClientRect().left : -1000;
      }),
    )
    .toBeGreaterThanOrEqual(0);
}

async function auditDashboardChrome(page, sidebarId) {
  return page.evaluate((id) => {
    const sidebar = document.getElementById(id);
    const visible = (el) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return (
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        style.opacity !== "0" &&
        rect.width > 0 &&
        rect.height > 0
      );
    };
    const footer = sidebar?.lastElementChild;
    const footerControls = footer
      ? [
          ...footer.querySelectorAll(
            'a[href], button:not([disabled]), select:not([disabled]), [role="button"]',
          ),
        ].filter(visible)
      : [];

    const controlChecks = footerControls.map((el) => {
      const rect = el.getBoundingClientRect();
      const top = document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
      const label =
        el.getAttribute("aria-label") ||
        el.textContent?.replace(/\s+/g, " ").trim() ||
        el.tagName.toLowerCase();
      return {
        label,
        width: rect.width,
        height: rect.height,
        hit: Boolean(top && (top === el || el.contains(top))),
        hitLabel:
          top?.getAttribute?.("aria-label") ||
          top?.textContent?.replace(/\s+/g, " ").trim() ||
          top?.tagName ||
          null,
      };
    });

    const floatingPrivacy = [...document.querySelectorAll("button, a")]
      .filter(visible)
      .filter((el) => {
        const style = getComputedStyle(el);
        const label = `${el.getAttribute("aria-label") || ""} ${el.textContent || ""}`;
        return (
          style.position === "fixed" &&
          /privacy settings/i.test(label) &&
          !sidebar?.contains(el)
        );
      }).length;

    return {
      footerControls: controlChecks,
      floatingPrivacy,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  }, sidebarId);
}

for (const { actor, role, sidebarId } of DASHBOARD_ROLES) {
  test(`${actor} dashboard keeps Privacy settings inside the sidebar without covering controls`, async ({
    page,
  }) => {
    await installApiMocks(page, { role });

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto("/dashboard");
      await waitForDashboard(page);

      if (viewport.width < 1024) {
        const closedAudit = await auditDashboardChrome(page, sidebarId);
        expect(
          closedAudit.floatingPrivacy,
          `${actor} ${viewport.name}: no floating Privacy settings trigger may cover the dashboard`,
        ).toBe(0);
      }

      await openSidebar(page);
      const audit = await auditDashboardChrome(page, sidebarId);

      expect(
        audit.floatingPrivacy,
        `${actor} ${viewport.name}: Privacy settings must not render as a floating overlay`,
      ).toBe(0);
      expect(
        audit.scrollWidth,
        `${actor} ${viewport.name}: dashboard must not scroll horizontally`,
      ).toBeLessThanOrEqual(audit.clientWidth + 1);

      const privacyControl = audit.footerControls.find((control) =>
        /privacy settings/i.test(control.label),
      );
      expect(
        privacyControl,
        `${actor} ${viewport.name}: sidebar footer must expose Privacy settings`,
      ).toBeTruthy();
      expect(
        privacyControl.height,
        `${actor} ${viewport.name}: Privacy settings target height`,
      ).toBeGreaterThanOrEqual(43.5);

      for (const control of audit.footerControls) {
        expect(
          control.hit,
          `${actor} ${viewport.name}: "${control.label}" is covered by "${control.hitLabel}"`,
        ).toBe(true);
      }

      const sidebar = page.locator(`#${sidebarId}`);
      const privacyButton = sidebar.getByRole("button", {
        name: /privacy settings/i,
      });
      await expect(privacyButton).toHaveCount(1);
      await privacyButton.click();

      const dialog = page.getByRole("dialog", { name: /privacy settings/i });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText(/current choice/i)).toBeVisible();
      if (viewport.width < 1024) {
        // Opening privacy settings must close the mobile drawer first.
        await expect
          .poll(() =>
            page.evaluate((id) => {
              const aside = document.getElementById(id);
              if (!aside) return false;
              const rect = aside.getBoundingClientRect();
              return (
                rect.right <= 1 ||
                getComputedStyle(aside).visibility === "hidden"
              );
            }, sidebarId),
          )
          .toBe(true);
      }
      await dialog.getByRole("button", { name: /^cancel$/i }).click();
      await expect(dialog).toBeHidden();
      const focusTarget =
        viewport.width >= 1024
          ? privacyButton
          : page.getByRole("button", { name: /open navigation menu/i });
      await expect(focusTarget).toBeFocused();
      if (viewport.width < 1024) {
        const drawerStillClosed = await page.evaluate((id) => {
          const aside = document.getElementById(id);
          const rect = aside.getBoundingClientRect();
          return (
            rect.right <= 1 || getComputedStyle(aside).visibility === "hidden"
          );
        }, sidebarId);
        expect(
          drawerStillClosed,
          `${actor} ${viewport.name}: drawer stays closed after the dialog closes`,
        ).toBe(true);
      }

      const afterClose = await auditDashboardChrome(page, sidebarId);
      expect(
        afterClose.floatingPrivacy,
        `${actor} ${viewport.name}: no floating trigger after closing Privacy settings`,
      ).toBe(0);
      await expectNoHorizontalScroll(page);
    }
  });
}

test("footerless routes outside the dashboard keep the floating Privacy settings trigger", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/signin");
  await page.waitForLoadState("networkidle");

  await expect(
    page.locator('[aria-labelledby="analytics-consent-title"]'),
  ).toHaveCount(0);

  const trigger = page.getByRole("button", { name: /privacy settings/i });
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveCSS("position", "fixed");

  await trigger.click();
  const dialog = page.getByRole("dialog", { name: /privacy settings/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/current choice/i)).toBeVisible();
  await expectNoHorizontalScroll(page);
});
