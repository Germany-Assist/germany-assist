import { test, expect } from "@playwright/test";
import { installApiMocks, expectNoHorizontalScroll } from "./support/mocks.js";
import {
  expectBannedCopyAbsent,
  expectOneH1,
  expectReadableText,
  expectTargetFloor,
} from "./support/providerAudit.js";

const FORBIDDEN_SIGNUP_CLAIMS =
  /escrow|treuhand|الضمان|reach thousands|higher you rank|Independent professional|Badge verification|Location & documents|account is ready|unverified until|Yes, create my account|Sign up with Google|Almost there|Perfect match|Internal Communication Only|Service Provider\s*[-–]/i;

async function chooseCountry(page, label, country) {
  await page.getByLabel(label).click();
  await page.keyboard.type(country);
  await page.keyboard.press("Enter");
}

async function acceptRequiredCheckboxes(page) {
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

async function fillAccountForm(
  page,
  {
    firstName = "Frida",
    lastName = "Freelance",
    email = "frida@example.com",
    companyName = "",
    password = "Frida@2026",
    acceptTerms = true,
  } = {},
) {
  await page.getByLabel(/^first name/i).fill(firstName);
  await page.getByLabel(/^last name/i).fill(lastName);
  await chooseCountry(page, /^nationality/i, "Germany");
  await chooseCountry(page, /^country of residence/i, "Germany");
  await page.getByLabel(/^email/i).fill(email);
  await page
    .getByRole("textbox", { name: /^phone number/i })
    .fill("+4915112345678");
  if (companyName) {
    await page.getByLabel(/^registered company name/i).fill(companyName);
  }
  await page.getByLabel(/^password/i).fill(password);
  if (acceptTerms) {
    await acceptRequiredCheckboxes(page);
  }
}

async function submitAccount(page) {
  await page
    .getByRole("button", { name: /^create my account$/i })
    .click();
}

const TOKEN = "0123456789abcdef0123456789abcdef";
const LINK = `https://germany-assist.com/api/auth/verifyAccount?token=${TOKEN}`;

test.describe("signup journey", () => {
  test("/signup is a single role chooser and legacy URLs open the same account step", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.goto("/signup");

    await expectOneH1(page);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /how will you use germany assist/i,
      }),
    ).toBeVisible();
    await expect(page.locator('main a[href="/signup/client"]')).toHaveCount(1);
    await expect(page.locator('main a[href="/signup/freelancer"]')).toHaveCount(1);
    await expect(page.locator('main a[href="/signup/company"]')).toHaveCount(1);
    await expectReadableText(page);
    await expectBannedCopyAbsent(page);
    expect(await page.locator("main").innerText()).not.toMatch(
      FORBIDDEN_SIGNUP_CLAIMS,
    );

    const cases = [
      ["/signup/client", /create your client account/i, /signing up as client/i],
      ["/signup/individual", /create your client account/i, /signing up as client/i],
      ["/signup/freelancer", /create your freelancer account/i, /signing up as freelancer/i],
      ["/signup/company", /create your company account/i, /signing up as company or organisation/i],
      [
        "/signup/provider?subRole=freelancer",
        /create your freelancer account/i,
        /signing up as freelancer/i,
      ],
      [
        "/signup/provider?subRole=company",
        /create your company account/i,
        /signing up as company or organisation/i,
      ],
    ];

    for (const [path, heading, roleChip] of cases) {
      await page.goto(path);
      await expectOneH1(page);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.getByText(roleChip)).toBeVisible();
      await expect(page.getByRole("link", { name: /change role/i })).toHaveAttribute(
        "href",
        "/signup",
      );
      const sidebar = page.locator("#signup-progress");
      await expect(sidebar.locator('[aria-current="step"]')).toContainText(
        "Account details",
      );
      await expect(page.getByLabel(/confirm password/i)).toHaveCount(0);
      await expect(page.locator('input[type="file"]')).toHaveCount(0);
      await expectBannedCopyAbsent(page);
      expect(await page.locator("body").innerText()).not.toMatch(
        FORBIDDEN_SIGNUP_CLAIMS,
      );
    }
  });

  test("account drafts persist non-sensitive fields, survive reload and warn for passwords", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.goto("/signup/freelancer");

    await page.getByLabel(/^first name/i).fill("Karim");
    await page.getByLabel(/^last name/i).fill("Youssef");
    await chooseCountry(page, /^nationality/i, "Egypt");
    await chooseCountry(page, /^country of residence/i, "Germany");
    await page.getByLabel(/^email/i).fill("karim@example.com");
    await page
      .getByRole("textbox", { name: /^phone number/i })
      .fill("+4915122233445");
    await page.getByLabel(/^password/i).fill("Karim@2026");

    const draft = await page.evaluate(() =>
      sessionStorage.getItem("ga:signup-draft:v1"),
    );
    expect(draft).toContain("karim@example.com");
    expect(draft).not.toContain("Karim@2026");
    expect(draft).not.toMatch(/password|File/i);

    let dialogSeen = false;
    page.on("dialog", async (dialog) => {
      dialogSeen = true;
      await dialog.accept();
    });
    await page.reload();
    expect(dialogSeen).toBe(true);

    await expect(page).toHaveURL(/\/signup\/freelancer$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /create your freelancer account/i,
      }),
    ).toBeVisible();
    await expect(page.getByLabel(/^first name/i)).toHaveValue("Karim");
    await expect(page.getByLabel(/^last name/i)).toHaveValue("Youssef");
    await expect(page.getByLabel(/^email/i)).toHaveValue("karim@example.com");
    await expect(page.getByLabel(/^password/i)).toHaveValue("");
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
  });

  test("submitting an empty account form focuses the first invalid field inline", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.goto("/signup/client");
    await page.getByRole("button", { name: /^create my account$/i }).click();

    await expect(page.getByLabel(/^first name/i)).toBeFocused();
    await expect(page.getByText("First name is required")).toBeVisible();
    await expect(page.getByText("Email is required")).toBeVisible();
    await expect(
      page.getByText(/you must agree to the terms of service and the privacy policy/i),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/signup\/client$/);
  });

  test("role change keeps shared draft fields and clears role-specific ones", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.goto("/signup/freelancer");

    await page.getByLabel(/^first name/i).fill("Sofia");
    await page.getByLabel(/^last name/i).fill("Schmidt");
    await page.getByLabel(/^email/i).fill("sofia@example.com");
    await page.getByRole("link", { name: /change role/i }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await page.getByRole("link", { name: /^company or organisation/i }).click();
    await expect(page).toHaveURL(/\/signup\/company$/);
    await expect(page.getByLabel(/^first name/i)).toHaveValue("Sofia");
    await expect(page.getByLabel(/^last name/i)).toHaveValue("Schmidt");
    await expect(page.getByLabel(/^email/i)).toHaveValue("sofia@example.com");
    await expect(page.getByLabel(/^registered company name/i)).toHaveValue("");
    await expect(page.getByText(/signing up as company or organisation/i)).toBeVisible();
  });

  test("client signup holds no session, accepts a pasted verification link and hands off to sign in", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    const verifyLog = [];
    await installApiMocks(page, { role: "client", signupLog, verifyLog });
    await page.goto("/signup/client");

    // Password requirements are visible before typing.
    await expect(page.getByText("8+ chars", { exact: true })).toBeVisible();
    await expect(page.getByText("Uppercase", { exact: true })).toBeVisible();

    await fillAccountForm(page, {
      firstName: "أمينة",
      lastName: "Łukasz",
      email: "amina@example.com",
      password: "Amina@2026",
    });
    await submitAccount(page);

    await expect(page).toHaveURL(/\/signup\/client\?step=verify$/);
    await expectOneH1(page);
    await expect(
      page.getByRole("heading", { level: 1, name: /check your email/i }),
    ).toBeVisible();
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toContain("amina@example.com");
    expect(bodyText).toMatch(/verification link and code/i);
    expect(bodyText).toMatch(/paste the link or code/i);
    await expect(page.getByText(/signing up as client/i)).toBeVisible();

    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/user/");
    expect(signupLog[0].raw).toContain("أمينة");
    expect(signupLog[0].raw).toContain("Łukasz");
    expect(signupLog[0].raw).not.toMatch(
      /name="(idDocument|proofOfResidence|businessRegistration|confirmPassword|about|categoryFiles)"/,
    );

    const verifyButton = page.getByRole("button", { name: /^verify email$/i });
    await expect(verifyButton).toBeDisabled();
    await expect(page.getByText("Account created", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /resend code in/i }),
    ).toBeDisabled();

    await page.getByLabel(/verification link or code/i).fill("not-a-valid-code");
    await expect(
      page.getByText(/doesn't look like a verification link or code/i),
    ).toBeVisible();
    await expect(verifyButton).toBeDisabled();

    await page.getByLabel(/verification link or code/i).fill(LINK);
    await expect(verifyButton).toBeEnabled();
    await verifyButton.click();

    // ADR 0016: password signup holds no session, so after verification the
    // user is handed off to sign in with the intended next path.
    await expect(page).toHaveURL(/\/signin\?/);
    await expect(page).toHaveURL(/verified=1/);
    await expect(page).toHaveURL(/next=%2Fonboarding/);
    await expect(page).toHaveURL(/email=amina%40example\.com/);
    expect(verifyLog).toEqual([{ token: TOKEN, email: "amina@example.com" }]);
    expect(
      await page.evaluate(() => sessionStorage.getItem("ga:signup-draft:v1")),
    ).toBeNull();

    // Signing in after verification lands on the intended page.
    await page.getByLabel(/^password/i).fill("Amina@2026");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
  });

  test("freelancer verify step survives back/refresh, normalizes a raw code and hands off to sign in", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const verifyLog = [];
    await installApiMocks(page, { role: "provider", verifyLog });
    await page.goto("/signup/freelancer");
    await expect(page.locator("#signup-progress")).toContainText(
      "20% platform fee when an order is released",
    );
    await expect(page.locator("#signup-progress")).toContainText(
      "Manual review of credentials",
    );
    await expect(page.locator("#signup-progress")).toContainText(
      "Manage services from your dashboard",
    );
    await fillAccountForm(page, { email: "frida@example.com" });
    await submitAccount(page);

    await expect(page).toHaveURL(/\/signup\/freelancer\?step=verify$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /check your email/i }),
    ).toBeVisible();
    await expect(
      page.locator("#signup-progress [aria-current='step']"),
    ).toContainText("Verify email");

    // Browser Back returns to the account step with non-sensitive fields restored.
    await page.goBack();
    await expect(page).toHaveURL(/\/signup\/freelancer$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /create your freelancer account/i,
      }),
    ).toBeVisible();
    await expect(page.getByLabel(/^email/i)).toHaveValue("frida@example.com");
    await expect(page.getByLabel(/^password/i)).toHaveValue("");

    // Forward and reload resume the verify step with the email intact.
    await page.goForward();
    await expect(page).toHaveURL(/\/signup\/freelancer\?step=verify$/);
    await page.reload();
    await expect(
      page.getByRole("heading", { level: 1, name: /check your email/i }),
    ).toBeVisible();
    await expect(page.getByText("frida@example.com").first()).toBeVisible();

    const verifyButton = page.getByRole("button", { name: /^verify email$/i });
    await expect(verifyButton).toBeDisabled();
    await page
      .getByLabel(/verification link or code/i)
      .fill(TOKEN.toUpperCase());
    await expect(verifyButton).toBeEnabled();
    await verifyButton.click();

    // ADR 0016: password signup holds no session — after verification the
    // user is handed off to sign in with the dashboard as next path.
    await expect(page).toHaveURL(/\/signin\?/);
    await expect(page).toHaveURL(/verified=1/);
    await expect(page).toHaveURL(/next=%2Fdashboard/);
    expect(verifyLog).toEqual([{ token: TOKEN, email: "frida@example.com" }]);
    expect(
      await page.evaluate(() => sessionStorage.getItem("ga:signup-draft:v1")),
    ).toBeNull();

    // Signing in after verification lands on the dashboard.
    await page.getByLabel(/^password/i).fill("Frida@2026");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("company signup states the publish requirement upfront and creates the account without documents", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    const verifyLog = [];
    await installApiMocks(page, { role: "provider", signupLog, verifyLog });
    await page.goto("/signup/company");

    await expect(
      page.getByRole("heading", { level: 1, name: /create your company account/i }),
    ).toBeVisible();
    const mainText = await page.locator("main").innerText();
    expect(mainText).toMatch(/Gewerbeanmeldung or equivalent/i);
    await expect(page.locator("#signup-progress")).toContainText(
      "Team accounts with staff invites",
    );
    await expect(page.locator("#signup-progress")).toContainText(
      "Business registration required to publish",
    );
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.getByText(/upload.*id document/i)).toHaveCount(0);

    await fillAccountForm(page, {
      email: "sofia@example.com",
      companyName: "Beispiel GmbH",
    });
    await submitAccount(page);

    await expect(
      page.getByRole("heading", { level: 1, name: /check your email/i }),
    ).toBeVisible();
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/serviceProvider/company/signup");
    expect(signupLog[0].raw).toContain("Beispiel GmbH");
    expect(signupLog[0].raw).not.toMatch(
      /name="(idDocument|proofOfResidence|businessRegistration|confirmPassword|about)"/,
    );
    await expect(page.locator('input[type="file"]')).toHaveCount(0);

    await page
      .getByLabel(/verification link or code/i)
      .fill(TOKEN);
    await page.getByRole("button", { name: /^verify email$/i }).click();

    // ADR 0016: password signup holds no session — after verification the
    // user is handed off to sign in with the dashboard as next path.
    await expect(page).toHaveURL(/\/signin\?/);
    await expect(page).toHaveURL(/verified=1/);
    await expect(page).toHaveURL(/next=%2Fdashboard/);
    expect(verifyLog).toEqual([{ token: TOKEN, email: "sofia@example.com" }]);

    // Signing in after verification lands on the dashboard.
    await page.getByLabel(/^password/i).fill("Frida@2026");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("verification screen explains wrong-email recovery and lets the user start over", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "provider" });
    await page.goto("/signup/freelancer");
    await fillAccountForm(page, { email: "wrong@example.com" });
    await submitAccount(page);
    await expect(page).toHaveURL(/\/signup\/freelancer\?step=verify$/);

    await expect(page.getByText("Wrong email?", { exact: true })).toBeVisible();
    const recovery = page.locator("div", { hasText: "Wrong email?" }).filter({
      has: page.getByRole("button", {
        name: /start over with a different email/i,
      }),
    });
    await expect(recovery.last()).toContainText("wrong@example.com");
    await expect(
      page.getByRole("link", { name: /contact support/i }),
    ).toHaveAttribute("href", "mailto:support@germany-assist.com");

    await page
      .getByRole("button", { name: /start over with a different email/i })
      .click();
    await expect(page).toHaveURL(/\/signup\/freelancer$/);
    await expect(page.getByLabel(/^email/i)).toHaveValue("wrong@example.com");
    await expect(page.getByLabel(/^first name/i)).toHaveValue("Frida");
  });

  test("Google sign-up is offered on the role chooser and fails safely when Google is unavailable", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.route("https://accounts.google.com/**", (route) => route.abort());
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto("/signup");

    await expectOneH1(page);
    await expect(
      page.getByRole("button", { name: /^continue with google$/i }),
    ).toBeVisible();
    await expect(page.getByText(/sign up with google|autofill with google/i)).toHaveCount(0);
    await expect(
      page.getByText(/creates your account with google/i),
    ).toBeVisible();
    await expect(page.getByText(/apple|facebook/i)).toHaveCount(0);
    await expect(page.getByText(/or choose a role/i)).toBeVisible();
    const googleBox = await page
      .getByRole("button", { name: /^continue with google$/i })
      .boundingBox();
    expect(googleBox.height).toBeGreaterThanOrEqual(43.5);
    const dividerBox = await page.getByText(/or choose a role/i).boundingBox();
    expect(googleBox.y).toBeLessThan(dividerBox.y);

    await page
      .getByRole("button", { name: /^continue with google$/i })
      .click();
    await expect(page.getByRole("alert")).toContainText(
      /google sign-in is unavailable/i,
    );
    expect(pageErrors).toEqual([]);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /how will you use germany assist/i,
      }),
    ).toBeVisible();
  });

  test("Continue with Google opens the role chooser, pre-fills the chosen role and creates a verified account without a password", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    await installApiMocks(page, { role: "guest", signupLog });
    await page.addInitScript(() => {
      window.google = {
        accounts: {
          id: {
            initialize: (config) => {
              window.__googleCallback = config.callback;
            },
            renderButton: (container) => {
              const button = document.createElement("div");
              button.setAttribute("role", "button");
              button.textContent = "Google";
              button.addEventListener("click", () =>
                window.__googleCallback({ credential: "google-token" }),
              );
              container.appendChild(button);
            },
            prompt: () => {},
          },
        },
      };
    });

    await page.goto("/signup");
    await page
      .getByRole("button", { name: /^continue with google$/i })
      .click();

    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByText(/continuing with google/i)).toBeVisible();
    await expect(page.getByText("greta.google@example.com")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^change google account$/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /how will you use germany assist/i,
      }),
    ).toBeVisible();

    // The pending ticket lives only in sessionStorage, never localStorage.
    const pendingStorage = await page.evaluate(() => ({
      googleIntent: sessionStorage.getItem("ga:google-signup:v1"),
      localGoogle: localStorage.getItem("ga:google-signup:v1"),
      localDump: JSON.stringify(localStorage),
    }));
    expect(JSON.parse(pendingStorage.googleIntent)).toMatchObject({
      signupTicket: "mock-google-signup-ticket",
      profile: { email: "greta.google@example.com" },
    });
    expect(pendingStorage.localGoogle).toBeNull();
    expect(pendingStorage.localDump).not.toContain("mock-google-signup-ticket");

    // The identity card can be dismissed before choosing a role.
    await page
      .getByRole("button", { name: /^change google account$/i })
      .click();
    await expect(page.getByText(/continuing with google/i)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^continue with google$/i }),
    ).toBeVisible();
    const afterChangeAccount = await page.evaluate(() => ({
      googleIntent: sessionStorage.getItem("ga:google-signup:v1"),
      localGoogle: localStorage.getItem("ga:google-signup:v1"),
    }));
    expect(afterChangeAccount.googleIntent).toBeNull();
    expect(afterChangeAccount.localGoogle).toBeNull();
    await page
      .getByRole("button", { name: /^continue with google$/i })
      .click();
    await expect(page.getByText("greta.google@example.com")).toBeVisible();

    // No session exists yet: a private route returns to the role chooser and
    // the pending ticket is never sent as a bearer token.
    const pendingAuthHeaders = [];
    const trackPendingHeaders = (request) => {
      const authorization = request.headers()["authorization"];
      if (authorization) pendingAuthHeaders.push(authorization);
    };
    page.on("request", trackPendingHeaders);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/signup$/);
    page.off("request", trackPendingHeaders);
    await expect(page.getByText(/continuing with google/i)).toBeVisible();
    expect(pendingAuthHeaders).toEqual([]);

    await page.locator('main a[href="/signup/client"]').click();
    await expect(page).toHaveURL(/\/signup\/client$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /create your client account/i }),
    ).toBeVisible();
    await expect(page.getByText(/google account connected/i)).toBeVisible();
    await expect(page.getByLabel(/^email/i)).toHaveValue(
      "greta.google@example.com",
    );
    await expect(page.getByLabel(/^email/i)).toHaveAttribute("readonly", "");
    await expect(page.getByText(/email from your google account/i)).toBeVisible();
    await expect(page.getByLabel(/^first name/i)).toHaveValue("Greta");
    await expect(page.getByLabel(/^last name/i)).toHaveValue("Google");
    await expect(page.getByLabel(/^password/i)).toHaveCount(0);
    await expect(
      page.getByText(/you'll sign in with google\. no password is needed\./i),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^use email and password instead$/i }),
    ).toBeVisible();

    await chooseCountry(page, /^nationality/i, "Germany");
    await chooseCountry(page, /^country of residence/i, "Germany");
    await page
      .getByRole("textbox", { name: /^phone number/i })
      .fill("+4915112345678");
    const draftWithGoogle = await page.evaluate(() =>
      sessionStorage.getItem("ga:signup-draft:v1"),
    );
    expect(draftWithGoogle).toContain("greta.google@example.com");
    expect(draftWithGoogle).not.toContain("googleSignupTicket");
    expect(draftWithGoogle).not.toContain("mock-google-signup-ticket");
    await acceptRequiredCheckboxes(page);
    await submitAccount(page);

    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /check your email/i }),
    ).toHaveCount(0);
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/user/");
    expect(signupLog[0].raw).toContain("greta.google@example.com");
    expect(signupLog[0].raw).toContain('name="googleSignupTicket"');
    expect(signupLog[0].raw).toContain('name="termsAccepted"');
    expect(signupLog[0].raw).toContain('name="ageConfirmed"');
    expect(signupLog[0].raw).toContain('name="termsVersion"');
    expect(signupLog[0].raw).toContain('name="privacyVersion"');
    expect(signupLog[0].raw).not.toContain('name="password"');
    const clearedStorage = await page.evaluate(() => ({
      googleIntent: sessionStorage.getItem("ga:google-signup:v1"),
      draft: sessionStorage.getItem("ga:signup-draft:v1"),
      localGoogle: localStorage.getItem("ga:google-signup:v1"),
      localDump: JSON.stringify(localStorage),
    }));
    expect(clearedStorage.googleIntent).toBeNull();
    expect(clearedStorage.draft).toBeNull();
    expect(clearedStorage.localGoogle).toBeNull();
    expect(clearedStorage.localDump).not.toContain("mock-google-signup-ticket");
  });

  test("Google signup role form lets the user switch back to email and password", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.addInitScript(() => {
      window.google = {
        accounts: {
          id: {
            initialize: (config) => {
              window.__googleCallback = config.callback;
            },
            renderButton: (container) => {
              const button = document.createElement("div");
              button.setAttribute("role", "button");
              button.textContent = "Google";
              button.addEventListener("click", () =>
                window.__googleCallback({ credential: "google-token" }),
              );
              container.appendChild(button);
            },
            prompt: () => {},
          },
        },
      };
    });

    await page.goto("/signup");
    await page
      .getByRole("button", { name: /^continue with google$/i })
      .click();
    await page.locator('main a[href="/signup/client"]').click();
    await expect(page).toHaveURL(/\/signup\/client$/);
    await expect(page.getByLabel(/^password/i)).toHaveCount(0);

    await page
      .getByRole("button", { name: /^use email and password instead$/i })
      .click();
    await expect(page.getByText(/google account connected/i)).toHaveCount(0);
    await expect(page.getByLabel(/^password/i)).toBeVisible();
    await expect(page.getByLabel(/^email/i)).toHaveValue(
      "greta.google@example.com",
    );
    await expect(page.getByLabel(/^email/i)).not.toHaveAttribute("readonly", "");
    expect(
      await page.evaluate(() =>
        sessionStorage.getItem("ga:google-signup:v1"),
      ),
    ).toBeNull();
  });

  test("Google signup still requires Terms and 18+ confirmation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    await installApiMocks(page, { role: "guest", signupLog });
    await page.addInitScript(() => {
      window.google = {
        accounts: {
          id: {
            initialize: (config) => {
              window.__googleCallback = config.callback;
            },
            renderButton: (container) => {
              const button = document.createElement("div");
              button.setAttribute("role", "button");
              button.textContent = "Google";
              button.addEventListener("click", () =>
                window.__googleCallback({ credential: "google-token" }),
              );
              container.appendChild(button);
            },
            prompt: () => {},
          },
        },
      };
    });

    await page.goto("/signup");
    await page
      .getByRole("button", { name: /^continue with google$/i })
      .click();
    await page.locator('main a[href="/signup/client"]').click();
    await expect(page).toHaveURL(/\/signup\/client$/);
    await chooseCountry(page, /^nationality/i, "Germany");
    await chooseCountry(page, /^country of residence/i, "Germany");
    await page
      .getByRole("textbox", { name: /^phone number/i })
      .fill("+4915112345678");
    await submitAccount(page);

    await expect(page).toHaveURL(/\/signup\/client$/);
    await expect(
      page.getByText(/you must agree to the terms of service/i),
    ).toBeVisible();
    await expect(
      page.getByText(/you must confirm that you are 18 or older/i),
    ).toBeVisible();
    expect(signupLog).toHaveLength(0);
  });

  test("an expired Google signup ticket shows the real error and creates no session", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    await installApiMocks(page, {
      role: "guest",
      signupLog,
      signupError: "Google sign-up expired. Continue with Google again.",
      signupErrorStatus: 401,
    });
    await page.addInitScript(() => {
      window.google = {
        accounts: {
          id: {
            initialize: (config) => {
              window.__googleCallback = config.callback;
            },
            renderButton: (container) => {
              const button = document.createElement("div");
              button.setAttribute("role", "button");
              button.textContent = "Google";
              button.addEventListener("click", () =>
                window.__googleCallback({ credential: "google-token" }),
              );
              container.appendChild(button);
            },
            prompt: () => {},
          },
        },
      };
    });

    await page.goto("/signup");
    await page
      .getByRole("button", { name: /^continue with google$/i })
      .click();
    await page.locator('main a[href="/signup/client"]').click();
    await expect(page).toHaveURL(/\/signup\/client$/);
    await chooseCountry(page, /^nationality/i, "Germany");
    await chooseCountry(page, /^country of residence/i, "Germany");
    await page
      .getByRole("textbox", { name: /^phone number/i })
      .fill("+4915112345678");
    await acceptRequiredCheckboxes(page);
    await submitAccount(page);

    await expect(page).toHaveURL(/\/signup\/client$/);
    const errorAlert = page
      .getByRole("alert")
      .filter({ hasText: /google sign-up expired/i });
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText(
      /continue with google again/i,
    );
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].raw).toContain('name="googleSignupTicket"');
    expect(
      await page.evaluate(() =>
        sessionStorage.getItem("ga:session-hint"),
      ),
    ).toBeNull();

    // Still no session: a private route returns to the role chooser.
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/signup$/);
  });

  test("Continue with Google can create a freelancer account after choosing that role", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const signupLog = [];
    const options = { role: "guest", signupLog };
    await installApiMocks(page, options);
    await page.addInitScript(() => {
      window.google = {
        accounts: {
          id: {
            initialize: (config) => {
              window.__googleCallback = config.callback;
            },
            renderButton: (container) => {
              const button = document.createElement("div");
              button.setAttribute("role", "button");
              button.textContent = "Google";
              button.addEventListener("click", () =>
                window.__googleCallback({ credential: "google-token" }),
              );
              container.appendChild(button);
            },
            prompt: () => {},
          },
        },
      };
    });

    await page.goto("/signup");
    await page
      .getByRole("button", { name: /^continue with google$/i })
      .click();
    await page.locator('main a[href="/signup/freelancer"]').click();
    await expect(page).toHaveURL(/\/signup\/freelancer$/);
    await expect(page.getByText(/google account connected/i)).toBeVisible();
    await expect(page.getByLabel(/^password/i)).toHaveCount(0);

    await chooseCountry(page, /^nationality/i, "Germany");
    await chooseCountry(page, /^country of residence/i, "Germany");
    await page
      .getByRole("textbox", { name: /^phone number/i })
      .fill("+4915112345678");
    await acceptRequiredCheckboxes(page);
    await submitAccount(page);

    await expect(page).toHaveURL(/\/dashboard$/);
    expect(signupLog).toHaveLength(1);
    expect(signupLog[0].path).toBe("/serviceProvider/freelancer/signup");
    expect(signupLog[0].raw).toContain('name="googleSignupTicket"');
    expect(signupLog[0].raw).toContain('name="termsAccepted"');
    expect(signupLog[0].raw).toContain('name="ageConfirmed"');
    expect(signupLog[0].raw).not.toContain('name="password"');
  });

  test("client copy shows role-specific truthful trust items", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installApiMocks(page, { role: "guest" });
    await page.goto("/signup/client");
    const sidebar = page.locator("#signup-progress");
    await expect(sidebar).toContainText(
      "Payment is protected until delivery is confirmed",
    );
    await expect(sidebar).toContainText("Reviewed specialist credentials");
    await expect(sidebar).toContainText("Free to join");
    await expect(sidebar).not.toContainText("Free individual registration");
    await expect(sidebar).not.toContainText(
      "Business registration required to publish",
    );
    await expect(sidebar).not.toContainText("20% platform fee");
    await expectBannedCopyAbsent(page);
  });

  test("Arabic RTL mobile keeps the closed drawer hidden, opens it on screen and fits 320/390", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "guest" });
    await page.addInitScript(() => {
      window.localStorage.setItem("ga_language", "ar");
      window.localStorage.setItem("ga_theme", "dark");
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/signup/company");

    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const aside = page.locator("#signup-progress");
    expect(await aside.evaluate((el) => getComputedStyle(el).visibility)).toBe(
      "hidden",
    );
    const hiddenBox = await aside.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: rect.width };
    });
    expect(hiddenBox.right <= 0 || hiddenBox.left >= 390).toBe(true);
    await expect(page.getByText(/الخطوة 1 من 3: بيانات الحساب/i)).toBeVisible();
    await expect(page.getByText(/التسجيل باسم شركة أو مؤسسة/i)).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectReadableText(page);
    await expectOneH1(page);

    const toggle = page.locator('button[aria-controls="signup-progress"]');
    await toggle.click();
    await expect(aside).not.toHaveAttribute("aria-hidden", "true");
    await expect
      .poll(async () => {
        const box = await aside.boundingBox();
        return box ? Math.round(box.x + box.width) : 9999;
      })
      .toBeLessThanOrEqual(391);
    const openBox = await aside.boundingBox();
    expect(openBox.x).toBeGreaterThanOrEqual(0);
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(aside).toHaveAttribute("aria-hidden", "true");

    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/signup");
    await expectOneH1(page);
    await expectNoHorizontalScroll(page);
    await expectReadableText(page);
    await page.goto("/signup/company");
    await expectOneH1(page);
    await expectNoHorizontalScroll(page);
    await expectReadableText(page);
  });

  test("mobile verify step fits 390px in Arabic dark mode with readable text and 44px targets", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/signup/freelancer");
    await fillAccountForm(page, { email: "frida@example.com" });
    await submitAccount(page);
    await expect(page).toHaveURL(/\/signup\/freelancer\?step=verify$/);
    await page.evaluate(() => {
      window.localStorage.setItem("ga_language", "ar");
      window.localStorage.setItem("ga_theme", "dark");
    });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveURL(/\/signup\/freelancer\?step=verify$/);
    await expectOneH1(page);
    await expectNoHorizontalScroll(page);
    await expectReadableText(page);
    await expectTargetFloor(page);
    await expectBannedCopyAbsent(page);
  });
});
