import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

test("order detail uses literal payment protection copy and puts the primary action in the header", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/orders/ord_1", { heading: /order #ord_1/i });
  await expect(page.getByRole("heading", { name: /payment protection & delivery/i })).toBeVisible();
  await expect(
    page.getByText(/payment is protected until the client confirms delivery/i).first(),
  ).toBeVisible();
  await expect(page.getByText(/client contact details/i)).toBeVisible();
  await expect(page.getByText(/orders api/i)).toHaveCount(0);
  await expect(page.getByText(/delivery status:/i)).toHaveCount(0);

  const deliver = page.getByRole("button", { name: /deliver order/i });
  await expect(deliver).toHaveCount(1);
  await expect(deliver).toBeVisible();
  const summary = page.getByRole("heading", { name: /order summary/i });
  const deliverBox = await deliver.boundingBox();
  const summaryBox = await summary.boundingBox();
  expect(deliverBox?.y ?? Infinity).toBeLessThan(summaryBox?.y ?? Infinity);
  const messageClient = page.getByRole("link", { name: /message client/i });
  await expect(messageClient).toBeVisible();
  const messageBox = await messageClient.boundingBox();
  expect(deliverBox?.y ?? Infinity).toBeLessThan(messageBox?.y ?? Infinity);
  await expect(page.getByRole("button", { name: /^cancel order$/i })).toHaveCount(0);
});
