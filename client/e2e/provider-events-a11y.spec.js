import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";
import { auditProviderPage } from "./support/providerAudit.js";

const json = (route, body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

test("events hides zero-only stat walls and keeps one filter row", async ({ page }) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/events/provider/mine**", (route) =>
    json(route, {
      data: [
        {
          id: "evt_1",
          title: "Upcoming clinic",
          description: "A short clinic description.",
          eventDate: "2027-01-20",
          startTime: "18:00",
          timezone: "Europe/Berlin",
          status: "active",
          isRecorded: true,
          registeredCount: 3,
          capacity: 20,
          registrationOpen: true,
          hostName: "Pia Provider",
          canManage: false,
        },
      ],
      stats: {
        active: 0, completed: 0, totalRegistrations: 0,
        own: { active: 0, completed: 0, totalRegistrations: 0 },
        platform: { active: 0, completed: 0, totalRegistrations: 0 },
      },
      meta: { page: 1, totalPages: 1, total: 1, counts: { all: 1, active: 1, completed: 0, cancelled: 0, archived: 0 } },
    }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await auditProviderPage(page, "/dashboard/events", { heading: /^events$/i });
  await expect(page.getByText(/^Your events$/i).first()).toBeVisible();
  await expect(page.getByText(/^Platform events$/i)).toHaveCount(0);
  await expect(page.getByText(/^Your active events$/i)).toHaveCount(0);
  await expect(page.getByRole("search", { name: /filter events/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^past sessions$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^my events$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^platform$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^register for this event$/i })).toBeVisible();
});
