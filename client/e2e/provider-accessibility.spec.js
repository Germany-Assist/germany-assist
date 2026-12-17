import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

test("dashboard tooltip opens by tap/click and closes on Escape and outside interaction", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard");

  const trigger = page.getByRole("button", {
    name: /what appears in action needed/i,
  });
  const tooltip = page.locator("#ga-action-needed-tip");
  await expect(tooltip).toBeHidden();

  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText(/waiting for your acceptance/i);

  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  await trigger.click();
  await expect(tooltip).toBeVisible();
  await page.getByRole("heading", { level: 1 }).first().click();
  await expect(tooltip).toBeHidden();
});

test("provider dashboard card titles use heading semantics", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard");

  await expect(
    page.getByRole("heading", { level: 2, name: /action needed/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: /your services/i }).first(),
  ).toBeVisible();
});

test("provider pages do not nest interactive controls inside links", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  for (const path of [
    "/dashboard",
    "/dashboard/orders",
    "/dashboard/services",
    "/dashboard/finance",
    "/dashboard/events",
    "/dashboard/profile",
    "/dashboard/settings",
  ]) {
    await page.goto(path);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.querySelectorAll(
              "a button, a a[href], button a[href]",
            ).length,
        ),
      )
      .toBe(0);
  }
});

test("status tabs collapse to a labelled select on narrow screens", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/orders");
  await expect(page.locator("h1").first()).toBeVisible();

  const statusSelect = page.locator(
    '.ga-portal-content select:has(option[value="needs_action"])',
  );
  await expect(statusSelect).toBeVisible();
  await expect(statusSelect).toHaveAttribute(
    "aria-label",
    /search orders|filter orders/i,
  );
  await expect(page.locator(".ga-status-tabs")).toHaveCount(0);
  const box = await statusSelect.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(43.5);
  await statusSelect.focus();
  const focusRing = await statusSelect.evaluate((el) => {
    const style = getComputedStyle(el);
    return { shadow: style.boxShadow, outline: style.outlineStyle };
  });
  expect(
    focusRing.shadow !== "none" || focusRing.outline !== "none",
  ).toBe(true);

  await statusSelect.selectOption("in_progress");
  await expect(statusSelect).toHaveValue("in_progress");

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dashboard/orders");
  await expect(page.locator(".ga-status-tabs .ga-tab").first()).toBeVisible();
  await expect(
    page.locator('.ga-portal-content select:has(option[value="needs_action"])'),
  ).toHaveCount(0);
});

test("delivery dialog cannot be dismissed while submission is pending", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  let closeRequested = false;
  await page.route("**/api/order/serviceProvider/close/ord_1", async (route) => {
    closeRequested = true;
    await gate;
    return json(route, { success: true });
  });

  await page.goto("/dashboard/orders/ord_1");
  await page.getByRole("button", { name: /deliver order/i }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /confirm delivery/i }).click();
  await expect.poll(() => closeRequested).toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /close dialog/i }),
  ).toBeDisabled();

  release();
  await expect(dialog).toBeHidden();
});
