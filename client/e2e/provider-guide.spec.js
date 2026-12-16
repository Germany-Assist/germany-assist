import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

test.describe("provider guide", () => {
  test("provider reads the operations manual and filters it", async ({
    page,
  }) => {
    await installApiMocks(page, { role: "provider" });
    await page.goto("/dashboard/guide");

    await expect(
      page.getByRole("heading", { level: 1, name: /provider operations/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /publish and manage a service/i,
      }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: /guide sections/i })
        .or(page.getByRole("button", { name: /contents/i })),
    ).toBeVisible();

    await page.getByLabel(/search the guide/i).fill("dispute");

    await expect(
      page.getByRole("heading", { level: 2, name: /respond to a dispute/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /publish and manage a service/i,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByText(/still stuck/i),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /report a problem/i }).first(),
    ).toBeVisible();
  });

  test("guide covers every provider workspace page", async ({ page }) => {
    await installApiMocks(page, { role: "provider" });
    await page.goto("/dashboard/guide");

    for (const heading of [
      /getting started/i,
      /track notifications/i,
      /run a service workspace/i,
      /invite and manage your team/i,
      /browse past sessions/i,
      /report a problem/i,
    ]) {
      await expect(
        page.getByRole("heading", { level: 2, name: heading }),
      ).toBeVisible();
    }
  });

  test("guide fits a 320px screen", async ({ page }) => {
    await installApiMocks(page, { role: "provider" });
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/dashboard/guide");

    await expect(
      page.getByRole("heading", { level: 1, name: /provider operations/i }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
