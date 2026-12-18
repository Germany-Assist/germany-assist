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
  await page.getByLabel(/^email/i).fill(email);
  await page
    .getByRole("textbox", { name: /^phone number/i })
    .fill("+4915112345678");

  if (companyName) {
    await page.getByLabel(/^registered company name/i).fill(companyName);
  }

  await page.getByLabel(/^password/i).fill("Frida@2026");
  const checkboxes = page.getByRole("checkbox");
  const count = await checkboxes.count();
  const labels = page.locator('label:has(input[type="checkbox"])');
  for (let index = 0; index < count; index += 1) {
    const checkbox = checkboxes.nth(index);
    if (!(await checkbox.isChecked())) {
      await labels.nth(index).click({ position: { x: 20, y: 20 } });
    }
    await expect(checkbox).toBeChecked();
  }
}

const FORBIDDEN_SIGNUP_FIELDS =
  /name="(idDocument|proofOfResidence|businessRegistration|categories|categoryFiles|categoryEntries|confirmPassword|about)"/;

const FORBIDDEN_BODY_TERMS = /escrow|treuhand|الضمان/i;

test.describe("provider signup", () => {
  test("freelancer signs up, verifies their email and is handed off to sign in", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    const verifyLog = [];
    await installApiMocks(page, { role: "provider", signupLog, verifyLog });
    await page.goto("/signup/provider?subRole=freelancer");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: /create your freelancer account/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/signing up as freelancer/i),
    ).toBeVisible();

    const sidebar = page.locator("#signup-progress");
    await expect(sidebar).toContainText("Account details");
    await expect(sidebar).toContainText("Verify email");
    await expect(sidebar).toContainText("Finish profile");
    await expect(sidebar).toContainText(
      "20% platform fee when an order is released",
    );
    await expect(sidebar).toContainText("Manual review of credentials");
    await expect(sidebar).toContainText("Manage services from your dashboard");
    await expect(sidebar.locator('[aria-current="step"]')).toContainText(
      "Account details",
    );
    await expectBannedCopyAbsent(page);
    expect(await page.locator("body").innerText()).not.toMatch(
      FORBIDDEN_BODY_TERMS,
    );
    await expect(page.getByLabel(/confirm password/i)).toHaveCount(0);
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.getByText(/almost there/i)).toHaveCount(0);

    await fillBasicInfo(page, { email: "frida@example.com" });
    await page
      .getByRole("button", { name: /^create my account$/i })
      .click();

    await expect(
      page.getByRole("heading", { level: 1, name: /check your email/i }),
    ).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveURL(
      /\/signup\/provider\?subRole=freelancer&step=verify/,
    );
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/serviceProvider/freelancer/signup");
    expect(signupLog[0].raw).toContain("frida@example.com");
    expect(signupLog[0].raw).toContain("role");
    expect(signupLog[0].raw).not.toMatch(FORBIDDEN_SIGNUP_FIELDS);
    expect(signupLog[0].raw).not.toMatch(/name="about"/);

    const verifySteps = page.locator("ol", {
      hasText: "Email verification pending",
    });
    await expect(verifySteps).toContainText("Account created");
    await expect(verifySteps).toContainText("Email verification pending");
    await expect(verifySteps).toContainText("Finish your profile");
    await expect(page.getByRole("button", { name: /resend code in/i })).toBeDisabled();
    await expect(page.locator("#signup-progress [aria-current='step']")).toContainText(
      "Verify email",
    );
    await expectBannedCopyAbsent(page);

    await page
      .getByLabel(/verification link or code/i)
      .fill("0123456789abcdef0123456789abcdef");
    await page.getByRole("button", { name: /^verify email$/i }).click();

    // ADR 0016: password signup holds no session — after verification the
    // user is handed off to sign in with the dashboard as next path.
    await expect(page).toHaveURL(/\/signin\?/);
    await expect(page).toHaveURL(/verified=1/);
    await expect(page).toHaveURL(/next=%2Fdashboard/);
    expect(verifyLog).toEqual([
      {
        token: "0123456789abcdef0123456789abcdef",
        email: "frida@example.com",
      },
    ]);
    expect(await page.evaluate(() => sessionStorage.getItem("ga:signup-draft:v1"))).toBeNull();

    // Signing in after verification lands on the dashboard.
    await page.getByLabel(/^password/i).fill("Frida@2026");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("company signup requires the company name and asks for no documents", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    await installApiMocks(page, { role: "provider", signupLog });
    await page.goto("/signup/provider?subRole=company");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /create your company account/i,
      }),
    ).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByText(/upload your business registration/i),
    ).toBeVisible();
    await expect(page.locator("#signup-progress")).toContainText(
      "Business registration required to publish",
    );
    await expect(page.getByText("Organization")).toHaveCount(0);

    // Company name is validated inline before submitting.
    await page.getByLabel(/^first name/i).fill("Frau");
    await page.getByLabel(/^last name/i).fill("Firma");
    await chooseCountry(page, /^nationality/i, "Germany");
    await chooseCountry(page, /^country of residence/i, "Germany");
    await page.getByLabel(/^email/i).fill("company@example.com");
    await page
      .getByRole("textbox", { name: /^phone number/i })
      .fill("+4915112345678");
    await page.getByLabel(/^password/i).fill("Frida@2026");
    const companyCheckboxes = page.getByRole("checkbox");
    const companyLabels = page.locator(
      'label:has(input[type="checkbox"])',
    );
    for (let index = 0; index < (await companyCheckboxes.count()); index += 1) {
      const checkbox = companyCheckboxes.nth(index);
      if (!(await checkbox.isChecked())) {
        await companyLabels.nth(index).click({ position: { x: 20, y: 20 } });
      }
    }
    await page
      .getByRole("button", { name: /^create my account$/i })
      .click();
    await expect(page.getByText(/company name is required/i)).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /create your company account/i,
      }),
    ).toBeVisible();

    await fillBasicInfo(page, {
      email: "company@example.com",
      companyName: "Example GmbH",
    });
    await expect(page.locator('input[type="file"][accept*="pdf"]')).toHaveCount(0);
    await expectBannedCopyAbsent(page);
    await page
      .getByRole("button", { name: /^create my account$/i })
      .click();

    await expect(
      page.getByRole("heading", { level: 1, name: /check your email/i }),
    ).toBeVisible();
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/serviceProvider/company/signup");
    expect(signupLog[0].raw).toContain("Example GmbH");
    expect(signupLog[0].raw).toContain("company@example.com");
    expect(signupLog[0].raw).not.toMatch(FORBIDDEN_SIGNUP_FIELDS);
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
  });

  test("signup errors stay inline and verification errors are localized", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, {
      role: "provider",
      signupError: "Account could not be created",
      signupErrorStatus: 500,
    });
    await page.goto("/signup/freelancer");
    await fillBasicInfo(page, { email: "error@example.com" });
    await page
      .getByRole("button", { name: /^create my account$/i })
      .click();

    await expect(page.getByRole("alert")).toContainText(/could not be created/i);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /create your freelancer account/i,
      }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/signup\/freelancer$/);

    await installApiMocks(page, {
      role: "provider",
      verifyError: "Invalid token",
      verifyErrorStatus: 400,
    });
    await page.goto("/signup/freelancer");
    await fillBasicInfo(page, { email: "verify@example.com" });
    await page
      .getByRole("button", { name: /^create my account$/i })
      .click();
    await page
      .getByLabel(/verification link or code/i)
      .fill("ffffffffffffffffffffffffffffffff");
    await page.getByRole("button", { name: /^verify email$/i }).click();
    await expect(page.getByRole("alert")).toContainText(
      /invalid verification code/i,
    );
    await expect(page).toHaveURL(/\/signup\/freelancer\?step=verify/);
  });

  test("role chooser links straight to each role's account step", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.goto("/signup");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /how will you use germany assist/i,
      }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /^client/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /^freelancer/i })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /^company or organisation/i }),
    ).toBeVisible();
    await expectReadableText(page);
    await expectBannedCopyAbsent(page);
    await expect(page.getByText(/perfect match found/i)).toHaveCount(0);
    await expect(page.getByText(/yes, create my account/i)).toHaveCount(0);

    await page.getByRole("link", { name: /^freelancer/i }).click();
    await expect(page).toHaveURL(/\/signup\/freelancer$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /create your freelancer account/i,
      }),
    ).toBeVisible();
    await expect(page.getByText(/signing up as freelancer/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /change role/i })).toHaveAttribute(
      "href",
      "/signup",
    );
  });

  test("client signup path creates the account first and has no document step", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    await installApiMocks(page, { role: "client", signupLog });
    await page.goto("/signup/individual");
    await expect(
      page.getByRole("heading", { level: 1, name: /create your client account/i }),
    ).toBeVisible();
    await expect(page.getByText(/independent professional/i)).toHaveCount(0);
    await fillBasicInfo(page, { email: "individual@example.com" });
    await page
      .getByRole("button", { name: /^create my account$/i })
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: /check your email/i }),
    ).toBeVisible();
    await expect(page.getByText("Passport or national ID")).toHaveCount(0);
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/user/");
    expect(signupLog[0].raw).not.toMatch(FORBIDDEN_SIGNUP_FIELDS);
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
  expect(await aside.evaluate((el) => getComputedStyle(el).visibility)).toBe(
    "hidden",
  );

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
  // Click the dimmed area outside the 280px drawer so the drawer does not
  // intercept the pointer event.
  await page.locator("button.fixed.inset-0").click({ position: { x: 370, y: 24 } });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("provider signup steps meet the readable text and target floor", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await installApiMocks(page, { role: "provider" });

  await page.goto("/signup");
  await expectOneH1(page);
  await expectReadableText(page);
  await expectTargetFloor(page);

  await page.goto("/signup/provider?subRole=freelancer");
  await expectOneH1(page);
  await expectReadableText(page);
  await expectTargetFloor(page);

  await fillBasicInfo(page, { email: "floor@example.com" });
  await page
    .getByRole("button", { name: /^create my account$/i })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: /check your email/i }),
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
      "/signup/client",
      "/signup/individual",
      "/signup/freelancer",
      "/signup/company",
      "/signup/provider?subRole=freelancer",
      "/signup/provider?subRole=company",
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
