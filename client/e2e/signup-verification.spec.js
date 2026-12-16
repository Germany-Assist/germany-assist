import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

async function fillBasicInfo(page, { email, companyName } = {}) {
  await page.getByLabel(/^first name/i).fill("Frida");
  await page.getByLabel(/^last name/i).fill("Freelance");

  await page.getByLabel(/^nationality/i).click();
  await page.keyboard.type("Germany");
  await page.keyboard.press("Enter");

  await page.getByLabel(/^country of residence/i).click();
  await page.keyboard.type("Germany");
  await page.keyboard.press("Enter");

  await page.getByLabel(/^email address/i).fill(email);
  await page
    .getByRole("textbox", { name: /^phone number/i })
    .fill("+4915112345678");

  if (companyName) {
    await page.getByLabel(/^company name/i).fill(companyName);
  }

  await page.getByLabel(/^password/i).fill("Frida@2026");
  await page.getByLabel(/^confirm password/i).fill("Frida@2026");
  await page
    .locator('label:has(input[type="checkbox"])')
    .click({ position: { x: 20, y: 20 } });
  await expect(page.getByRole("checkbox")).toBeChecked();

  await page.getByRole("button", { name: /^continue\s*→$/i }).click();
  await page.getByRole("button", { name: /yes, add details/i }).click();
  // Profile → categories → verification (the document step).
  await page.getByRole("button", { name: /next step/i }).click();
  await page.getByRole("button", { name: /next step/i }).click();
}

test("freelancer sign-up hides business registration and documents are optional", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/signup/provider?subRole=freelancer");
  await fillBasicInfo(page, { email: "frida@example.com" });

  await expect(
    page.getByText(/documents are optional for freelancer accounts/i),
  ).toBeVisible();
  await expect(page.getByText("Business registration")).toHaveCount(0);
  await expect(
    page.getByText(/upload a clear scan or photo/i),
  ).toBeVisible();

  await page.getByRole("button", { name: /submit & continue/i }).click();

  await expect(
    page.getByRole("heading", { name: /verify your email/i }),
  ).toBeVisible();
});

test("company sign-up requires the business registration accreditation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "guest" });
  await page.goto("/signup/provider?subRole=company");
  await fillBasicInfo(page, {
    email: "company@example.com",
    companyName: "Example GmbH",
  });

  await expect(
    page.getByText("Business registration"),
  ).toBeVisible();
  await expect(
    page.getByText(/required for company accounts/i),
  ).toBeVisible();

  await page.getByRole("button", { name: /submit & continue/i }).click();

  await expect(
    page.getByText(/please upload your id document to submit/i),
  ).toBeVisible();
  await expect(
    page.getByText(/please upload your business registration document/i),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /verify your email/i }),
  ).toHaveCount(0);
});
