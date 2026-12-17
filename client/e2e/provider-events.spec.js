import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

const DESCRIPTION =
  "A complete walkthrough of the student visa process, the required documents and the most common rejection reasons. Bring your questions for the live Q&A at the end.";

test("provider event form omits untouched optional fields", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });

  let payload = null;
  await page.route("**/api/events/provider", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    payload = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ id: "evt_new", ...payload, status: "active" }),
    });
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /create event/i }).first().click();

  await page.getByLabel(/^title/i).fill("Student visa clinic");
  await page.getByLabel(/^description/i).fill(DESCRIPTION);
  await page.getByLabel(/^event date/i).fill("2027-05-20");
  await page.getByLabel(/^registration deadline/i).fill("2027-05-18");
  await page.getByLabel(/^capacity/i).fill("40");
  await page
    .getByLabel(/^join link/i)
    .fill("https://meet.google.com/abc-defg-hij");

  await page.getByRole("button", { name: /publish event/i }).click();

  await expect.poll(() => payload).not.toBeNull();
  expect(payload.title).toBe("Student visa clinic");
  expect(payload.eventLink).toBe("https://meet.google.com/abc-defg-hij");
  expect(payload.capacity).toBe(40);
  // Optional inputs left blank must not be serialised as empty strings.
  expect(payload.thumbnail).toBeUndefined();
  expect(payload.notes).toBeUndefined();
  expect(payload.recordingUrl).toBeUndefined();
});

test("provider event form uploads an image instead of asking for a thumbnail URL", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });

  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
    "base64",
  );
  await page.route("**/events/uploaded-cover.webp", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: png }),
  );
  let uploadedFile = null;
  await page.route("**/api/events/thumbnail", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    uploadedFile = route.request().postData();
    return route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        url: "https://example.com/events/uploaded-cover.webp",
      }),
    });
  });
  let payload = null;
  await page.route("**/api/events/provider", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    payload = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ id: "evt_new", ...payload, status: "active" }),
    });
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /create event/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel(/thumbnail url/i)).toHaveCount(0);

  await dialog.getByLabel(/^event image/i).setInputFiles({
    name: "cover.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect.poll(() => uploadedFile).not.toBeNull();
  await expect(
    dialog.getByRole("img", { name: /event thumbnail preview/i }),
  ).toHaveAttribute(
    "src",
    "https://example.com/events/uploaded-cover.webp",
  );
  await expect(
    dialog.getByRole("button", { name: /replace image/i }),
  ).toBeVisible();

  await dialog.getByLabel(/^title/i).fill("Student visa clinic");
  await dialog.getByLabel(/^description/i).fill(DESCRIPTION);
  await dialog.getByLabel(/^event date/i).fill("2027-05-20");
  await dialog.getByLabel(/^registration deadline/i).fill("2027-05-18");
  await dialog.getByLabel(/^capacity/i).fill("40");
  await dialog
    .getByLabel(/^join link/i)
    .fill("https://meet.google.com/abc-defg-hij");
  await dialog.getByRole("button", { name: /publish event/i }).click();

  await expect.poll(() => payload).not.toBeNull();
  expect(payload.thumbnail).toBe(
    "https://example.com/events/uploaded-cover.webp",
  );
});

test("provider event form blocks end times that cross midnight", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /create event/i }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^title/i).fill("Late session");
  await dialog.getByLabel(/^description/i).fill(DESCRIPTION);
  await dialog.getByLabel(/^event date/i).fill("2027-05-20");
  await dialog.getByLabel(/^registration deadline/i).fill("2027-05-18");
  await dialog.getByLabel(/^start time/i).fill("23:30");
  await dialog.getByLabel(/^end time/i).fill("00:30");
  await dialog
    .getByLabel(/^join link/i)
    .fill("https://meet.google.com/abc-defg-hij");
  await dialog.getByRole("button", { name: /publish event/i }).click();
  await expect(
    dialog.getByText(/end time must be after the start time/i),
  ).toBeVisible();
});

test("provider event form shows the field message returned by the API", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });

  await page.route("**/api/events/provider", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await route.fulfill({
      status: 422,
      contentType: "application/json",
      body: JSON.stringify({
        success: false,
        message: {
          errors: [
            {
              type: "field",
              msg: "Join link is required",
              path: "eventLink",
              location: "body",
            },
          ],
        },
      }),
    });
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /create event/i }).first().click();

  await page.getByLabel(/^title/i).fill("Student visa clinic");
  await page.getByLabel(/^description/i).fill(DESCRIPTION);
  await page.getByLabel(/^event date/i).fill("2027-05-20");
  await page.getByLabel(/^registration deadline/i).fill("2027-05-18");
  await page
    .getByLabel(/^join link/i)
    .fill("https://meet.example.com/abc-defg-hij");

  await page.getByRole("button", { name: /publish event/i }).click();

  await expect(page.getByText("Join link is required").first()).toBeVisible();
});

test("provider create event modal fits the viewport and scrolls to the publish action", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/events");

  const pageTransform = await page
    .locator(".ga-page-enter")
    .first()
    .evaluate(async (element) => {
      await Promise.all(
        element.getAnimations().map((animation) => animation.finished),
      );
      return getComputedStyle(element).transform;
    });
  expect(pageTransform).toBe("none");

  await page.getByRole("button", { name: /create event/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  const layout = await dialog.evaluate((element) => {
    const overlay = element.parentElement;
    const rect = element.getBoundingClientRect();
    const overlayRect = overlay?.getBoundingClientRect();
    const hasScrollableBody = [element, ...element.querySelectorAll("*")].some(
      (node) => {
        const style = getComputedStyle(node);
        return (
          /(auto|scroll)/.test(style.overflowY) &&
          node.scrollHeight > node.clientHeight + 1
        );
      },
    );
    let ancestor = element.parentElement;
    let hasTransformedAncestor = false;
    while (ancestor) {
      if (getComputedStyle(ancestor).transform !== "none") {
        hasTransformedAncestor = true;
        break;
      }
      ancestor = ancestor.parentElement;
    }
    return {
      fitsViewport: rect.top >= 0 && rect.bottom <= window.innerHeight + 1,
      overlayFillsViewport:
        Boolean(overlayRect) &&
        Math.abs(overlayRect.height - window.innerHeight) <= 2,
      portaledToBody: overlay?.parentElement === document.body,
      hasScrollableBody,
      hasTransformedAncestor,
    };
  });

  expect(layout.fitsViewport).toBe(true);
  expect(layout.overlayFillsViewport).toBe(true);
  expect(layout.portaledToBody).toBe(true);
  expect(layout.hasScrollableBody).toBe(true);
  expect(layout.hasTransformedAncestor).toBe(false);

  const publish = dialog.getByRole("button", { name: /publish event/i });
  await publish.scrollIntoViewIfNeeded();
  await expect(publish).toBeInViewport();
});
