import { Buffer } from "node:buffer";
import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const parseMultipartFields = (body = "") => {
  const fields = {};
  const pattern = /name="([^"]+)"\r?\n\r?\n([\s\S]*?)\r?\n--/g;
  let match;
  while ((match = pattern.exec(body)) !== null) {
    fields[match[1]] = match[2];
  }
  return fields;
};

async function mockProviderCreationPrerequisites(page) {
  await page.route("**/api/meta**", (route) =>
    json(route, {
      categories: [
        {
          id: "cat_relocation",
          title: "relocation",
          label: "Relocation",
          subcategories: [
            {
              id: "sub_relocation",
              title: "relocation-coaching",
              label: "Relocation coaching",
            },
          ],
        },
      ],
      serviceProviderTypes: ["freelancer", "company"],
    }),
  );
  await page.route("**/api/verification-requests/provider/profile", (route) =>
    json(route, {
      success: true,
      data: [
        {
          id: "req_category_1",
          type: "category",
          status: "approved",
          relatedId: "cat_relocation",
        },
      ],
    }),
  );
}

async function fillOneTimeServiceWizard(page) {
  // Reproduce the provider who tapped Course first and then switched to
  // Service: the leftover blank cohort must not leak into the request.
  await page.getByRole("button", { name: /^course/i }).first().click();
  await page.getByRole("button", { name: /^service/i }).first().click();
  await page.getByRole("button", { name: /^continue/i }).first().click();

  await expect(page.getByText(/session calendar/i)).toHaveCount(0);
  await expect(page.getByPlaceholder(/meet\.example\.com/i)).toHaveCount(0);

  await page
    .locator('input[type="file"][accept="image/*"]')
    .first()
    .setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z8ZkAAAAASUVORK5CYII=",
        "base64",
      ),
    });

  await expect(page.locator("aside img").first()).toHaveAttribute(
    "src",
    /^blob:/,
  );
  await expect(page.getByText(/global pause limit/i)).toHaveCount(0);
  await expect(page.locator("#service-pause-limit")).toHaveCount(0);

  await page.locator("#listing-title").fill("Relocation kickoff call");
  await page.getByRole("button", { name: /^category$/i }).click();
  await page.getByRole("button", { name: /^relocation$/i }).click();
  await page.getByRole("button", { name: /^subcategory$/i }).click();
  await page
    .getByRole("button", { name: /^relocation coaching$/i })
    .click();
  await page.getByRole("button", { name: /^online$/i }).click();

  await page.getByPlaceholder(/variant name/i).fill("Standard call");
  await page.locator('input[type="number"][placeholder="€ 0"]').first().fill("89");
  await page.getByPlaceholder(/e\.g\. 3/i).fill("3");

  await expect(
    page.getByText(/germany assist commission: 20%/i).first(),
  ).toBeVisible();
  await expect(page.getByText(/you receive .*71,20/i).first()).toBeVisible();

  await page
    .locator("#listing-description")
    .fill(
      "A focused relocation kickoff call with a written action plan, checklist and follow-up resources for your move to Germany.",
    );
  await page.getByRole("button", { name: /continue to review/i }).click();
  await expect(
    page.getByRole("heading", { name: /review your listing/i }),
  ).toBeVisible();
}

test("provider creates a one-time service end to end without stray cohort errors", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await mockProviderCreationPrerequisites(page);

  const fields = {};
  await page.route("**/api/service/provider", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const body =
      route.request().postDataBuffer()?.toString("utf8") ||
      route.request().postData() ||
      "";
    Object.assign(fields, parseMultipartFields(body));
    return json(
      route,
      {
        message: "successfully created service",
        data: { id: "srv_created_1" },
      },
      201,
    );
  });

  await page.goto("/dashboard/services/new");
  await fillOneTimeServiceWizard(page);

  await expect(page.getByText(/relocation kickoff call/i).first()).toBeVisible();
  await expect(page.getByText(/€89/).first()).toBeVisible();
  await expect(page.getByText(/platform commission/i).first()).toBeVisible();
  await expect(page.getByText(/20% — you receive/i).first()).toBeVisible();
  await expect(page.getByText(/^session calendar$/i)).toHaveCount(0);
  await expect(page.getByText(/^meeting link$/i)).toHaveCount(0);

  await page.getByRole("button", { name: /request publish/i }).click();

  await expect(
    page.getByRole("heading", { name: /under review/i }),
  ).toBeVisible();

  expect(fields.type).toBe("oneTime");
  expect(fields.status).toBe("review");
  expect(fields.subcategoryId).toBe("sub_relocation");
  expect(fields.meetingLink).toBeUndefined();
  expect(fields.sessions).toBeUndefined();
  expect(JSON.parse(fields.timelines)).toEqual([]);
  const variants = JSON.parse(fields.variants);
  expect(variants).toHaveLength(1);
  expect(variants[0].label).toBe("Standard call");
  expect(Number(variants[0].price)).toBe(89);
  expect(Number(variants[0].deliveryTime)).toBe(3);
});

