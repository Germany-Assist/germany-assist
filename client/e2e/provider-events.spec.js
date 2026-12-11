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

test("provider event registration deadline defaults to the day before", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /create event/i }).first().click();

  const eventDate = page.getByLabel(/^event date/i);
  const deadline = page.getByLabel(/^registration deadline/i);

  await eventDate.fill("2027-05-20");
  await expect(deadline).toHaveValue("2027-05-19");
  await expect(deadline).toHaveAttribute("max", "2027-05-19");

  // The provider can override the default with an earlier date.
  await deadline.fill("2027-05-01");
  await expect(deadline).toHaveValue("2027-05-01");

  // Moving the event date re-applies the day-before default.
  await eventDate.fill("2027-06-10");
  await expect(deadline).toHaveValue("2027-06-09");
  await expect(deadline).toHaveAttribute("max", "2027-06-09");
});

test("provider event deadline cannot be on or after the event date", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });

  let posted = false;
  await page.route("**/api/events/provider", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    posted = true;
    await route.fallback();
  });

  await page.goto("/dashboard/events");
  await page.getByRole("button", { name: /create event/i }).first().click();

  await page.getByLabel(/^title/i).fill("Student visa clinic");
  await page.getByLabel(/^description/i).fill(DESCRIPTION);
  await page.getByLabel(/^event date/i).fill("2027-05-20");
  await page.getByLabel(/^registration deadline/i).fill("2027-05-20");
  await page.getByLabel(/^capacity/i).fill("40");
  await page
    .getByLabel(/^join link/i)
    .fill("https://meet.google.com/abc-defg-hij");

  await page.getByRole("button", { name: /publish event/i }).click();

  await expect(
    page.getByText(
      /registration deadline must be earlier than the event date/i,
    ),
  ).toBeVisible();
  expect(posted).toBe(false);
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

  await page.getByRole("button", { name: /publish event/i }).click();

  await expect(page.getByText("Join link is required").first()).toBeVisible();
});
