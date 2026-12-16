import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";
import {
  expectBannedCopyAbsent,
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

async function chooseCountry(page, label, country) {
  await page.getByLabel(label).click();
  await page.keyboard.type(country);
  await page.keyboard.press("Enter");
}

async function fillBasicInfo(page, { email, companyName } = {}) {
  await page.getByLabel(/^first name/i).fill("Frida");
  await page.getByLabel(/^last name/i).fill("Freelance");
  await chooseCountry(page, /^nationality/i, "Germany");
  await chooseCountry(page, /^country of residence/i, "Germany");
  await page.getByLabel(/^email address/i).fill(email);
  await page
    .getByRole("textbox", { name: /^phone number/i })
    .fill("+4915112345678");

  if (companyName) {
    await page.getByLabel(/^company name/i).fill(companyName);
  }

  await page.getByLabel(/^password/i).fill("Frida@2026");
  await page.getByLabel(/^confirm password/i).fill("Frida@2026");
  const checkbox = page.getByRole("checkbox");
  if (!(await checkbox.isChecked())) {
    await page
      .locator('label:has(input[type="checkbox"])')
      .click({ position: { x: 20, y: 20 } });
  }
  await expect(checkbox).toBeChecked();

  await page.getByRole("button", { name: /^continue$/i }).click();
}

const FORBIDDEN_SIGNUP_FIELDS =
  /name="(idDocument|proofOfResidence|businessRegistration|categories|categoryFiles|categoryEntries)"/;

const FORBIDDEN_BODY_TERMS = /escrow|treuhand|الضمان/i;

test.describe("provider signup", () => {
  test("freelancer signs up in three steps without document or category intake", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    const verifyLog = [];
    await installApiMocks(page, { role: "guest", signupLog, verifyLog });
    await page.goto("/signup/provider?subRole=freelancer");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: /freelancer account/i }),
    ).toBeVisible();

    const sidebar = page.locator("#signup-progress");
    await expect(sidebar).toContainText("Account details");
    await expect(sidebar).toContainText("Public profile");
    await expect(sidebar).toContainText("Verify email");
    await expect(sidebar).toContainText("Payment protected until delivery is confirmed");
    await expect(sidebar).toContainText("Manual review of verification documents");
    await expect(sidebar).toContainText("Free to create a provider account");
    await expect(sidebar).not.toContainText(/verified providers only/i);
    await expectBannedCopyAbsent(page);
    expect(await page.locator("body").innerText()).not.toMatch(
      FORBIDDEN_BODY_TERMS,
    );

    await fillBasicInfo(page, { email: "frida@example.com" });

    await expect(page.getByText(/almost there/i)).toHaveCount(0);
    await expect(
      page.getByRole("heading", { level: 1, name: /your public profile/i }),
    ).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByText(/identity and category documents are uploaded later in verification centre/i),
    ).toBeVisible();
    await expect(page.getByText(/10–600 characters/i).first()).toBeVisible();
    await expect(page.locator('input[type="file"][accept*="pdf"]')).toHaveCount(0);
    await expect(page.getByText("Your category")).toHaveCount(0);
    await expect(page.getByText("Passport or national ID")).toHaveCount(0);
    await expect(page.getByText("Business registration")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveCount(1);
    await expectBannedCopyAbsent(page);

    await page
      .getByLabel(/^about$/i)
      .fill(
        "Certified relocation coach supporting international professionals in Berlin.",
      );
    await page
      .getByRole("button", { name: /create account with these details/i })
      .click();

    await expect(
      page.getByRole("heading", { level: 1, name: /verify your email/i }),
    ).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/serviceProvider/freelancer/signup");
    expect(signupLog[0].raw).toContain("frida@example.com");
    expect(signupLog[0].raw).toContain(
      "Certified relocation coach supporting international professionals in Berlin.",
    );
    expect(signupLog[0].raw).not.toMatch(FORBIDDEN_SIGNUP_FIELDS);

    await expect(page.getByText("Account created successfully")).toBeVisible();
    await expect(page.getByText("Email verification pending")).toBeVisible();
    await expect(page.getByText("Next: sign in to finish setup")).toBeVisible();
    await expect(page.getByRole("button", { name: /resend code in/i })).toBeDisabled();
    await expectBannedCopyAbsent(page);

    await page
      .getByLabel(/verification code/i)
      .fill("0123456789abcdef0123456789abcdef");
    await page.getByRole("button", { name: /verify and activate/i }).click();

    await expect(page).toHaveURL(
      /\/signin\?next=%2Fdashboard&email=frida%40example\.com&verified=1/,
    );
    expect(verifyLog).toEqual([
      {
        token: "0123456789abcdef0123456789abcdef",
        email: "frida@example.com",
      },
    ]);
  });

  test("freelancer can create the account without profile details", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    await installApiMocks(page, { role: "guest", signupLog });
    await page.goto("/signup/provider?subRole=freelancer");
    await fillBasicInfo(page, { email: "skip@example.com" });

    await expect(
      page.getByRole("heading", { level: 1, name: /your public profile/i }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /create account without profile details/i })
      .click();

    await expect(
      page.getByRole("heading", { level: 1, name: /verify your email/i }),
    ).toBeVisible();
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/serviceProvider/freelancer/signup");
    expect(signupLog[0].raw).toContain("skip@example.com");
    expect(signupLog[0].raw).not.toContain('name="about"');
    expect(signupLog[0].raw).not.toMatch(FORBIDDEN_SIGNUP_FIELDS);
  });

  test("company signup requires the company name and skips business registration upload", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    await installApiMocks(page, { role: "guest", signupLog });
    await page.goto("/signup/provider?subRole=company");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /company \/ organization account/i,
      }),
    ).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);

    // Company name is validated inline before advancing.
    await page.getByLabel(/^first name/i).fill("Frau");
    await page.getByLabel(/^last name/i).fill("Firma");
    await chooseCountry(page, /^nationality/i, "Germany");
    await chooseCountry(page, /^country of residence/i, "Germany");
    await page.getByLabel(/^email address/i).fill("company@example.com");
    await page
      .getByRole("textbox", { name: /^phone number/i })
      .fill("+4915112345678");
    await page.getByLabel(/^password/i).fill("Frida@2026");
    await page.getByLabel(/^confirm password/i).fill("Frida@2026");
    await page
      .locator('label:has(input[type="checkbox"])')
      .click({ position: { x: 20, y: 20 } });
    await page.getByRole("button", { name: /^continue$/i }).click();
    await expect(page.getByText(/company name is required/i)).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: /company \/ organization account/i }),
    ).toBeVisible();

    await fillBasicInfo(page, {
      email: "company@example.com",
      companyName: "Example GmbH",
    });

    await expect(
      page.getByRole("heading", { level: 1, name: /your public profile/i }),
    ).toBeVisible();
    await expect(page.getByText("Business registration")).toHaveCount(0);
    await expect(page.locator('input[type="file"][accept*="pdf"]')).toHaveCount(0);
    await expectBannedCopyAbsent(page);
    await page
      .getByRole("button", { name: /create account without profile details/i })
      .click();

    await expect(
      page.getByRole("heading", { level: 1, name: /verify your email/i }),
    ).toBeVisible();
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/serviceProvider/company/signup");
    expect(signupLog[0].raw).toContain("Example GmbH");
    expect(signupLog[0].raw).toContain("company@example.com");
    expect(signupLog[0].raw).not.toMatch(FORBIDDEN_SIGNUP_FIELDS);
  });

  test("signup errors stay inline and verification errors are localized", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, {
      role: "guest",
      signupError: "Account could not be created",
      signupErrorStatus: 500,
    });
    await page.goto("/signup/provider?subRole=freelancer");
    await fillBasicInfo(page, { email: "error@example.com" });
    await page
      .getByRole("button", { name: /create account without profile details/i })
      .click();

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("alert")).toContainText(/could not be created/i);
    await expect(
      page.getByRole("heading", { level: 1, name: /your public profile/i }),
    ).toBeVisible();

    await installApiMocks(page, {
      role: "guest",
      verifyError: "Invalid token",
      verifyErrorStatus: 400,
    });
    await page.goto("/signup/provider?subRole=freelancer");
    await fillBasicInfo(page, { email: "verify@example.com" });
    await page
      .getByRole("button", { name: /create account without profile details/i })
      .click();
    await page
      .getByLabel(/verification code/i)
      .fill("ffffffffffffffffffffffffffffffff");
    await page.getByRole("button", { name: /verify and activate/i }).click();
    await expect(page.getByRole("alert")).toContainText(
      /invalid verification code/i,
    );
    await expect(page).toHaveURL(/\/signup\/provider\?subRole=freelancer/);
  });

  test("quick questions route to the correct provider signup path", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.goto("/signup");

    await expect(page.locator("h1")).toHaveCount(1);
    await expectReadableText(page);
    await expectBannedCopyAbsent(page);
    await page
      .getByRole("button", { name: /i offer services for people seeking/i })
      .click();
    await expect(page.locator("h1")).toHaveCount(1);
    await page.getByRole("button", { name: /independent freelancer/i }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: /perfect match found/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: /yes, create my account/i }).click();

    await expect(page).toHaveURL(/\/signup\/provider\?subRole=freelancer/);
    await expect(
      page.getByRole("heading", { level: 1, name: /freelancer account/i }),
    ).toBeVisible();
  });

  test("individual signup path still works with its optional ID step", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.route("**/api/user/", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      return json(route, { success: true }, 201);
    });
    await page.goto("/signup/individual");
    await fillBasicInfo(page, { email: "individual@example.com" });
    await page.getByRole("button", { name: /yes, add details/i }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: /profile setup/i }),
    ).toBeVisible();
    await expect(page.getByText("Passport or national ID")).toBeVisible();
    await page.getByRole("button", { name: /submit & continue/i }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: /verify your email/i }),
    ).toBeVisible();
  });
});

