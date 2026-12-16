import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import eventEmailService from "../../src/modules/events/eventEmail.service.js";

const EVENT_DESCRIPTION =
  "A complete walkthrough of the student visa process, required documents and common rejection reasons. Bring your questions for the live Q&A.";

async function createPublicEvent(overrides = {}) {
  const event = await db.ProviderEvent.create({
    title: "Abuse-control event",
    description: EVENT_DESCRIPTION,
    eventDate: "2027-06-20",
    startTime: "18:00",
    endTime: "19:00",
    timezone: "Europe/Berlin",
    registrationDeadline: "2027-06-18",
    eventLink: "https://meet.example.com/abuse-control",
    capacity: 20,
    status: "active",
    ...overrides,
  });
  return { event, publicId: hashIdUtil.hashIdEncode(event.id) };
}

function registerRequest(publicId, payload) {
  return request(app)
    .post(`/api/events/${publicId}/register`)
    .send(payload);
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("SEC-16: public event registration abuse controls", () => {
  it("throttles repeated anonymous registration attempts per IP", async () => {
    const { publicId } = await createPublicEvent();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const res = await registerRequest(publicId, {
        name: "Abuse Tester",
        profession: "Engineer",
      });
      assert.equal(res.status, 422);
    }

    const blocked = await registerRequest(publicId, {
      name: "Abuse Tester",
      profession: "Engineer",
      email: "blocked@example.com",
    });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.success, false);
    assert.ok(blocked.headers["retry-after"]);
  });

  it("caps repeated registration for one email and event and returns one generic response", async () => {
    const { publicId } = await createPublicEvent();
    const payload = {
      name: "Carla Client",
      profession: "Student",
      email: "carla-abuse@example.com",
    };

    const first = await registerRequest(publicId, payload);
    assert.equal(first.status, 201);
    assert.deepEqual(first.body, {
      success: true,
      email: "carla-abuse@example.com",
    });

    const duplicate = await registerRequest(publicId, payload);
    assert.equal(duplicate.status, 201);
    assert.deepEqual(duplicate.body, first.body);

    for (let attempt = 3; attempt <= 5; attempt += 1) {
      const res = await registerRequest(publicId, payload);
      assert.equal(res.status, 201);
      assert.deepEqual(res.body, first.body);
    }

    const blocked = await registerRequest(publicId, payload);
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers["retry-after"]);
  });

  it("enforces event capacity consistently for new and existing emails", async () => {
    const { event, publicId } = await createPublicEvent({ capacity: 2 });

    const first = await registerRequest(publicId, {
      name: "First Attendee",
      profession: "Student",
      email: "first-attendee@example.com",
    });
    assert.equal(first.status, 201);

    const second = await registerRequest(publicId, {
      name: "Second Attendee",
      profession: "Engineer",
      email: "second-attendee@example.com",
    });
    assert.equal(second.status, 201);

    const third = await registerRequest(publicId, {
      name: "Third Attendee",
      profession: "Teacher",
      email: "third-attendee@example.com",
    });
    assert.equal(third.status, 409);

    const existingAfterFull = await registerRequest(publicId, {
      name: "Second Attendee",
      profession: "Engineer",
      email: "second-attendee@example.com",
    });
    assert.equal(existingAfterFull.status, 409);
    assert.deepEqual(existingAfterFull.body, third.body);

    await event.reload();
    assert.equal(event.registeredCount, 2);
  });

  it("dedupes confirmation emails per event and email and targets only confirmed registrants", async () => {
    const { event } = await createPublicEvent();
    const sent = [];
    const transport = {
      add: async (name, payload) => sent.push({ name, payload }),
    };
    const registration = {
      name: "Carla",
      email: "carla-confirm@example.com",
      confirmationSentAt: null,
      update: async (values) => Object.assign(registration, values),
    };

    const first = await eventEmailService.sendRegistrationConfirmation(
      event,
      registration,
      { transport },
    );
    const duplicate = await eventEmailService.sendRegistrationConfirmation(
      event,
      registration,
      { transport },
    );
    assert.equal(first, true);
    assert.equal(duplicate, false);
    assert.equal(sent.length, 1);

    sent.length = 0;
    const cancelled = await eventEmailService.notifyEventCancelled(
      event,
      [
        { name: "Carla", email: "carla-notify@example.com", status: "confirmed" },
        { name: "Cancelled", email: "cancelled@example.com", status: "cancelled" },
      ],
      { transport },
    );
    assert.equal(cancelled.recipients, 1);
    assert.equal(cancelled.queued, 1);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].payload.to, "carla-notify@example.com");

    sent.length = 0;
    for (let i = 0; i < 4; i += 1) {
      await eventEmailService.notifyEventUpdated(
        event,
        [{ name: "Carla", email: "carla-notify@example.com", status: "confirmed" }],
        { transport },
      );
    }
    assert.equal(sent.length, 3);
  });
});
