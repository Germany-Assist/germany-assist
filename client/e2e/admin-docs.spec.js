import { test, expect } from "@playwright/test";
import {
  installApiMocks,
  expectNoHorizontalScroll,
} from "./support/mocks.js";

const README = `# Platform guide

Everything a super admin needs to run Germany Assist.

## Money

Payments settle to the platform balance and providers are paid manually.

| Step | Owner |
| --- | --- |
| Accept order | Provider |
| Confirm delivery | Client |

\`\`\`bash
npm run test:e2e
\`\`\`
`;

test.describe("platform documentation", () => {
  test("super admin can read the rendered README", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.route("**/api/docs/readme", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          content: README,
          updatedAt: "2026-12-09T12:00:00.000Z",
          filename: "readme.md",
        }),
      }),
    );

    await page.goto("/dashboard/documentation");

    await expect(
      page.getByRole("heading", { level: 1, name: /platform guide/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: /money/i }),
    ).toBeVisible();
    const width = page.viewportSize()?.width || 1280;
    if (width >= 1280) {
      await expect(
        page.getByRole("navigation", { name: /on this page/i }),
      ).toBeVisible();
    }
    await expect(
      page.getByRole("button", { name: /download markdown/i }),
    ).toBeVisible();
    await expect(page.getByText(/accept order/i)).toBeVisible();
  });

  test("regular admins do not see the documentation entry", async ({ page }) => {
    await installApiMocks(page, { role: "admin" });
    await page.goto("/dashboard");

    await expect(
      page.getByRole("link", { name: /documentation/i }),
    ).toHaveCount(0);
  });

  test("documentation fits a 320px screen", async ({ page }) => {
    await installApiMocks(page, { role: "super_admin" });
    await page.route("**/api/docs/readme", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ content: README, updatedAt: null }),
      }),
    );
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/dashboard/documentation");
    await expect(
      page.getByRole("heading", { level: 1, name: /platform guide/i }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