test("provider wizard blocks continue on missing or duplicate package names", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await mockProviderCreationPrerequisites(page);

  await page.goto("/dashboard/services/new");
  await page.getByRole("button", { name: /^service/i }).first().click();
  await page.getByRole("button", { name: /^continue/i }).first().click();

  await page
    .locator('input[type="file"][accept="image/*"]')
    .first()
    .setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z8ZkAAAAASUVORK5CYII=",
        "base64",
      ),
    });

  await page.locator("#listing-title").fill("Relocation kickoff call");
  await page.getByRole("button", { name: /^category$/i }).click();
  await page.getByRole("button", { name: /^relocation$/i }).click();
  await page.getByRole("button", { name: /^subcategory$/i }).click();
  await page
    .getByRole("button", { name: /^relocation coaching$/i })
    .click();
  await page.getByRole("button", { name: /^online$/i }).click();

  const variantNames = page.getByPlaceholder(/variant name/i);
  const firstVariantName = variantNames.first();
  await expect(firstVariantName).toHaveAttribute("aria-required", "true");
  await expect(page.locator('label[for="variant-label-0"]')).toContainText("*");

  const priceInputs = page.locator('input[type="number"][placeholder="€ 0"]');
  const deadlineInputs = page.getByPlaceholder(/e\.g\. 3/i);
  await priceInputs.first().fill("89");
  await deadlineInputs.first().fill("3");
  await page
    .locator("#listing-description")
    .fill(
      "A focused relocation kickoff call with a written action plan, checklist and follow-up resources for your move to Germany.",
    );

  await page.getByRole("button", { name: /continue to review/i }).click();
  await expect(
    page.getByRole("heading", { name: /review your listing/i }),
  ).toHaveCount(0);
  await expect(page.getByText(/package name is required/i)).toBeVisible();
  await expect(firstVariantName).toHaveAttribute("aria-invalid", "true");
  await expect(firstVariantName).toHaveAttribute(
    "aria-describedby",
    "variant-label-0-error",
  );
  await expect(page.locator("#variant-label-0-error")).toHaveText(
    /package name is required/i,
  );
  await expect(
    page.getByRole("alert").filter({ hasText: /fix the highlighted fields/i }),
  ).toBeVisible();

  await page.getByRole("button", { name: /add variant/i }).click();
  await expect(variantNames).toHaveCount(2);
  await firstVariantName.fill("Basic");
  await variantNames.nth(1).fill(" basic ");
  await priceInputs.nth(1).fill("99");
  await deadlineInputs.nth(1).fill("2");

  await page.getByRole("button", { name: /continue to review/i }).click();
  await expect(
    page.getByRole("heading", { name: /review your listing/i }),
  ).toHaveCount(0);
  await expect(
    page.getByText(/package names must be unique within the service/i),
  ).toBeVisible();
  await expect(variantNames.nth(1)).toHaveAttribute("aria-invalid", "true");
  await expect(variantNames.nth(1)).toHaveAttribute(
    "aria-describedby",
    "variant-label-1-error",
  );
  await expect(page.locator("#variant-label-1-error")).toHaveText(
    /package names must be unique within the service/i,
  );
  await expect(firstVariantName).not.toHaveAttribute("aria-invalid", "true");

  await variantNames.nth(1).fill("Premium");
  await expect(
    page.getByText(/package names must be unique within the service/i),
  ).toHaveCount(0);
  await expect(variantNames.nth(1)).not.toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await page.getByRole("button", { name: /continue to review/i }).click();
  await expect(
    page.getByRole("heading", { name: /review your listing/i }),
  ).toBeVisible();
});

