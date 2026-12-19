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
  runRecordingReminders,
  sendManualRecordingReminder,
  countRecordingsPendingEscalation,
} from "../../src/modules/events/eventRecordingReminder.service.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";
const ADMIN_PASSWORD = "Admin@2026";

const DESCRIPTION =
  "A complete walkthrough of the process, required documents and the most common questions answered live for attendees moving to Germany.";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({
  email = `provider-${Date.now()}-${Math.random()}@e2e.test`,
  name = "Recording Provider",
  role = "service_provider_root",
} = {}) {
  const provider = await db.ServiceProvider.create({
    name,
    about: "A provider used by the recording lifecycle tests.",
    description: "A provider used by the recording lifecycle tests.",
    phoneNumber: "+4915112345678",
    email,
    type: "company",
    isVerified: true,
  });
  const user = await db.User.create(
    {
      firstName: "Eva",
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
} = {}) {
  const user = await db.User.create(
    {
      firstName: "Carla",
      lastName: "Client",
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

// Direct-create a stored event so tests control status/dates/reminder fields
// without going through the API validators.
async function createStoredEvent(overrides = {}) {
  return db.ProviderEvent.create({
    title: "Recording lifecycle session",
    description: DESCRIPTION,
    eventDate: "2026-12-18",
    startTime: "18:00",
    endTime: "19:00",
    timezone: "UTC",
    registrationDeadline: "2026-12-18",
    eventLink: "https://meet.example.com/recording-lifecycle",
    capacity: 20,
    status: "completed",
    isRecorded: true,
    ...overrides,
  });
}

const fieldErrors = (res) => {
  const errors = res.body?.message?.errors;
  return Array.isArray(errors) ? errors : [];
};

const errorFor = (res, path) =>
  fieldErrors(res).find((error) => error.path === path);

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: recording reminder cadence (ADR-ENG-EVENTS-RECORDING-01 D1/D2)", () => {
  it("sends first and second creator reminders on the 24h/72h cadence and mirrors them in-app", async () => {
    const { provider } = await createProvider({
      email: "cadence-provider@e2e.test",
    });
    const event = await createStoredEvent({
      title: "Cadence session",
      serviceProviderId: provider.id,
      eventDate: "2026-12-18",
    });

    const reminders = [];
    const deliverReminder = async (target, contact, meta) => {
      reminders.push({
        eventId: target.id,
        email: contact.email,
        reminderNumber: meta.reminderNumber,
        isFinalReminder: meta.isFinalReminder,
      });
      return true;
    };
    const deliverEscalation = async () => true;

    // 2026-12-20T12:00Z — event ended 2026-12-18T23:59:59Z (~36h ago): first reminder due.
    const first = await runRecordingReminders({
      now: new Date("2026-12-20T12:00:00.000Z"),
      deliverReminder,
      deliverEscalation,
    });
    assert.equal(first.remindersSent, 1);
    assert.equal(reminders.length, 1);
    assert.equal(reminders[0].email, "cadence-provider@e2e.test");
    assert.equal(reminders[0].reminderNumber, 1);
    assert.equal(reminders[0].isFinalReminder, false);

    await event.reload();
    assert.equal(event.recordingReminderCount, 1);
    assert.ok(event.recordingReminderSentAt);

    // In-app mirror for the provider team (D4.5).
    const creatorNote = await db.Notification.findOne({
      where: {
        serviceProviderId: provider.id,
        tag: "event_recording",
      },
    });
    assert.ok(creatorNote, "expected an in-app reminder for the provider");
    assert.equal(
      creatorNote.metadata?.templateKey,
      "event.recordingReminder",
    );

    // Same instant again — no duplicate within the cadence window.
    const duplicate = await runRecordingReminders({
      now: new Date("2026-12-20T12:00:00.000Z"),
      deliverReminder,
      deliverEscalation,
    });
    assert.equal(duplicate.remindersSent, 0);
    assert.equal(reminders.length, 1);

    // 2026-12-23T12:00Z — ended ~4.5 days ago and >72h since the first
    // reminder: the second (final) reminder is due.
    const second = await runRecordingReminders({
      now: new Date("2026-12-23T12:00:00.000Z"),
      deliverReminder,
      deliverEscalation,
    });
    assert.equal(second.remindersSent, 1);
    assert.equal(reminders.length, 2);
    assert.equal(reminders[1].reminderNumber, 2);
    assert.equal(reminders[1].isFinalReminder, true);

    await event.reload();
    assert.equal(event.recordingReminderCount, 2);

    // Both reminders sent — no third reminder, ever.
    const third = await runRecordingReminders({
      now: new Date("2026-12-30T12:00:00.000Z"),
      deliverReminder,
      deliverEscalation,
    });
    assert.equal(third.remindersSent, 0);
    assert.equal(reminders.length, 2);
  });

  it("escalates to admins after both reminders and re-escalates every 14 days", async () => {
    const { provider } = await createProvider({
      email: "escalation-provider@e2e.test",
    });
    const event = await createStoredEvent({
      title: "Escalation session",
      serviceProviderId: provider.id,
      eventDate: "2026-12-08",
      recordingReminderCount: 2,
      recordingReminderSentAt: new Date("2026-12-11T12:00:00.000Z"),
    });

    const escalations = [];
    const deliverEscalation = async (target, meta) => {
      escalations.push({ eventId: target.id, daysOverdue: meta.daysOverdue });
      return true;
    };

    const first = await runRecordingReminders({
      now: new Date("2026-12-20T12:00:00.000Z"),
      deliverReminder: async () => true,
      deliverEscalation,
    });
    assert.equal(first.escalationsSent, 1);
    assert.equal(escalations.length, 1);
    assert.ok(escalations[0].daysOverdue >= 7);

    await event.reload();
    assert.ok(event.recordingEscalatedAt);

    const adminNote = await db.Notification.findOne({
      where: { isAdmin: true, tag: "event_recording" },
    });
    assert.ok(adminNote, "expected an in-app escalation for admins");
    assert.equal(adminNote.metadata?.templateKey, "event.recordingEscalated");

    // No re-escalation inside the 14-day window.
    const duplicate = await runRecordingReminders({
      now: new Date("2026-12-20T12:00:00.000Z"),
      deliverReminder: async () => true,
      deliverEscalation,
    });
    assert.equal(duplicate.escalationsSent, 0);

    // Re-escalation once 14 days have passed.
    const reEscalated = await runRecordingReminders({
      now: new Date("2027-01-05T12:00:00.000Z"),
      deliverReminder: async () => true,
      deliverEscalation,
    });
    assert.equal(reEscalated.escalationsSent, 1);
    assert.equal(escalations.length, 2);
  });

  it("skips events that already have a recording or have not ended yet", async () => {
    const { provider } = await createProvider({
      email: "skip-provider@e2e.test",
    });
    await createStoredEvent({
      title: "Has recording",
      serviceProviderId: provider.id,
      eventDate: "2026-12-18",
      recordingUrl: "https://example.com/recordings/done",
      recordingPublishedAt: new Date("2026-12-19T10:00:00.000Z"),
    });
    // Completed but the end-of-day has not passed yet at `now`.
    await createStoredEvent({
      title: "Not ended yet",
      serviceProviderId: provider.id,
      eventDate: "2026-12-20",
    });

    const reminders = [];
    const summary = await runRecordingReminders({
      now: new Date("2026-12-20T12:00:00.000Z"),
      deliverReminder: async (target) => {
        reminders.push(target.id);
        return true;
      },
      deliverEscalation: async () => true,
    });
    assert.equal(summary.remindersSent, 0);
    assert.equal(summary.escalationsSent, 0);
    assert.equal(reminders.length, 0);
  });

  it("reminds the admin creator of platform-hosted events via the admin inbox", async () => {
    const admin = await createAdmin({ email: "platform-creator@e2e.test" });
    await createStoredEvent({
      title: "Platform session",
      serviceProviderId: null,
      createdByUserId: admin.user.id,
      eventDate: "2026-12-18",
    });

    const reminders = [];
    const summary = await runRecordingReminders({
      now: new Date("2026-12-20T12:00:00.000Z"),
      deliverReminder: async (target, contact) => {
        reminders.push({ eventId: target.id, email: contact.email });
        return true;
      },
      deliverEscalation: async () => true,
    });
    assert.equal(summary.remindersSent, 1);
    assert.equal(reminders[0].email, "platform-creator@e2e.test");

    // Platform creators are admins: the in-app mirror lands in the admin inbox.
    const adminNote = await db.Notification.findOne({
      where: { isAdmin: true, tag: "event_recording" },
    });
    assert.ok(adminNote);
    assert.equal(adminNote.metadata?.templateKey, "event.recordingReminder");
  });
});

describe("E2E: manual recording reminder (ADR-ENG-EVENTS-RECORDING-01 D4.2)", () => {
  it("sends immediately at service level, caps the count and mirrors in-app", async () => {
    const { provider } = await createProvider({
      email: "manual-provider@e2e.test",
    });
    const event = await createStoredEvent({
      title: "Manual reminder session",
      serviceProviderId: provider.id,
      eventDate: "2026-12-18",
    });

    const reminders = [];
    const result = await sendManualRecordingReminder(event.id, {
      deliverReminder: async (target, contact, meta) => {
        reminders.push({ email: contact.email, meta });
        return true;
      },
    });
    assert.deepEqual(result, { sent: true });
    assert.equal(reminders.length, 1);
    assert.equal(reminders[0].email, "manual-provider@e2e.test");

    await event.reload();
    assert.equal(event.recordingReminderCount, 1);
    assert.ok(event.recordingReminderSentAt);

    const note = await db.Notification.findOne({
      where: { serviceProviderId: provider.id, tag: "event_recording" },
    });
    assert.ok(note);
    assert.equal(note.metadata?.templateKey, "event.recordingReminder");

    // The automatic cap still holds: count never exceeds 2.
    await event.update({ recordingReminderCount: 2 });
    const capped = await sendManualRecordingReminder(event.id, {
      deliverReminder: async () => true,
    });
    assert.deepEqual(capped, { sent: true });
    await event.reload();
    assert.equal(event.recordingReminderCount, 2);
  });

  it("refuses when the recording exists or the event is unknown", async () => {
    const { provider } = await createProvider({
      email: "manual-refuse-provider@e2e.test",
    });
    const withRecording = await createStoredEvent({
      serviceProviderId: provider.id,
      recordingUrl: "https://example.com/recordings/present",
    });
    const refused = await sendManualRecordingReminder(withRecording.id, {
      deliverReminder: async () => true,
    });
    assert.deepEqual(refused, { sent: false, reason: "recording_not_missing" });

    const missing = await sendManualRecordingReminder(999999, {
      deliverReminder: async () => true,
    });
    assert.deepEqual(missing, { sent: false, reason: "not_found" });
  });

  it("exposes the endpoint to admins only and validates the event state", async () => {
    const admin = await createAdmin();
    const provider = await createProvider({
      email: "manual-http-provider@e2e.test",
    });
    const client = await createClient();
    const event = await createStoredEvent({
      title: "HTTP manual session",
      serviceProviderId: provider.provider.id,
      eventDate: "2026-12-18",
    });
    const hashedId = hashIdUtil.hashIdEncode(event.id);

    const asProvider = await request(app)
      .post(`/api/events/admin/${hashedId}/recording-reminder`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(asProvider.status, 403);

    const asClient = await request(app)
      .post(`/api/events/admin/${hashedId}/recording-reminder`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(asClient.status, 403);

    const anonymous = await request(app).post(
      `/api/events/admin/${hashedId}/recording-reminder`,
    );
    assert.equal(anonymous.status, 401);

    // Unknown but well-formed id → 404.
    const unknownId = hashIdUtil.hashIdEncode(999999);
    const unknown = await request(app)
      .post(`/api/events/admin/${unknownId}/recording-reminder`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(unknown.status, 404);

    // Recording already present → 422.
    await event.update({
      recordingUrl: "https://example.com/recordings/present",
    });
    const already = await request(app)
      .post(`/api/events/admin/${hashedId}/recording-reminder`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(already.status, 422);
  });
});

describe("E2E: recordings pending count and admin filter (D2/D4.2)", () => {
  it("counts only events whose reminders are exhausted and recording missing", async () => {
    const providerAccount = await createProvider({
      email: "count-provider@e2e.test",
    });
    const { provider } = providerAccount;
    await createStoredEvent({
      title: "Pending escalation",
      serviceProviderId: provider.id,
      recordingReminderCount: 2,
    });
    await createStoredEvent({
      title: "Early reminder stage",
      serviceProviderId: provider.id,
      recordingReminderCount: 1,
    });
    await createStoredEvent({
      title: "Resolved",
      serviceProviderId: provider.id,
      recordingReminderCount: 2,
      recordingUrl: "https://example.com/recordings/resolved",
    });

    assert.equal(await countRecordingsPendingEscalation(), 1);

    const admin = await createAdmin();
    const res = await request(app)
      .get("/api/events/admin/recordings-pending-count")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 1);

    const asProvider = await request(app)
      .get("/api/events/admin/recordings-pending-count")
      .set("Authorization", `Bearer ${providerAccount.token}`);
    assert.equal(asProvider.status, 403);
  });

  it("filters the admin list with recordingsPending=true", async () => {
    const admin = await createAdmin();
    const { provider } = await createProvider({
      email: "filter-provider@e2e.test",
    });
    const pending = await createStoredEvent({
      title: "Filter pending session",
      serviceProviderId: provider.id,
      status: "completed",
    });
    await createStoredEvent({
      title: "Filter resolved session",
      serviceProviderId: provider.id,
      status: "completed",
      recordingUrl: "https://example.com/recordings/filtered",
      recordingPublishedAt: new Date("2026-12-19T10:00:00.000Z"),
    });
    await createStoredEvent({
      title: "Filter upcoming session",
      serviceProviderId: provider.id,
      status: "active",
      eventDate: "2027-01-20",
      registrationDeadline: "2027-01-18",
    });

    const res = await request(app)
      .get("/api/events/admin?recordingsPending=true")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(res.status, 200);
    const titles = res.body.data.map((item) => item.title);
    assert.ok(titles.includes("Filter pending session"));
    assert.ok(!titles.includes("Filter resolved session"));
    assert.ok(!titles.includes("Filter upcoming session"));

    const invalid = await request(app)
      .get("/api/events/admin?recordingsPending=maybe")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(invalid.status, 422);

    // The pending event is hash-id serialized like every other list row.
    const row = res.body.data.find(
      (item) => item.title === "Filter pending session",
    );
    assert.equal(row.id, hashIdUtil.hashIdEncode(pending.id));
  });
});

describe("E2E: recording published in-app notification (D4.5)", () => {
  it("notifies confirmed registrants with accounts when the recording is published", async () => {
    const admin = await createAdmin();
    const client = await createClient({
      email: "recording-client@e2e.test",
    });

    // Active future event created through the API so registration is open.
    const created = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        title: "Publish notification session",
        description: DESCRIPTION,
        eventDate: "2027-01-20",
        startTime: "18:00",
        endTime: "19:00",
        registrationDeadline: "2027-01-18",
        eventLink: "https://meet.example.com/publish-notification",
        capacity: 20,
        timezone: "Europe/Berlin",
      });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const eventId = created.body.id;

    const registered = await request(app)
      .post(`/api/events/${eventId}/register`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({ profession: "Student" });
    assert.equal(registered.status, 201, JSON.stringify(registered.body));

    // Guest registration (no account) — email-only, no in-app row.
    const guest = await request(app)
      .post(`/api/events/${eventId}/register`)
      .send({
        name: "Guest Attendee",
        profession: "Engineer",
        email: "recording-guest@example.com",
      });
    assert.equal(guest.status, 201, JSON.stringify(guest.body));

    const published = await request(app)
      .put(`/api/events/admin/${eventId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ recordingUrl: "https://example.com/recordings/published" });
    assert.equal(published.status, 200, JSON.stringify(published.body));

    const notes = await db.Notification.findAll({
      where: { tag: "event_recording" },
    });
    const clientNote = notes.find(
      (note) => note.userId === client.user.id,
    );
    assert.ok(clientNote, "expected an in-app row for the registered client");
    assert.equal(
      clientNote.metadata?.templateKey,
      "event.recordingPublished",
    );
    assert.equal(clientNote.url, `/events/${eventId}`);
    // Guests never receive in-app rows.
    assert.equal(
      notes.filter((note) => note.userId && note.userId !== client.user.id)
        .length,
      0,
    );
  });
});

describe("E2E: recording URL validation is HTTPS-strict (ADR-ENG-EVENTS-RECORDING-01 D3)", () => {
  const validPayload = (overrides = {}) => ({
    title: "HTTPS recording validation session",
    description: DESCRIPTION,
    eventDate: "2027-01-20",
    startTime: "18:00",
    endTime: "19:00",
    registrationDeadline: "2027-01-18",
    eventLink: "https://meet.example.com/https-recording-validation",
    capacity: 20,
    timezone: "Europe/Berlin",
    ...overrides,
  });

  it("accepts an https recording URL on create and on update", async () => {
    const { token } = await createProvider({
      email: "https-accept-provider@e2e.test",
    });

    const created = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${token}`)
      .send(
        validPayload({ recordingUrl: "https://zoom.us/rec/share/abc123" }),
      );
    assert.equal(created.status, 201, JSON.stringify(created.body));
    assert.equal(created.body.recordingUrl, "https://zoom.us/rec/share/abc123");

    const updated = await request(app)
      .put(`/api/events/provider/${created.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ recordingUrl: "https://drive.google.com/file/d/xyz/view" });
    assert.equal(updated.status, 200, JSON.stringify(updated.body));
    assert.equal(
      updated.body.recordingUrl,
      "https://drive.google.com/file/d/xyz/view",
    );
  });

  it("rejects an http recording URL on create and on update with a clear HTTPS message", async () => {
    const { token } = await createProvider({
      email: "http-reject-provider@e2e.test",
    });

    const created = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${token}`)
      .send(
        validPayload({ recordingUrl: "http://zoom.us/rec/share/abc123" }),
      );
    assert.equal(created.status, 422);
    const createError = errorFor(created, "recordingUrl");
    assert.ok(createError, "expected a recordingUrl field error on create");
    assert.match(createError.msg, /https/i);

    const valid = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${token}`)
      .send(validPayload({ title: "HTTP update rejection session" }));
    assert.equal(valid.status, 201, JSON.stringify(valid.body));

    const updated = await request(app)
      .put(`/api/events/provider/${valid.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ recordingUrl: "http://example.com/recordings/insecure" });
    assert.equal(updated.status, 422);
    const updateError = errorFor(updated, "recordingUrl");
    assert.ok(updateError, "expected a recordingUrl field error on update");
    assert.match(updateError.msg, /https/i);
  });

  it("rejects malformed URLs, schemeless values and non-https schemes", async () => {
    const { token } = await createProvider({
      email: "malformed-reject-provider@e2e.test",
    });
    const valid = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${token}`)
      .send(validPayload({ title: "Malformed recording session" }));
    assert.equal(valid.status, 201, JSON.stringify(valid.body));

    for (const recordingUrl of [
      "not-a-url",
      "ftp://example.com/recordings/ftp",
      "example.com/recordings/no-scheme",
      "https://",
    ]) {
      const res = await request(app)
        .put(`/api/events/provider/${valid.body.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ recordingUrl });
      assert.equal(res.status, 422, `expected 422 for ${recordingUrl}`);
      const error = errorFor(res, "recordingUrl");
      assert.ok(
        error,
        `expected a recordingUrl field error for ${recordingUrl}`,
      );
      assert.match(error.msg, /https/i);
    }
  });
});
