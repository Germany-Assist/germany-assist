import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

async function openProviderThread(page) {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/messages");
  await page.locator("button.ga-row").first().click();
  await expect(
    page.getByRole("button", { name: /start a voice call/i }),
  ).toBeVisible();
}

async function openClientThread(page) {
  await installApiMocks(page, { role: "client" });
  await page.goto("/dashboard/messages");
  await page.getByRole("button", { name: /pia provider/i }).first().click();
  await expect(
    page.getByRole("button", { name: /start a voice call/i }),
  ).toBeVisible();
}

test("provider: the call screen opens immediately when the call button is pressed", async ({
  page,
}) => {
  await openProviderThread(page);

  await page.getByRole("button", { name: /start a voice call/i }).click();

  const dialog = page.getByRole("dialog", { name: /voice call/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/carla client/i)).toBeVisible();
  await expect(dialog.getByText(/calling…/i)).toBeVisible();
  await expect(dialog.getByText(/recording is optional/i)).toBeVisible();
  await expect(
    dialog.getByRole("switch", { name: /allow recording this call/i }),
  ).toBeVisible();

  await dialog.getByRole("button", { name: /cancel call/i }).click();
  await expect(dialog).toBeHidden();
});

test("client: the legacy message centre also opens the call screen", async ({
  page,
}) => {
  await openClientThread(page);

  await page.getByRole("button", { name: /start a voice call/i }).click();

  const dialog = page.getByRole("dialog", { name: /voice call/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/pia provider/i)).toBeVisible();
  await expect(dialog.getByText(/calling…/i)).toBeVisible();

  await dialog.getByRole("button", { name: /cancel call/i }).click();
  await expect(dialog).toBeHidden();
});

test("a signalling failure is visible and offers a retry instead of doing nothing", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__GA_CALL_ACK_TIMEOUT_MS = 300;
  });
  await openProviderThread(page);

  await page.getByRole("button", { name: /start a voice call/i }).click();

  const dialog = page.getByRole("dialog", { name: /voice call/i });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByText(/did not respond|call service/i),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /call again/i }),
  ).toBeVisible();

  await dialog.getByRole("button", { name: /close/i }).click();
  await expect(dialog).toBeHidden();
});

test("call history shows direction, duration, playback and call back", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider", callHistory: true });
  await page.goto("/dashboard/messages");
  await page.locator("button.ga-row").first().click();

  await expect(page.getByText(/incoming call/i).first()).toBeVisible();
  await expect(page.getByText("1:35").first()).toBeVisible();

  await page.getByRole("button", { name: /play recording/i }).first().click();
  await expect(page.locator("audio").first()).toBeVisible();

  await page.getByRole("button", { name: /call back/i }).first().click();
  const dialog = page.getByRole("dialog", { name: /voice call/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/calling…/i)).toBeVisible();
});
