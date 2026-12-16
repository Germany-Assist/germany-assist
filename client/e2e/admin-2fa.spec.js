import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";

test.describe("admin two-factor authentication", () => {
  test("admin sets up, saves recovery codes and turns off 2FA from profile", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard/profile");

    const card = page.locator("section").filter({
      has: page.getByRole("heading", {
        level: 2,
        name: /two-factor authentication/i,
      }),
    });
    await expect(card).toBeVisible();
    await expect(card.getByText(/^off$/i)).toBeVisible();

    await card
      .getByRole("button", { name: /set up authenticator/i })
      .click();
    await expect(
      card.getByText("JBSWY3DPEHPK3PXP", { exact: true }),
    ).toBeVisible();
    await card.getByLabel(/6-digit code/i).fill("123456");
    await card.getByRole("button", { name: /verify and turn on/i }).click();

    await expect(card.getByText(/save your recovery codes/i)).toBeVisible();
    await expect(card.getByText("ABCDE-12345")).toBeVisible();
    await expect(card.getByText(/^on$/i)).toBeVisible();

    await card.getByRole("button", { name: /i saved these codes/i }).click();
    await expect(card.getByText(/signing in asks for a code/i)).toBeVisible();
    await card
      .getByRole("button", { name: /turn off two-factor authentication/i })
      .click();
    await card.getByLabel(/6-digit code/i).fill("123456");
    await card
      .getByRole("button", { name: /turn off two-factor authentication/i })
      .click();

    await expect(
      card.getByText(/two-factor authentication is off/i),
    ).toBeVisible();
    await expect(
      card.getByRole("button", { name: /set up authenticator/i }),
    ).toBeVisible();
  });

  test("admin 2FA card fits a 320px screen", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto("/dashboard/profile");

    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /two-factor authentication/i,
      }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
