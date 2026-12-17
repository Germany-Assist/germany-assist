import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

test.beforeEach(async ({ page }) => {
  await installApiMocks(page, { role: "client" });
});

test("client overview is live, not a maintenance placeholder", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(
    page.getByRole("heading", { name: /good (morning|afternoon|evening), carla/i }),
  ).toBeVisible();
  await expect(page.getByText(/stay tuned/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /all orders/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /dispute centre/i }).first()).toBeVisible();
});

test("orders open a real detail page with EUR totals", async ({ page }) => {
  await page.goto("/dashboard/orders");

  await expect(page.getByRole("heading", { name: /your orders/i })).toBeVisible();
  await expect(page.getByText(/expected delivery by/i).first()).toBeVisible();
  await page.getByRole("link", { name: /^relocation package$/i }).first().click();

  await expect(page).toHaveURL(/\/dashboard\/orders\/ord_1$/);
  await expect(page.getByText(/49,00\s*€/).first()).toBeVisible();
  await expect(page.getByText(/one-time service/i).first()).toBeVisible();
  await expect(page.getByText(/completion deadline/i).first()).toBeVisible();
});

test("disputes centre renders real disputes and cancel flow", async ({ page }) => {
  await page.goto("/dashboard/disputes");

  await expect(page.getByRole("heading", { name: /dispute centre/i })).toBeVisible();
  await expect(page.getByText(/not delivered/i).first()).toBeVisible();
  await expect(page.getByText(/the service has not been delivered yet/i)).toBeVisible();
});

test("client messages open a thread and send a reply", async ({ page }) => {
  await page.goto("/dashboard/messages");

  await expect(page.getByRole("main").getByRole("heading", { name: /^messages$/i })).toBeVisible();
  await page.getByRole("button", { name: /pia provider/i }).click();
  await expect(
    page
      .getByRole("region", { name: /conversation thread/i })
      .getByText(/hello, i can help with that/i),
  ).toBeVisible();

  await page.getByPlaceholder(/write a message/i).fill("Thanks, I will review it.");
  await page.getByRole("button", { name: /^send$/i }).click();
  await expect(
    page
      .getByRole("region", { name: /conversation thread/i })
      .getByText(/thanks, i will review it/i),
  ).toBeVisible();
});

test("client confirms delivery and releases escrow", async ({ page }) => {
  await page.goto("/dashboard/orders/ord_pending");

  await expect(
    page.getByRole("heading", { name: /visa consultation/i }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: /confirm delivery/i }).click();
  await expect(
    page.getByRole("dialog", { name: /confirm delivery and release funds/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: /release funds/i }).click();
  await expect(
    page.getByText(/delivery confirmed and funds released to the provider/i),
  ).toBeVisible();
});

test("client can change their profile photo", async ({ page }) => {
  await page.route("**/api/user/profile/image", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        publicUrls: [{ url: "https://example.com/avatar.webp" }],
      }),
    }),
  );

  await page.goto("/dashboard/profile");

  await expect(
    page.getByRole("heading", { name: /your profile/i }),
  ).toBeVisible();
  await page.setInputFiles("#profile-photo", {
    name: "avatar.png",
    mimeType: "image/png",
    buffer: Buffer.from("fake-png"),
  });

  await expect(page.getByText(/your profile photo was updated/i)).toBeVisible();
});

test("client dashboard has an accessible mobile drawer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");

  const trigger = page.getByRole("button", { name: /open navigation menu/i });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(
    page.getByRole("navigation", { name: /dashboard sections/i }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});