test("mobile signup progress drawer is inert when closed, traps focus and restores it", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/signup/provider?subRole=freelancer");

  const aside = page.locator("#signup-progress");
  const toggle = page.locator('button[aria-controls="signup-progress"]');
  await expect(toggle).toHaveAccessibleName(/open signup progress menu/i);
  await expect(aside).toHaveAttribute("aria-hidden", "true");
  expect(await aside.evaluate((el) => el.inert)).toBe(true);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAttribute("aria-controls", "signup-progress");
  const box = await toggle.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(43.5);
  expect(box.height).toBeGreaterThanOrEqual(43.5);
  await expect(page.getByText(/step 1 of 3: account details/i)).toBeVisible();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveAccessibleName(/close signup progress menu/i);
  expect(await aside.evaluate((el) => el.inert)).toBe(false);
  await expect(aside).not.toHaveAttribute("aria-hidden", "true");
  const close = aside.getByRole("button", { name: /close signup progress menu/i });
  await expect(close).toBeFocused();
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press("Tab");
    expect(await aside.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAccessibleName(/open signup progress menu/i);
  await expect(aside).toHaveAttribute("aria-hidden", "true");
  expect(await aside.evaluate((el) => el.inert)).toBe(true);
  await expect(toggle).toBeFocused();

  await toggle.click();
  await page.locator("button.fixed.inset-0").click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("provider signup steps meet the readable text and target floor", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await installApiMocks(page, { role: "guest" });

  await page.goto("/signup");
  await expectOneH1(page);
  await expectReadableText(page);
  await expectTargetFloor(page);

  await page.goto("/signup/provider?subRole=freelancer");
  await expectOneH1(page);
  await expectReadableText(page);
  await expectTargetFloor(page);

  await fillBasicInfo(page, { email: "floor@example.com" });
  await expect(
    page.getByRole("heading", { level: 1, name: /your public profile/i }),
  ).toBeVisible();
  await expectOneH1(page);
  await expectReadableText(page);
  await expectTargetFloor(page);

  await page
    .getByRole("button", { name: /create account without profile details/i })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: /verify your email/i }),
  ).toBeVisible();
  await expectOneH1(page);
  await expectReadableText(page);
  await expectTargetFloor(page);
});

for (const code of ["en", "de", "ar"]) {
  test(`signup pages fit 320px in ${code}, have one h1 and no banned copy`, async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    await page.addInitScript((language) => {
      window.localStorage.setItem("ga_language", language);
      window.localStorage.setItem("ga_theme", "dark");
    }, code);
    await page.setViewportSize({ width: 320, height: 720 });

    for (const path of [
      "/signup",
      "/signup/provider?subRole=freelancer",
      "/signup/provider?subRole=company",
      "/signup/individual",
    ]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", code);
      if (code === "ar") {
        await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      } else {
        await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
      }
      await expect(page.locator("h1")).toHaveCount(1);
      await expectNoHorizontalScroll(page);
      await expectBannedCopyAbsent(page);
      expect(await page.locator("body").innerText()).not.toMatch(
        FORBIDDEN_BODY_TERMS,
      );
    }
  });
}
