import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import {
  eventStartUtc,
  registrationDeadlineUtc,
  zonedDateTimeToUtc,
} from "../../src/modules/events/eventTime.util.js";
import eventEmailService from "../../src/modules/events/eventEmail.service.js";
import { buildEventIcs } from "../../src/modules/events/calendar.service.js";
import { runEventReminders } from "../../src/modules/events/eventReminder.service.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";
const ADMIN_PASSWORD = "Admin@2026";

const DESCRIPTIONS =
  "A complete walkthrough of the process, required documents and the most common questions answered live for attendees moving to Germany.";
const EVENT_DESCRIPTION =
  "A complete walkthrough of the student visa process, required documents and common rejection reasons. Bring your questions for the live Q&A.";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({
  email = `provider-${Date.now()}-${Math.random()}@e2e.test`,
  name = "Event Provider",
  role = "service_provider_root",
  relatedTo = null,
} = {}) {
  let provider = relatedTo;
  if (!provider) {
    provider = await db.ServiceProvider.create({
      name,
      about: "A provider used by the event tests.",
      description: "A provider used by the event tests.",
      phoneNumber: "+4915112345678",
      email,
      type: "company",
      isVerified: true,
    });
  }
  const user = await db.User.create(
    {
      firstName: role === "service_provider_rep" ? "Rita" : "Eva",
      lastName: "Provider",
      email,
      password: bcryptUtil.hashPassword(PROVIDER_PASSWORD),
      isVerified: true,
      UserRole: {
        role,
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );
  if (role === "service_provider_root") {
    await permissionServices.initPermissions(
      user.id,
      roleTemplates.service_provider_root,
    );
  }
  return {
    provider,
    user,
    token: tokenFor(user, {
      role,
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
}

async function createClient({
  email = `client-${Date.now()}-${Math.random()}@e2e.test`,
  firstName = "Carla",
  lastName = "Client",
} = {}) {
  const user = await db.User.create(
    {
      firstName,
      lastName,
      email,
      password: bcryptUtil.hashPassword(CLIENT_PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createAdmin({
  email = `admin-${Date.now()}-${Math.random()}@e2e.test`,
} = {}) {
  const user = await db.User.create(
    {
      firstName: "Ada",
      lastName: "Admin",
      email,
      password: bcryptUtil.hashPassword(ADMIN_PASSWORD),
      isVerified: true,
      UserRole: { role: "admin", relatedType: "admin", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  await permissionServices.initPermissions(user.id, roleTemplates.admin);
  return { user, token: tokenFor(user, { role: "admin" }) };
}

const validEvent = {
  title: "How to apply for a German student visa",
  description: EVENT_DESCRIPTION,
  eventDate: "2027-01-20",
  startTime: "18:00",
  endTime: "19:00",
  registrationDeadline: "2027-01-18",
  eventLink: "https://meet.example.com/secret-room",
  capacity: 100,
  timezone: "Europe/Berlin",
};

async function createProviderEvent(provider, overrides = {}) {
  const res = await request(app)
    .post("/api/events/provider")
    .set("Authorization", `Bearer ${provider.token}`)
    .send({ ...validEvent, ...overrides });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
}

async function createAdminEvent(admin, overrides = {}) {
  const res = await request(app)
    .post("/api/events/admin")
    .set("Authorization", `Bearer ${admin.token}`)
    .send({ ...validEvent, ...overrides });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
}

async function register(eventId, payload) {
  return request(app).post(`/api/events/${eventId}/register`).send(payload);
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: event schedule, timezone and recordings", () => {
  it("normalizes the platform host name and derives a default end time", async () => {
    const admin = await createAdmin();
    const event = await createAdminEvent(admin, { endTime: undefined });
    assert.equal(event.hostName, "Germany Assist");
    assert.equal(event.host.name, "Germany Assist");
    assert.equal(event.endTime, "19:00");
    const stored = await db.ProviderEvent.findByPk(
      hashIdUtil.hashIdDecode(event.id),
    );
    assert.equal(stored.endTime, null);
  });

  it("rejects invalid end times and invalid IANA timezones", async () => {
    const provider = await createProvider();

    const badEnd = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ ...validEvent, startTime: "18:00", endTime: "17:00" });
    assert.equal(badEnd.status, 422);
    const endErrors = badEnd.body?.message?.errors?.map((e) => e.msg) || [];
    assert.ok(
      endErrors.some((message) =>
        message.includes("End time must be after the start time"),
      ),
    );

    const badZone = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ ...validEvent, timezone: "Mars/Olympus" });
    assert.equal(badZone.status, 422);
    const zoneErrors = badZone.body?.message?.errors || [];
    assert.ok(zoneErrors.some((e) => /timezone/i.test(e.msg)));

    const stored = await createProviderEvent(provider, {
      timezone: "Asia/Tokyo",
      startTime: "09:00",
      endTime: "10:30",
    });
    assert.equal(stored.timezone, "Asia/Tokyo");
    assert.equal(stored.endTime, "10:30");
  });

  it("rejects overnight ranges and zero-length defaults so events stay on one day", async () => {
    const provider = await createProvider();

    for (const times of [
      { startTime: "23:30", endTime: "00:30" },
      { startTime: "18:00", endTime: "18:00" },
      { startTime: "23:59", endTime: undefined },
    ]) {
      const res = await request(app)
        .post("/api/events/provider")
        .set("Authorization", `Bearer ${provider.token}`)
        .send({ ...validEvent, ...times });
      assert.equal(res.status, 422, JSON.stringify(times));
      const errors = res.body?.message?.errors || [];
      assert.ok(
        errors.some((error) => error.path === "endTime"),
        `expected an endTime error for ${JSON.stringify(times)}`,
      );
    }

    const created = await createProviderEvent(provider, {
      startTime: "18:00",
      endTime: "19:00",
    });
    const overnightUpdate = await request(app)
      .put(`/api/events/provider/${created.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ startTime: "23:15", endTime: "00:15" });
    assert.equal(overnightUpdate.status, 422);
  });

  it("caps capacity at 500 on create and update", async () => {
    const provider = await createProvider();

    const createTooHigh = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ ...validEvent, capacity: 501 });
    assert.equal(createTooHigh.status, 422);
    const createErrors = createTooHigh.body?.message?.errors || [];
    assert.ok(
      createErrors.some(
        (error) =>
          error.path === "capacity" && /between 1 and 500/.test(error.msg),
      ),
    );

    const created = await createProviderEvent(provider, { capacity: 500 });
    assert.equal(created.capacity, 500);
    assert.equal(created.spotsLeft, 500);

    const updateTooHigh = await request(app)
      .put(`/api/events/provider/${created.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ capacity: 501 });
    assert.equal(updateTooHigh.status, 422);
    const updateErrors = updateTooHigh.body?.message?.errors || [];
    assert.ok(
      updateErrors.some(
        (error) =>
          error.path === "capacity" && /between 1 and 500/.test(error.msg),
      ),
    );
  });

  it("resolves wall-clock schedules in the event timezone, including DST", () => {
    const berlin = zonedDateTimeToUtc(
      "2027-01-20",
      "18:00:00",
      "Europe/Berlin",
    );
    assert.equal(berlin.toISOString(), "2027-01-20T17:00:00.000Z");

    const newYork = zonedDateTimeToUtc(
      "2027-01-20",
      "18:00:00",
      "America/New_York",
    );
    assert.equal(newYork.toISOString(), "2027-01-20T23:00:00.000Z");

    const berlinSummer = zonedDateTimeToUtc(
      "2027-07-20",
      "18:00:00",
      "Europe/Berlin",
    );
    assert.equal(berlinSummer.toISOString(), "2027-07-20T16:00:00.000Z");

    const deadlineBerlin = registrationDeadlineUtc({
      registrationDeadline: "2027-01-18",
      timezone: "Europe/Berlin",
    });
    assert.equal(deadlineBerlin.toISOString(), "2027-01-18T22:59:59.000Z");
    const deadlineNewYork = registrationDeadlineUtc({
      registrationDeadline: "2027-01-18",
      timezone: "America/New_York",
    });
    assert.equal(deadlineNewYork.toISOString(), "2027-01-19T04:59:59.000Z");

    const honolulu = eventStartUtc({
      eventDate: "2027-01-20",
      startTime: "18:00",
      timezone: "Pacific/Honolulu",
    });
    assert.equal(honolulu.toISOString(), "2027-01-21T04:00:00.000Z");
  });

  it("closes registration after the deadline in the event timezone", async () => {
    const admin = await createAdmin();
    const event = await createAdminEvent(admin, {
      eventDate: "2020-01-20",
      registrationDeadline: "2020-01-18",
      timezone: "America/New_York",
    });
    assert.equal(event.registrationOpen, false);
    assert.equal(event.registrationClosedReason, "deadline");

    const attempt = await register(event.id, {
      name: "Late Attendee",
      profession: "Engineer",
      email: "late@example.com",
    });
    assert.equal(attempt.status, 409);
    assert.match(attempt.body.message, /deadline/i);
  });

  it("preserves recordingPublishedAt when editing unrelated fields and updates it when the URL changes", async () => {
    const provider = await createProvider();
    const created = await createProviderEvent(provider, {
      recordingUrl: "https://example.com/recordings/first",
    });
    assert.ok(created.recordingPublishedAt);
    const originalPublishedAt = created.recordingPublishedAt;

    await new Promise((resolve) => setTimeout(resolve, 20));
    const editTitle = await request(app)
      .put(`/api/events/provider/${created.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        title: "Updated title for the session",
        capacity: 120,
        recordingUrl: "https://example.com/recordings/first",
      });
    assert.equal(editTitle.status, 200);
    assert.equal(editTitle.body.recordingPublishedAt, originalPublishedAt);
    assert.equal(editTitle.body.capacity, 120);

    await new Promise((resolve) => setTimeout(resolve, 20));
    const editUrl = await request(app)
      .put(`/api/events/provider/${created.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ recordingUrl: "https://example.com/recordings/second" });
    assert.equal(editUrl.status, 200);
    assert.notEqual(editUrl.body.recordingPublishedAt, originalPublishedAt);
    assert.equal(
      editUrl.body.recordingUrl,
      "https://example.com/recordings/second",
    );

    const clearUrl = await request(app)
      .put(`/api/events/provider/${created.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ recordingUrl: "" });
    assert.equal(clearUrl.status, 200);
    assert.equal(clearUrl.body.recordingUrl, null);
    assert.equal(clearUrl.body.recordingPublishedAt, null);
  });
});

describe("E2E: unified events lists and public detail", () => {
  it("excludes cancelled and archived events from past sessions and supports search, scope and recording filters", async () => {
    const provider = await createProvider();
    const admin = await createAdmin();

    await createProviderEvent(provider, {
      title: "Own completed session",
      description: `${DESCRIPTIONS} housing search tips`,
      eventDate: "2026-01-10",
      registrationDeadline: "2026-01-08",
      status: undefined,
    });
    const owned = await db.ProviderEvent.findOne({
      where: { title: "Own completed session" },
    });
    await owned.update({
      status: "completed",
      recordingUrl: "https://example.com/recordings/own",
      recordingPublishedAt: new Date(),
    });

    const cancelled = await createProviderEvent(provider, {
      title: "Cancelled past session",
      eventDate: "2026-02-10",
      registrationDeadline: "2026-02-08",
    });
    await db.ProviderEvent.update(
      { status: "cancelled" },
      { where: { id: hashIdUtil.hashIdDecode(cancelled.id) } },
    );
    const archived = await createProviderEvent(provider, {
      title: "Archived past session",
      eventDate: "2026-03-10",
      registrationDeadline: "2026-03-08",
    });
    await db.ProviderEvent.update(
      { status: "archived" },
      { where: { id: hashIdUtil.hashIdDecode(archived.id) } },
    );

    const platform = await createAdminEvent(admin, {
      title: "Platform past pending",
      eventDate: "2026-04-10",
      registrationDeadline: "2026-04-08",
    });
    await db.ProviderEvent.update(
      { status: "completed" },
      { where: { id: hashIdUtil.hashIdDecode(platform.id) } },
    );

    const res = await request(app)
      .get("/api/events/provider/mine?past=true&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(res.status, 200);
    const titles = res.body.data.map((event) => event.title);
    assert.ok(titles.includes("Own completed session"));
    assert.ok(titles.includes("Platform past pending"));
    assert.ok(!titles.includes("Cancelled past session"));
    assert.ok(!titles.includes("Archived past session"));
    assert.equal(res.body.meta.total, res.body.data.length);
    assert.equal(res.body.stats, null);

    const search = await request(app)
      .get(
        "/api/events/provider/mine?past=true&includeStats=false&search=housing",
      )
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(search.status, 200);
    assert.deepEqual(
      search.body.data.map((event) => event.title),
      ["Own completed session"],
    );

    const ownScope = await request(app)
      .get("/api/events/provider/mine?scope=own")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(ownScope.status, 200);
    assert.ok(ownScope.body.data.every((event) => event.isOwner));
    assert.ok(
      ownScope.body.data.some((event) => event.title === "Own completed session"),
    );

    const platformScope = await request(app)
      .get("/api/events/provider/mine?scope=platform")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(platformScope.status, 200);
    assert.ok(platformScope.body.data.every((event) => !event.isOwner));
    assert.ok(
      platformScope.body.data.some(
        (event) => event.title === "Platform past pending",
      ),
    );

    const recorded = await request(app)
      .get("/api/events/provider/mine?past=true&recorded=true&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.ok(
      recorded.body.data.every((event) => event.recordingUrl),
    );
    assert.equal(recorded.body.data.length, 1);

    const pending = await request(app)
      .get("/api/events/provider/mine?past=true&recorded=false&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.ok(pending.body.data.every((event) => !event.recordingUrl));
    assert.ok(
      pending.body.data.some((event) => event.title === "Platform past pending"),
    );
  });

  it("serves active and recorded completed event pages, rejects hidden ones, and exposes a safe ICS", async () => {
    const admin = await createAdmin();
    const active = await createAdminEvent(admin, {
      title: "Public active session",
      endTime: "19:00",
      timezone: "America/New_York",
    });
    assert.equal(active.eventLink, "https://meet.example.com/secret-room");

    const detail = await request(app).get(`/api/events/${active.id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.eventLink, undefined);
    assert.equal(detail.body.endTime, "19:00");

    const ics = await request(app).get(`/api/events/${active.id}/calendar.ics`);
    assert.equal(ics.status, 200);
    assert.match(ics.headers["content-type"], /text\/calendar/);
    assert.match(ics.text, /BEGIN:VCALENDAR/);
    assert.match(ics.text, /DTSTART:20270120T230000Z/);
    assert.match(ics.text, /DTEND:20270121T000000Z/);
    assert.ok(!ics.text.includes("meet.example.com"));

    const completedNoRecording = await createAdminEvent(admin, {
      title: "Completed without recording",
      eventDate: "2026-10-10",
      registrationDeadline: "2026-10-08",
    });
    await db.ProviderEvent.update(
      { status: "completed" },
      { where: { id: hashIdUtil.hashIdDecode(completedNoRecording.id) } },
    );
    assert.equal(
      (await request(app).get(`/api/events/${completedNoRecording.id}`)).status,
      404,
    );

    const completedRecorded = await createAdminEvent(admin, {
      title: "Completed with recording",
      eventDate: "2026-10-11",
      registrationDeadline: "2026-10-09",
      recordingUrl: "https://example.com/recordings/public",
    });
    await db.ProviderEvent.update(
      { status: "completed" },
      { where: { id: hashIdUtil.hashIdDecode(completedRecorded.id) } },
    );
    const recordedDetail = await request(app).get(
      `/api/events/${completedRecorded.id}`,
    );
    assert.equal(recordedDetail.status, 200);
    assert.equal(
      recordedDetail.body.recordingUrl,
      "https://example.com/recordings/public",
    );
    assert.equal(recordedDetail.body.recordingAvailable, true);

    const cancelled = await createAdminEvent(admin, {
      title: "Cancelled public session",
    });
    await request(app)
      .patch(`/api/events/admin/${cancelled.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "cancel" });
    assert.equal((await request(app).get(`/api/events/${cancelled.id}`)).status, 404);

    const publicPast = await request(app).get("/api/events?past=true");
    assert.equal(publicPast.status, 200);
    assert.deepEqual(
      publicPast.body.data.map((event) => event.title),
      ["Completed with recording"],
    );
  });
});

describe("E2E: registration responses, registrants and CSV", () => {
  it("blocks registration once 500 attendees have joined even if a legacy capacity is higher", async () => {
    const admin = await createAdmin();
    const event = await createAdminEvent(admin, {
      title: "Hard attendee cap event",
      capacity: 500,
    });
    const stored = await db.ProviderEvent.findByPk(
      hashIdUtil.hashIdDecode(event.id),
    );
    // Simulate a legacy row saved before the 500 limit existed.
    await stored.update(
      { capacity: 1000, registeredCount: 499 },
      { validate: false },
    );

    const lastSpot = await register(event.id, {
      name: "Five Hundredth",
      profession: "Engineer",
      email: "attendee-500@example.com",
    });
    assert.equal(lastSpot.status, 201, JSON.stringify(lastSpot.body));
    await stored.reload();
    assert.equal(stored.registeredCount, 500);

    const fullDetail = await request(app).get(`/api/events/${event.id}`);
    assert.equal(fullDetail.status, 200);
    assert.equal(fullDetail.body.capacity, 500);
    assert.equal(fullDetail.body.spotsLeft, 0);
    assert.equal(fullDetail.body.registrationOpen, false);
    assert.equal(fullDetail.body.registrationClosedReason, "full");

    const blocked = await register(event.id, {
      name: "Five Hundred First",
      profession: "Teacher",
      email: "attendee-501@example.com",
    });
    assert.equal(blocked.status, 409);
    assert.match(blocked.body.message, /full/i);
    await stored.reload();
    assert.equal(stored.registeredCount, 500);
  });

  it("returns accurate duplicate registration flags", async () => {
    const admin = await createAdmin();
    const event = await createAdminEvent(admin, { title: "Duplicate flags event" });

    const first = await register(event.id, {
      name: "Carla Client",
      profession: "Student",
      email: "carla@example.com",
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.success, true);
    assert.equal(first.body.email, "carla@example.com");

    const stored = await db.EventRegistration.findOne({
      where: { email: "carla@example.com" },
    });
    assert.ok(stored);
    await stored.update({ confirmationSentAt: new Date() });

    const duplicate = await register(event.id, {
      name: "Carla Client",
      profession: "Student",
      email: "carla@example.com",
    });
    assert.equal(duplicate.status, 201);
    assert.deepEqual(duplicate.body, first.body);
    assert.equal(duplicate.body.alreadyRegistered, undefined);
    assert.equal(duplicate.body.registration, undefined);
  });

  it("lets providers and admins list, search, cancel, restore and export registrations with strict authorization", async () => {
    const provider = await createProvider({
      email: "registrant-owner@e2e.test",
      name: "Registrant Owner",
    });
    const otherProvider = await createProvider({
      email: "registrant-other@e2e.test",
      name: "Other Provider",
    });
    const admin = await createAdmin();
    const event = await createProviderEvent(provider, {
      title: "Registrant management session",
    });

    for (const attendee of [
      { name: "Carla Client", profession: "Student", email: "carla@example.com" },
      { name: "Omar Haddad", profession: "Engineer", email: "omar@example.com" },
      { name: "=Formula User", profession: "Teacher", email: "formula@example.com" },
    ]) {
      const res = await register(event.id, attendee);
      assert.equal(res.status, 201, JSON.stringify(res.body));
    }

    const list = await request(app)
      .get(`/api/events/provider/${event.id}/registrations?limit=2&page=1`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 2);
    assert.equal(list.body.meta.total, 3);
    assert.equal(list.body.meta.totalPages, 2);
    assert.ok(!("userId" in list.body.data[0]));

    const search = await request(app)
      .get(`/api/events/provider/${event.id}/registrations?search=omar`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(search.status, 200);
    assert.equal(search.body.data.length, 1);
    assert.equal(search.body.data[0].email, "omar@example.com");

    const forbidden = await request(app)
      .get(`/api/events/provider/${event.id}/registrations`)
      .set("Authorization", `Bearer ${otherProvider.token}`);
    assert.equal(forbidden.status, 403);

    const adminList = await request(app)
      .get(`/api/events/admin/${event.id}/registrations`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.meta.total, 3);

    const platformEvent = await createAdminEvent(admin, {
      title: "Platform registrant event",
    });
    const platformForbidden = await request(app)
      .get(`/api/events/provider/${platformEvent.id}/registrations`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(platformForbidden.status, 403);

    const target = search.body.data[0];
    const cancelled = await request(app)
      .patch(`/api/events/provider/${event.id}/registrations/${target.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "cancel" });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.status, "cancelled");

    const cancelAgain = await request(app)
      .patch(`/api/events/provider/${event.id}/registrations/${target.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "cancel" });
    assert.equal(cancelAgain.status, 200);
    assert.equal(cancelAgain.body.status, "cancelled");

    const storedEvent = await db.ProviderEvent.findByPk(
      hashIdUtil.hashIdDecode(event.id),
    );
    assert.equal(storedEvent.registeredCount, 2);

    const restore = await request(app)
      .patch(`/api/events/provider/${event.id}/registrations/${target.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ action: "restore" });
    assert.equal(restore.status, 200);
    assert.equal(restore.body.status, "confirmed");
    await storedEvent.reload();
    assert.equal(storedEvent.registeredCount, 3);

    const csv = await request(app)
      .get(`/api/events/provider/${event.id}/registrations/export`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(csv.status, 200);
    assert.match(csv.headers["content-type"], /text\/csv/);
    assert.match(csv.text, /"Name","Email","Profession","Status"/);
    assert.match(csv.text, /carla@example\.com/);
    assert.match(csv.text, /"'=Formula User"/);
  });

  it("lets clients see and cancel only their own registrations", async () => {
    const admin = await createAdmin();
    const event = await createAdminEvent(admin, { title: "Client self-service event" });
    const client = await createClient({ email: "client-self@e2e.test" });
    const other = await createClient({ email: "client-other@e2e.test" });

    const registered = await request(app)
      .post(`/api/events/${event.id}/register`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({});
    assert.equal(registered.status, 201);

    // Simulate a legacy anonymous row matched by email after signup.
    const stored = await db.EventRegistration.findOne({
      where: { email: "client-self@e2e.test" },
    });
    await stored.update({ userId: null });

    const mine = await request(app)
      .get("/api/events/client/registrations")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(mine.status, 200);
    assert.equal(mine.body.data.length, 1);
    assert.equal(mine.body.data[0].event.id, event.id);

    const otherReg = await register(event.id, {
      name: "Other Client",
      profession: "Teacher",
      email: "client-other@e2e.test",
    });
    assert.equal(otherReg.status, 201);
    const otherRow = await db.EventRegistration.findOne({
      where: { email: "client-other@e2e.test" },
    });

    const forbidden = await request(app)
      .patch(
        `/api/events/client/registrations/${hashIdUtil.hashIdEncode(otherRow.id)}`,
      )
      .set("Authorization", `Bearer ${client.token}`)
      .send({ action: "cancel" });
    assert.equal(forbidden.status, 403);

    const firstMine = mine.body.data[0];
    const cancelled = await request(app)
      .patch(`/api/events/client/registrations/${firstMine.id}`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({ action: "cancel" });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.status, "cancelled");

    const storedEvent = await db.ProviderEvent.findByPk(
      hashIdUtil.hashIdDecode(event.id),
    );
    assert.equal(storedEvent.registeredCount, 1);
  });
});

describe("E2E: authenticated join link, mail status and bulk export", () => {
  const dayOf = (date) => date.toISOString().slice(0, 10);
  const timeOf = (date) => date.toISOString().slice(11, 16);

  // Start/end for a session that is inside the join window right now, kept
  // inside one UTC calendar day so the stored date + time range stays valid
  // at any hour the suite runs.
  function liveWindowTimes() {
    const now = Date.now();
    let start = new Date(now + 2 * 60 * 60 * 1000);
    let end = new Date(start.getTime() + 60 * 60 * 1000);
    if (dayOf(end) !== dayOf(start)) {
      start = new Date(now - 2 * 60 * 60 * 1000);
      end = new Date(now + 60 * 60 * 1000);
    }
    if (dayOf(end) !== dayOf(start)) {
      end = new Date(`${dayOf(new Date(now))}T23:59:00.000Z`);
      start = new Date(end.getTime() - 2 * 60 * 60 * 1000);
    }
    return { start, end };
  }

  async function createStoredEvent(overrides = {}) {
    const { start, end } = liveWindowTimes();
    return db.ProviderEvent.create({
      title: "Join window session",
      description: EVENT_DESCRIPTION,
      eventDate: dayOf(start),
      startTime: timeOf(start),
      endTime: timeOf(end),
      timezone: "UTC",
      registrationDeadline: dayOf(start),
      eventLink: "https://meet.example.com/join-room",
      capacity: 20,
      status: "active",
      ...overrides,
    });
  }

  async function createStoredRegistration(event, values = {}) {
    return db.EventRegistration.create({
      eventId: event.id,
      name: "Carla Client",
      email: "carla@example.com",
      profession: "Student",
      status: "confirmed",
      ...values,
    });
  }

  it("requires authentication and returns 403 without a confirmed registration", async () => {
    const event = await createStoredEvent();
    const hashedId = hashIdUtil.hashIdEncode(event.id);

    const anonymous = await request(app).get(`/api/events/${hashedId}/join`);
    assert.equal(anonymous.status, 401);

    const client = await createClient({ email: "joiner@example.com" });
    const stranger = await request(app)
      .get(`/api/events/${hashedId}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(stranger.status, 403);

    // A registration that belongs to someone else does not unlock the link.
    await createStoredRegistration(event, {
      email: "someone-else@example.com",
    });
    const otherRegistration = await request(app)
      .get(`/api/events/${hashedId}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(otherRegistration.status, 403);
  });

  it("returns 403 for cancelled registrations and outside the join window", async () => {
    const client = await createClient({ email: "window@example.com" });

    const liveEvent = await createStoredEvent();
    await createStoredRegistration(liveEvent, {
      email: "window@example.com",
      status: "cancelled",
    });
    const cancelled = await request(app)
      .get(`/api/events/${hashIdUtil.hashIdEncode(liveEvent.id)}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(cancelled.status, 403);

    // Confirmed registration, but the session starts in 48h (outside window).
    const futureStart = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const futureEvent = await createStoredEvent({
      eventDate: dayOf(futureStart),
      startTime: timeOf(futureStart),
      endTime: timeOf(new Date(futureStart.getTime() + 60 * 60 * 1000)),
      registrationDeadline: dayOf(futureStart),
    });
    await createStoredRegistration(futureEvent, {
      email: "window@example.com",
    });
    const tooEarly = await request(app)
      .get(`/api/events/${hashIdUtil.hashIdEncode(futureEvent.id)}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(tooEarly.status, 403);

    // Confirmed registration, but the session already ended.
    const pastEnd = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const pastStart = new Date(pastEnd.getTime() - 60 * 60 * 1000);
    const pastEvent = await createStoredEvent({
      eventDate: dayOf(pastStart),
      startTime: timeOf(pastStart),
      endTime: timeOf(pastEnd),
      registrationDeadline: dayOf(pastStart),
    });
    await createStoredRegistration(pastEvent, {
      email: "window@example.com",
    });
    const tooLate = await request(app)
      .get(`/api/events/${hashIdUtil.hashIdEncode(pastEvent.id)}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(tooLate.status, 403);
  });

  it("returns 403 when the event is not active even with a confirmed registration", async () => {
    const client = await createClient({ email: "cancelled-event@example.com" });
    const event = await createStoredEvent();
    await createStoredRegistration(event, {
      email: "cancelled-event@example.com",
    });
    await event.update({ status: "cancelled" });
    const res = await request(app)
      .get(`/api/events/${hashIdUtil.hashIdEncode(event.id)}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(res.status, 403);
  });

  it("returns only the join URL for a confirmed registrant inside the window", async () => {
    const client = await createClient({ email: "live-joiner@example.com" });
    const event = await createStoredEvent();
    const hashedId = hashIdUtil.hashIdEncode(event.id);

    // Full flow: authenticated registration through the public endpoint.
    const registered = await request(app)
      .post(`/api/events/${hashedId}/register`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({});
    assert.equal(registered.status, 201, JSON.stringify(registered.body));

    const joined = await request(app)
      .get(`/api/events/${hashedId}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(joined.status, 200, JSON.stringify(joined.body));
    assert.deepEqual(joined.body, { url: "https://meet.example.com/join-room" });
  });

  it("matches registrations by case-insensitive email and allows any authenticated role", async () => {
    const client = await createClient({ email: "MixedCase@Example.com" });
    const event = await createStoredEvent();
    await createStoredRegistration(event, { email: "mixedcase@example.COM" });
    const joined = await request(app)
      .get(`/api/events/${hashIdUtil.hashIdEncode(event.id)}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(joined.status, 200, JSON.stringify(joined.body));
    assert.equal(joined.body.url, "https://meet.example.com/join-room");

    // No role gate beyond holding a confirmed seat: an admin with a confirmed
    // registration can join as well.
    const admin = await createAdmin({ email: "admin-joiner@example.com" });
    const adminEvent = await createStoredEvent();
    await createStoredRegistration(adminEvent, {
      email: "admin-joiner@example.com",
      userId: admin.user.id,
    });
    const adminJoined = await request(app)
      .get(`/api/events/${hashIdUtil.hashIdEncode(adminEvent.id)}/join`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(adminJoined.status, 200, JSON.stringify(adminJoined.body));
    assert.equal(adminJoined.body.url, "https://meet.example.com/join-room");
  });

  it("never exposes the event link in public or client responses", async () => {
    const client = await createClient({ email: "privacy@example.com" });
    const event = await createStoredEvent();
    const hashedId = hashIdUtil.hashIdEncode(event.id);
    await createStoredRegistration(event, {
      email: "privacy@example.com",
      userId: client.user.id,
    });

    const list = await request(app).get("/api/events");
    assert.equal(list.status, 200);
    assert.ok(Array.isArray(list.body.data));
    for (const item of list.body.data) {
      assert.equal(
        Object.prototype.hasOwnProperty.call(item, "eventLink"),
        false,
      );
    }

    const detail = await request(app).get(`/api/events/${hashedId}`);
    assert.equal(detail.status, 200);
    assert.equal(
      Object.prototype.hasOwnProperty.call(detail.body, "eventLink"),
      false,
    );

    const mine = await request(app)
      .get("/api/events/client/registrations")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(mine.status, 200);
    for (const registration of mine.body.data) {
      assert.equal(
        Object.prototype.hasOwnProperty.call(registration.event || {}, "eventLink"),
        false,
      );
    }

    // The authenticated join endpoint is the only place the link appears.
    const joined = await request(app)
      .get(`/api/events/${hashedId}/join`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(joined.status, 200);
    assert.equal(joined.body.url, "https://meet.example.com/join-room");
  });

  it("surfaces confirmation and reminder mail status in registration rows", async () => {
    const provider = await createProvider({ email: "mail-status@e2e.test" });
    const event = await createProviderEvent(provider, {
      title: "Mail status session",
    });
    await request(app)
      .post(`/api/events/${event.id}/register`)
      .send({
        name: "Carla Client",
        profession: "Student",
        email: "mail@example.com",
      })
      .expect(201);
    const stored = await db.EventRegistration.findOne({
      where: { email: "mail@example.com" },
    });
    await stored.update({
      confirmationSentAt: new Date("2026-12-01T10:00:00.000Z"),
      reminder24SentAt: new Date("2026-12-19T10:00:00.000Z"),
      reminder1SentAt: null,
    });

    const res = await request(app)
      .get(`/api/events/provider/${event.id}/registrations`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const row = res.body.data.find((item) => item.email === "mail@example.com");
    assert.ok(row);
    assert.equal(row.confirmationSentAt, "2026-12-01T10:00:00.000Z");
    assert.equal(row.reminder24SentAt, "2026-12-19T10:00:00.000Z");
    assert.equal(row.reminder1SentAt, null);
  });

  it("exports every registration across events as one CSV for admins only", async () => {
    const admin = await createAdmin();
    const provider = await createProvider({ email: "bulk-export@e2e.test" });
    const firstEvent = await createAdminEvent(admin, {
      title: "Bulk export alpha",
    });
    const secondEvent = await createProviderEvent(provider, {
      title: "Bulk export beta",
    });
    await request(app)
      .post(`/api/events/${firstEvent.id}/register`)
      .send({
        name: "Alpha Attendee",
        profession: "Student",
        email: "alpha@example.com",
      })
      .expect(201);
    await request(app)
      .post(`/api/events/${secondEvent.id}/register`)
      .send({
        name: "Beta Attendee",
        profession: "Engineer",
        email: "beta@example.com",
      })
      .expect(201);

    const anonymous = await request(app).get(
      "/api/events/admin/registrations/export",
    );
    assert.equal(anonymous.status, 401);

    const forbidden = await request(app)
      .get("/api/events/admin/registrations/export")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(forbidden.status, 403);

    const res = await request(app)
      .get("/api/events/admin/registrations/export")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(res.status, 200);
    assert.match(res.headers["content-type"], /text\/csv/);
    const csv = res.text;
    assert.match(
      csv,
      /^"Event","Name","Email","Profession","Status","Registered at","Confirmation sent at"/,
    );
    assert.match(csv, /"Bulk export alpha"/);
    assert.match(csv, /"Bulk export beta"/);
    assert.match(csv, /"alpha@example\.com"/);
    assert.match(csv, /"beta@example\.com"/);
  });

  it("includes upcoming, recordings-pending and fill-rate stats for the admin summary", async () => {
    const admin = await createAdmin();
    const liveEvent = await createStoredEvent({
      title: "Stats live session",
      capacity: 10,
    });
    await liveEvent.update({ registeredCount: 5 });
    const completedEvent = await createStoredEvent({
      title: "Stats completed session",
      status: "completed",
      capacity: 10,
    });
    await completedEvent.update({ registeredCount: 5 });

    const res = await request(app)
      .get("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const stats = res.body.stats;
    assert.ok(stats);
    // The test database starts without events, so these are exact.
    assert.equal(stats.upcoming, 1);
    assert.equal(stats.recordingsPending, 1);
    // 10 registered seats over 20 capacity across active + completed events.
    assert.equal(stats.fillRate, 50);
  });
});

describe("E2E: lifecycle email payloads and reminders", () => {
  it("builds truthful lifecycle templates and only targets confirmed registrants", async () => {
    const sent = [];
    const transport = {
      add: async (name, payload) => {
        sent.push({ name, payload });
      },
    };
    const event = {
      id: 42,
      title: "Lifecycle Session",
      description: EVENT_DESCRIPTION,
      eventDate: "2027-01-20",
      startTime: "18:00",
      endTime: "19:00",
      timezone: "Europe/Berlin",
      eventLink: "https://meet.example.com/lifecycle",
      notes: "Bring questions.",
      recordingUrl: "https://example.com/recordings/lifecycle",
      status: "active",
    };
    const registrations = [
      { name: "Carla", email: "carla@example.com", status: "confirmed" },
      { name: "Omar", email: "omar@example.com", status: "confirmed" },
      { name: "Cancelled", email: "cancelled@example.com", status: "cancelled" },
    ];

    const cancelled = await eventEmailService.notifyEventCancelled(
      event,
      registrations,
      { transport },
    );
    assert.equal(cancelled.recipients, 2);
    assert.equal(cancelled.queued, 2);
    const update = await eventEmailService.notifyEventUpdated(
      event,
      registrations,
      { transport },
    );
    assert.equal(update.queued, 2);
    const recording = await eventEmailService.notifyRecordingPublished(
      event,
      registrations,
      { transport },
    );
    assert.equal(recording.queued, 2);
    const reminder = await eventEmailService.sendEventReminder(
      event,
      registrations[0],
      "1h",
      { transport },
    );
    assert.equal(reminder, true);

    assert.equal(sent.length, 7);
    assert.ok(sent.every((item) => item.payload.to !== "cancelled@example.com"));
    assert.ok(sent.every((item) => !/Google Meet/i.test(item.payload.html)));
    assert.ok(
      sent
        .filter((item) => item.payload.subject.startsWith("Updated"))
        .every((item) => /18:00–19:00|18:00–19:00|18:00/.test(item.payload.html)),
    );
    assert.ok(
      sent
        .filter((item) => item.payload.subject.startsWith("Recording"))
        .every((item) =>
          item.payload.html.includes("https://example.com/recordings/lifecycle"),
        ),
    );
    assert.ok(
      sent
        .filter((item) => item.payload.subject.startsWith("You're registered"))
        .length === 0,
    );
  });

  it("confirmation template includes generic join link, calendar and no false library claim", async () => {
    const sent = [];
    const event = {
      id: 43,
      title: "Confirmation Session",
      eventDate: "2027-01-20",
      startTime: "18:00",
      endTime: "19:00",
      timezone: "Europe/Berlin",
      eventLink: "https://zoom.us/j/example",
      notes: null,
      status: "active",
    };
    const registration = {
      name: "Carla",
      email: "carla@example.com",
      update: async (values) => Object.assign(registration, values),
    };
    const sentResult = await eventEmailService.sendRegistrationConfirmation(
      event,
      registration,
      {
        transport: {
          add: async (name, payload) => sent.push({ name, payload }),
        },
      },
    );
    assert.equal(sentResult, true);
    assert.ok(registration.confirmationSentAt);
    assert.equal(sent.length, 1);
    const html = sent[0].payload.html;
    assert.match(html, /session join link/i);
    assert.match(html, /calendar\.ics/);
    assert.ok(!/Google Meet/i.test(html));
    assert.ok(!/event library/i.test(html));
  });

  it("sends 24h and 1h reminders once and skips cancelled events", async () => {
    const now = new Date("2026-12-15T10:00:00.000Z");
    const target24 = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const target1 = new Date(now.getTime() + 30 * 60 * 1000);
    const dateOnly = (date) => date.toISOString().slice(0, 10);
    const timeOnly = (date) => date.toISOString().slice(11, 16);

    const event24 = await db.ProviderEvent.create({
      title: "Reminder 24h event",
      description: DESCRIPTIONS,
      eventDate: dateOnly(target24),
      startTime: timeOnly(target24),
      endTime: timeOnly(new Date(target24.getTime() + 60 * 60 * 1000)),
      timezone: "UTC",
      registrationDeadline: dateOnly(target24),
      eventLink: "https://meet.example.com/reminder24",
      capacity: 20,
      status: "active",
    });
    const event1 = await db.ProviderEvent.create({
      title: "Reminder 1h event",
      description: DESCRIPTIONS,
      eventDate: dateOnly(target1),
      startTime: timeOnly(target1),
      endTime: timeOnly(new Date(target1.getTime() + 60 * 60 * 1000)),
      timezone: "UTC",
      registrationDeadline: dateOnly(target1),
      eventLink: "https://meet.example.com/reminder1",
      capacity: 20,
      status: "active",
    });
    const cancelledEvent = await db.ProviderEvent.create({
      title: "Cancelled reminder event",
      description: DESCRIPTIONS,
      eventDate: dateOnly(target24),
      startTime: timeOnly(target24),
      endTime: timeOnly(new Date(target24.getTime() + 60 * 60 * 1000)),
      timezone: "UTC",
      registrationDeadline: dateOnly(target24),
      eventLink: "https://meet.example.com/reminder-cancelled",
      capacity: 20,
      status: "cancelled",
    });
    for (const [event, email] of [
      [event24, "r24@example.com"],
      [event1, "r1@example.com"],
      [cancelledEvent, "rcancelled@example.com"],
    ]) {
      await db.EventRegistration.create({
        eventId: event.id,
        name: "Reminder Attendee",
        email,
        profession: "Engineer",
        status: "confirmed",
      });
    }

    const deliveries = [];
    const deliver = async (event, registration, windowKind) => {
      deliveries.push({ eventId: event.id, email: registration.email, windowKind });
      return true;
    };

    const first = await runEventReminders({ now, deliver });
    assert.equal(first.reminders24, 1);
    assert.equal(first.reminders1, 1);
    assert.equal(deliveries.length, 2);
    assert.ok(deliveries.every((item) => item.eventId !== cancelledEvent.id));

    const second = await runEventReminders({ now, deliver });
    assert.equal(second.reminders24, 0);
    assert.equal(second.reminders1, 0);
    assert.equal(deliveries.length, 2);
  });

  it("triggers update, recording and cancellation notifications from event actions", async () => {
    const provider = await createProvider({
      email: "notify-provider@e2e.test",
      name: "Notify Provider",
    });
    const event = await createProviderEvent(provider, {
      title: "Notification wiring session",
    });
    const reg = await register(event.id, {
      name: "Carla Client",
      profession: "Student",
      email: "notify-carla@example.com",
    });
    assert.equal(reg.status, 201);

    const calls = [];
    const originals = {
      notifyEventUpdated: eventEmailService.notifyEventUpdated,
      notifyRecordingPublished: eventEmailService.notifyRecordingPublished,
      notifyEventCancelled: eventEmailService.notifyEventCancelled,
    };
    eventEmailService.notifyEventUpdated = async (target, registrations) => {
      calls.push({ type: "updated", recipients: registrations.length });
      return { recipients: registrations.length, queued: 0 };
    };
    eventEmailService.notifyRecordingPublished = async (
      target,
      registrations,
    ) => {
      calls.push({ type: "recording", recipients: registrations.length });
      return { recipients: registrations.length, queued: 0 };
    };
    eventEmailService.notifyEventCancelled = async (
      target,
      registrations,
    ) => {
      calls.push({ type: "cancelled", recipients: registrations.length });
      return { recipients: registrations.length, queued: 0 };
    };
    try {
      const updated = await request(app)
        .put(`/api/events/provider/${event.id}`)
        .set("Authorization", `Bearer ${provider.token}`)
        .send({ eventLink: "https://meet.example.com/new-room" });
      assert.equal(updated.status, 200);

      const recording = await request(app)
        .put(`/api/events/provider/${event.id}`)
        .set("Authorization", `Bearer ${provider.token}`)
        .send({ recordingUrl: "https://example.com/recordings/wired" });
      assert.equal(recording.status, 200);

      const cancelled = await request(app)
        .patch(`/api/events/provider/${event.id}/status`)
        .set("Authorization", `Bearer ${provider.token}`)
        .send({ action: "cancel" });
      assert.equal(cancelled.status, 200);
    } finally {
      Object.assign(eventEmailService, originals);
    }

    assert.deepEqual(calls, [
      { type: "updated", recipients: 1 },
      { type: "recording", recipients: 1 },
      { type: "cancelled", recipients: 1 },
    ]);
  });

  it("creates a valid ICS without the join link for public downloads", () => {
    const ics = buildEventIcs({
      id: 55,
      title: "Calendar Session",
      description: "A session to test calendar export.",
      eventDate: "2027-07-20",
      startTime: "18:00",
      endTime: "19:30",
      timezone: "Europe/Berlin",
      eventLink: "https://meet.example.com/secret",
    });
    assert.match(ics, /DTSTART:20270720T160000Z/);
    assert.match(ics, /DTEND:20270720T173000Z/);
    assert.match(ics, /UID:event-[^@]+@germany-assist\.com/);
    assert.ok(!ics.includes("meet.example.com/secret"));
  });
});

function utcDateOffset(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

async function setStoredEvent(eventId, values) {
  await db.ProviderEvent.update(values, {
    where: { id: hashIdUtil.hashIdDecode(eventId) },
  });
}

describe("E2E: event list ordering, filters, host search and stats", () => {
  it("orders active and upcoming lists soonest-first and past/completed lists newest-first", async () => {
    const provider = await createProvider();

    await createProviderEvent(provider, {
      title: "Later active session",
      eventDate: utcDateOffset(12),
      registrationDeadline: utcDateOffset(10),
    });
    await createProviderEvent(provider, {
      title: "Soon active session",
      eventDate: utcDateOffset(5),
      registrationDeadline: utcDateOffset(3),
    });
    await createProviderEvent(provider, {
      title: "Middle active session",
      eventDate: utcDateOffset(8),
      registrationDeadline: utcDateOffset(6),
    });
    await createProviderEvent(provider, {
      title: "Morning same-day session",
      eventDate: utcDateOffset(9),
      startTime: "09:00",
      endTime: "10:00",
      registrationDeadline: utcDateOffset(7),
    });
    await createProviderEvent(provider, {
      title: "Evening same-day session",
      eventDate: utcDateOffset(9),
      startTime: "18:00",
      endTime: "19:00",
      registrationDeadline: utcDateOffset(7),
    });

    const recentPast = await createProviderEvent(provider, {
      title: "Recent completed session",
      eventDate: utcDateOffset(-5),
      registrationDeadline: utcDateOffset(-7),
    });
    const olderPast = await createProviderEvent(provider, {
      title: "Older completed session",
      eventDate: utcDateOffset(-12),
      registrationDeadline: utcDateOffset(-14),
    });
    await setStoredEvent(recentPast.id, { status: "completed" });
    await setStoredEvent(olderPast.id, { status: "completed" });

    const expectedActive = [
      "Soon active session",
      "Middle active session",
      "Morning same-day session",
      "Evening same-day session",
      "Later active session",
    ];

    const active = await request(app)
      .get("/api/events/provider/mine?status=active&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(active.status, 200, JSON.stringify(active.body));
    assert.deepEqual(
      active.body.data.map((event) => event.title),
      expectedActive,
    );

    const upcoming = await request(app)
      .get("/api/events/provider/mine?when=upcoming&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(upcoming.status, 200);
    assert.deepEqual(
      upcoming.body.data.map((event) => event.title),
      expectedActive,
    );

    const completed = await request(app)
      .get("/api/events/provider/mine?status=completed&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(completed.status, 200);
    assert.deepEqual(
      completed.body.data.map((event) => event.title),
      ["Recent completed session", "Older completed session"],
    );

    const past = await request(app)
      .get("/api/events/provider/mine?when=past&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(past.status, 200);
    assert.deepEqual(
      past.body.data.map((event) => event.title),
      ["Recent completed session", "Older completed session"],
    );

    const all = await request(app)
      .get("/api/events/provider/mine?includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(all.status, 200);
    assert.equal(all.body.data[0].title, "Later active session");
    assert.equal(
      all.body.data[all.body.data.length - 1].title,
      "Older completed session",
    );
  });

  it("filters by when and needsAttention and composes with status", async () => {
    const provider = await createProvider();

    await createProviderEvent(provider, {
      title: "Past active needs completion",
      eventDate: utcDateOffset(-6),
      registrationDeadline: utcDateOffset(-8),
    });
    await createProviderEvent(provider, {
      title: "Future active session",
      eventDate: utcDateOffset(9),
      registrationDeadline: utcDateOffset(7),
    });
    await createProviderEvent(provider, {
      title: "Active with passed deadline",
      eventDate: utcDateOffset(5),
      registrationDeadline: utcDateOffset(-1),
    });
    const completedMissing = await createProviderEvent(provider, {
      title: "Completed missing recording",
      eventDate: utcDateOffset(-4),
      registrationDeadline: utcDateOffset(-6),
    });
    await setStoredEvent(completedMissing.id, { status: "completed" });

    const completedEmpty = await createProviderEvent(provider, {
      title: "Completed empty recording",
      eventDate: utcDateOffset(-2),
      registrationDeadline: utcDateOffset(-4),
    });
    await setStoredEvent(completedEmpty.id, {
      status: "completed",
      recordingUrl: "",
      recordingPublishedAt: null,
    });

    const completedRecorded = await createProviderEvent(provider, {
      title: "Completed with recording",
      eventDate: utcDateOffset(-3),
      registrationDeadline: utcDateOffset(-5),
      recordingUrl: "https://example.com/recordings/attention",
    });
    await setStoredEvent(completedRecorded.id, { status: "completed" });

    const attention = await request(app)
      .get("/api/events/provider/mine?needsAttention=true&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(attention.status, 200, JSON.stringify(attention.body));
    assert.deepEqual(
      attention.body.data.map((event) => event.title),
      [
        "Active with passed deadline",
        "Completed empty recording",
        "Completed missing recording",
        "Past active needs completion",
      ],
    );

    const upcoming = await request(app)
      .get("/api/events/provider/mine?when=upcoming&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(upcoming.status, 200);
    assert.deepEqual(
      upcoming.body.data.map((event) => event.title),
      ["Active with passed deadline", "Future active session"],
    );

    const past = await request(app)
      .get("/api/events/provider/mine?when=past&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(past.status, 200);
    assert.deepEqual(
      past.body.data.map((event) => event.title),
      [
        "Completed empty recording",
        "Completed with recording",
        "Completed missing recording",
        "Past active needs completion",
      ],
    );

    const pastActive = await request(app)
      .get(
        "/api/events/provider/mine?when=past&status=active&includeStats=false",
      )
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(pastActive.status, 200);
    assert.deepEqual(
      pastActive.body.data.map((event) => event.title),
      ["Past active needs completion"],
    );
  });

  it("filters by host for admins and ignores host for provider listings", async () => {
    const provider = await createProvider({ name: "Atlas Mobility" });
    const admin = await createAdmin();

    await createProviderEvent(provider, {
      title: "Provider hosted session",
      eventDate: utcDateOffset(10),
      registrationDeadline: utcDateOffset(8),
    });
    await createAdminEvent(admin, {
      title: "Platform hosted session",
      eventDate: utcDateOffset(12),
      registrationDeadline: utcDateOffset(10),
    });

    const platform = await request(app)
      .get("/api/events/admin?host=platform")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(platform.status, 200, JSON.stringify(platform.body));
    assert.deepEqual(
      platform.body.data.map((event) => event.title),
      ["Platform hosted session"],
    );
    assert.equal(platform.body.meta.counts.all, 1);
    assert.equal(platform.body.meta.counts.active, 1);

    const providers = await request(app)
      .get("/api/events/admin?host=provider")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(providers.status, 200);
    assert.deepEqual(
      providers.body.data.map((event) => event.title),
      ["Provider hosted session"],
    );
    assert.equal(providers.body.meta.counts.all, 1);

    for (const host of ["platform", "provider"]) {
      const mine = await request(app)
        .get(`/api/events/provider/mine?host=${host}&includeStats=false`)
        .set("Authorization", `Bearer ${provider.token}`);
      assert.equal(mine.status, 200);
      assert.deepEqual(
        mine.body.data.map((event) => event.title).sort(),
        ["Platform hosted session", "Provider hosted session"],
      );
    }
  });

  it("paginates public events and returns total metadata while keeping the data array", async () => {
    const admin = await createAdmin();
    await createAdminEvent(admin, {
      title: "Public page one",
      eventDate: utcDateOffset(6),
      registrationDeadline: utcDateOffset(4),
    });
    await createAdminEvent(admin, {
      title: "Public page two",
      eventDate: utcDateOffset(7),
      registrationDeadline: utcDateOffset(5),
    });

    const first = await request(app).get("/api/events?limit=1&page=1");
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(first.body.data.length, 1);
    assert.ok(first.body.meta.total >= 2);
    assert.equal(first.body.meta.page, 1);
    assert.equal(first.body.meta.limit, 1);
    assert.equal(first.body.meta.totalPages, first.body.meta.total);

    const second = await request(app).get("/api/events?limit=1&page=2");
    assert.equal(second.status, 200);
    assert.equal(second.body.data.length, 1);
    assert.notEqual(second.body.data[0].id, first.body.data[0].id);
  });

  it("searches by host provider name with consistent totals, counts and stats", async () => {
    const provider = await createProvider({ name: "Northwind Relocation" });
    const admin = await createAdmin();

    await createProviderEvent(provider, {
      title: "Visa Q&A session",
      eventDate: utcDateOffset(10),
      registrationDeadline: utcDateOffset(8),
    });
    await createAdminEvent(admin, {
      title: "Platform onboarding session",
      eventDate: utcDateOffset(12),
      registrationDeadline: utcDateOffset(10),
    });

    const search = await request(app)
      .get("/api/events/admin?search=northwind")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(search.status, 200, JSON.stringify(search.body));
    assert.deepEqual(
      search.body.data.map((event) => event.title),
      ["Visa Q&A session"],
    );
    assert.equal(search.body.meta.total, 1);
    assert.equal(search.body.meta.counts.all, 1);
    assert.equal(search.body.meta.counts.active, 1);
    assert.equal(search.body.stats.active, 2);
    assert.equal(search.body.stats.open, 2);

    const providerSearch = await request(app)
      .get("/api/events/provider/mine?search=northwind&includeStats=false")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(providerSearch.status, 200);
    assert.deepEqual(
      providerSearch.body.data.map((event) => event.title),
      ["Visa Q&A session"],
    );
    assert.equal(providerSearch.body.meta.total, 1);
  });

  it("reports truthful open and needs-attention stats", async () => {
    const admin = await createAdmin();

    await createAdminEvent(admin, {
      title: "Open for registration session",
      eventDate: utcDateOffset(10),
      registrationDeadline: utcDateOffset(5),
      capacity: 10,
    });
    await createAdminEvent(admin, {
      title: "Deadline passed session",
      eventDate: utcDateOffset(12),
      registrationDeadline: utcDateOffset(-1),
      capacity: 10,
    });
    const fullEvent = await createAdminEvent(admin, {
      title: "Full capacity session",
      eventDate: utcDateOffset(15),
      registrationDeadline: utcDateOffset(10),
      capacity: 1,
    });
    await setStoredEvent(fullEvent.id, { registeredCount: 1 });

    await createAdminEvent(admin, {
      title: "Past active needs completion",
      eventDate: utcDateOffset(-5),
      registrationDeadline: utcDateOffset(-7),
    });
    const completedMissing = await createAdminEvent(admin, {
      title: "Completed missing recording",
      eventDate: utcDateOffset(-4),
      registrationDeadline: utcDateOffset(-6),
    });
    await setStoredEvent(completedMissing.id, { status: "completed" });
    const completedRecorded = await createAdminEvent(admin, {
      title: "Completed with recording",
      eventDate: utcDateOffset(-3),
      registrationDeadline: utcDateOffset(-5),
      recordingUrl: "https://example.com/recordings/stats",
    });
    await setStoredEvent(completedRecorded.id, { status: "completed" });

    const res = await request(app)
      .get("/api/events/admin?includeStats=true")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.stats.active, 4);
    assert.equal(res.body.stats.completed, 2);
    assert.equal(res.body.stats.open, 1);
    assert.equal(res.body.stats.needsAttention, 3);
    assert.equal(res.body.stats.totalRegistrations, 1);
  });

  it("rejects invalid list query filters", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();

    for (const queryString of [
      "when=later",
      "host=other",
      "needsAttention=yes",
      "status=paused",
      "recorded=maybe",
    ]) {
      const adminRes = await request(app)
        .get(`/api/events/admin?${queryString}`)
        .set("Authorization", `Bearer ${admin.token}`);
      assert.equal(adminRes.status, 422, `admin ${queryString}`);
      const providerRes = await request(app)
        .get(`/api/events/provider/mine?${queryString}`)
        .set("Authorization", `Bearer ${provider.token}`);
      assert.equal(providerRes.status, 422, `provider ${queryString}`);
    }
  });
});

describe("E2E: comment visibility and pagination", () => {
  it("paginates comments, enforces event visibility, and allows recorded completed events", async () => {
    const admin = await createAdmin();
    const event = await createAdminEvent(admin, { title: "Comment visibility event" });
    const clientA = await createClient({ email: "commenter-a@e2e.test" });
    const clientB = await createClient({ email: "commenter-b@e2e.test" });

    for (const [client, body] of [
      [clientA, "First comment https://example.com and test@example.com"],
      [clientB, "Second comment"],
      [clientA, "Third comment"],
    ]) {
      const created = await request(app)
        .post(`/api/events/${event.id}/comments`)
        .set("Authorization", `Bearer ${client.token}`)
        .send({ commentBody: body });
      assert.equal(created.status, 201, JSON.stringify(created.body));
    }

    const page1 = await request(app).get(
      `/api/events/${event.id}/comments?limit=2&page=1`,
    );
    assert.equal(page1.status, 200);
    assert.equal(page1.body.data.length, 2);
    assert.equal(page1.body.meta.total, 3);
    assert.equal(page1.body.meta.totalPages, 2);
    assert.ok(!page1.body.data[0].body.includes("test@example.com"));

    const page2 = await request(app).get(
      `/api/events/${event.id}/comments?limit=2&page=2`,
    );
    assert.equal(page2.status, 200);
    assert.equal(page2.body.data.length, 1);

    const newest = await request(app).get(
      `/api/events/${event.id}/comments?limit=1&sort=newest`,
    );
    assert.equal(newest.status, 200);
    assert.equal(newest.body.data[0].body, "Third comment");

    const cancelled = await createAdminEvent(admin, {
      title: "Cancelled comments event",
    });
    await request(app)
      .patch(`/api/events/admin/${cancelled.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ action: "cancel" });
    assert.equal(
      (await request(app).get(`/api/events/${cancelled.id}/comments`)).status,
      404,
    );
    const blockedCreate = await request(app)
      .post(`/api/events/${cancelled.id}/comments`)
      .set("Authorization", `Bearer ${clientA.token}`)
      .send({ commentBody: "Should not post" });
    assert.equal(blockedCreate.status, 409);

    const completedUnrecorded = await createAdminEvent(admin, {
      title: "Completed comments event",
      eventDate: "2026-10-01",
      registrationDeadline: "2026-09-29",
    });
    await db.ProviderEvent.update(
      { status: "completed" },
      { where: { id: hashIdUtil.hashIdDecode(completedUnrecorded.id) } },
    );
    const blockedCompleted = await request(app)
      .post(`/api/events/${completedUnrecorded.id}/comments`)
      .set("Authorization", `Bearer ${clientA.token}`)
      .send({ commentBody: "Not public yet" });
    assert.equal(blockedCompleted.status, 409);

    const completedRecorded = await createAdminEvent(admin, {
      title: "Recorded comments event",
      eventDate: "2026-10-02",
      registrationDeadline: "2026-09-30",
      recordingUrl: "https://example.com/recordings/comments",
    });
    await db.ProviderEvent.update(
      { status: "completed" },
      { where: { id: hashIdUtil.hashIdDecode(completedRecorded.id) } },
    );
    const allowed = await request(app)
      .post(`/api/events/${completedRecorded.id}/comments`)
      .set("Authorization", `Bearer ${clientA.token}`)
      .send({ commentBody: "Thanks for the recording" });
    assert.equal(allowed.status, 201);
  });
});