test("new service wizard keeps the page h1 dominant and one card frame level", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await mockProviderCreationPrerequisites(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/services/new");

  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByText(/listing type/i).first()).toBeVisible();
  await expect(page.getByText(/creating new service/i).first()).toBeVisible();
  await expect(page.getByText(/live preview/i).first()).toBeVisible();

  const metrics = await page.evaluate(() => {
    const h1 = document.querySelector("h1");
    const h2 = document.querySelector("h2");
    const h1Size = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
    const h2Size = h2 ? parseFloat(getComputedStyle(h2).fontSize) : 0;
    const isFrame = (el) => {
      const style = getComputedStyle(el);
      const width = parseFloat(style.borderTopWidth) || 0;
      return (
        width > 0 &&
        style.borderTopStyle !== "none" &&
        el.getBoundingClientRect().width > 280
      );
    };
    let frames = 0;
    let node = h2?.parentElement || null;
    while (node) {
      if (isFrame(node)) frames += 1;
      node = node.parentElement;
    }
    const mains = [...document.querySelectorAll("main")];
    const scope = mains[mains.length - 1] || document.body;
    const shortTargets = [
      ...scope.querySelectorAll("button, a[href], select, summary"),
    ]
      .filter((el) => {
        if (el.closest("[hidden]") || el.closest("[aria-hidden='true']")) {
          return false;
        }
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })
      .map((el) => ({
        label: (el.getAttribute("aria-label") || el.innerText || "")
          .trim()
          .slice(0, 40),
        height: Math.round(el.getBoundingClientRect().height),
      }))
      .filter((item) => item.height < 43.5);
    return { h1Size, h2Size, frames, shortTargets };
  });

  expect(metrics.h1Size).toBeGreaterThanOrEqual(metrics.h2Size);
  expect(metrics.frames).toBeLessThanOrEqual(1);
  expect(metrics.shortTargets).toEqual([]);

  // Step 2 keeps the same hierarchy and flattened frame level.
  await page.getByRole("button", { name: /^service/i }).first().click();
  await page.getByRole("button", { name: /^continue/i }).first().click();
  await expect(page.locator("#listing-title")).toBeVisible();
  const stepTwo = await page.evaluate(() => {
    const h1Size = parseFloat(
      getComputedStyle(document.querySelector("h1")).fontSize,
    );
    const h2Size = parseFloat(
      getComputedStyle(document.querySelector("h2")).fontSize,
    );
    return { h1Size, h2Size };
  });
  expect(stepTwo.h1Size).toBeGreaterThanOrEqual(stepTwo.h2Size);
});

test("new service wizard fits 320px on the first two steps", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await mockProviderCreationPrerequisites(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/dashboard/services/new");

  const overflow = () =>
    page.evaluate(() => {
      const root = document.documentElement;
      return (
        Math.max(root.scrollWidth, document.body.scrollWidth) -
        window.innerWidth
      );
    });

  await expect(page.locator("h1").first()).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: /^service/i }).first().click();
  await page.getByRole("button", { name: /^continue/i }).first().click();
  await expect(page.locator("#listing-title")).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(1);
});

test("service validation errors show inline on review instead of a System Error dialog", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await mockProviderCreationPrerequisites(page);

  await page.route("**/api/service/provider", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return json(
      route,
      {
        success: false,
        message: {
          errors: [
            {
              type: "field",
              location: "body",
              path: "variants[0].price",
              value: "0",
              msg: "Package price must be at least 1",
            },
          ],
        },
      },
      422,
    );
  });

  await page.goto("/dashboard/services/new");
  await fillOneTimeServiceWizard(page);

  await page.getByRole("button", { name: /request publish/i }).click();

  const alert = page.getByRole("alert");
  await expect(alert).toBeVisible();
  await expect(
    alert.getByText(/we couldn't save your service/i),
  ).toBeVisible();
  await expect(alert.getByText(/package price must be at least 1/i)).toBeVisible();
  await expect(page.getByText(/system error/i)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Going back to fix the issue clears the stale error banner.
  await page.getByRole("button", { name: /^back$/i }).click();
  await page.locator("#listing-title").fill("Relocation kickoff call updated");
  await page.getByRole("button", { name: /continue to review/i }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
