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

const PROVIDER_PASSWORD = "Provider@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "event-publish@e2e.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Event Publish Provider",
    about: "A provider used by the event publish tests.",
    description: "A provider used by the event publish tests.",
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
        role: "service_provider_root",
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );

  await permissionServices.initPermissions(
    user.id,
    roleTemplates.service_provider_root,
  );

  return {
    provider,
    user,
    token: tokenFor(user, {
      role: "service_provider_root",
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
}

const validEvent = {
  title: "How to apply for a German student visa",
  description:
    "A complete walkthrough of the student visa process, required documents and common rejection reasons. Bring your questions.",
  eventDate: "2027-01-20",
  startTime: "18:00",
  registrationDeadline: "2027-01-18",
  eventLink: "https://meet.google.com/abc-defg-hij",
  capacity: 100,
  timezone: "Europe/Berlin",
};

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

describe("E2E: provider event publishing", () => {
  it("publishes an event when only the required fields are sent", async () => {
    const provider = await createProvider();

    const res = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(validEvent);

    assert.equal(res.status, 201);
    assert.equal(res.body.title, validEvent.title);
    assert.equal(res.body.thumbnail, null);
    assert.equal(res.body.notes, null);
  });

  it("accepts the provider form's empty optional values on create", async () => {
    const provider = await createProvider();

    // MyEvents.jsx posts the whole form object, including untouched optional
    // inputs. Before the fix these empty strings reached isURL() and answered
    // with express-validator's default "Invalid value" message.
    const res = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        ...validEvent,
        thumbnail: "",
        notes: "",
        recordingUrl: "",
        timezone: "Europe/Berlin",
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.thumbnail, null);
    assert.equal(res.body.notes, null);
    assert.equal(res.body.recordingUrl, null);

    const stored = await db.ProviderEvent.findOne({
      where: { title: validEvent.title },
    });
    assert.ok(stored);
    assert.equal(stored.thumbnail, null);
    assert.equal(stored.notes, null);
    assert.equal(stored.recordingUrl, null);
  });

  it("returns actionable field messages instead of 'Invalid value'", async () => {
    const provider = await createProvider();

    const res = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        ...validEvent,
        title: "No",
        description: "Too short",
        eventDate: "",
        startTime: "25:99",
        registrationDeadline: "",
        eventLink: "",
        capacity: 0,
      });

    assert.equal(res.status, 422);
    const errors = fieldErrors(res);
    assert.ok(errors.length > 0, "field errors must be returned");

    const messages = errors.map((error) => error.msg);
    assert.ok(
      messages.every((message) => message !== "Invalid value"),
      `every field error needs a human readable message, got ${JSON.stringify(messages)}`,
    );

    for (const path of [
      "title",
      "description",
      "eventDate",
      "startTime",
      "registrationDeadline",
      "eventLink",
      "capacity",
    ]) {
      assert.ok(errorFor(res, path), `missing a field error for ${path}`);
    }
    assert.match(errorFor(res, "eventLink").msg, /link|url/i);
    assert.match(errorFor(res, "eventDate").msg, /date/i);
    assert.match(errorFor(res, "capacity").msg, /capacity/i);
  });

  it("updates an event with empty optional thumbnail, notes and recordingUrl", async () => {
    const provider = await createProvider();

    const created = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(validEvent);
    assert.equal(created.status, 201);

    const res = await request(app)
      .put(`/api/events/provider/${created.body.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        thumbnail: "",
        notes: "",
        recordingUrl: "",
        capacity: 120,
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.capacity, 120);
    assert.equal(res.body.thumbnail, null);
    assert.equal(res.body.notes, null);
    assert.equal(res.body.recordingUrl, null);
  });

  it("rejects an invalid recording link with a readable message", async () => {
    const provider = await createProvider();

    const created = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(validEvent);
    assert.equal(created.status, 201);

    const res = await request(app)
      .put(`/api/events/provider/${created.body.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ recordingUrl: "not-a-url" });

    assert.equal(res.status, 422);
    const error = errorFor(res, "recordingUrl");
    assert.ok(error);
    assert.notEqual(error.msg, "Invalid value");
    assert.match(error.msg, /recording|url/i);
  });

  it("rejects clearing the join link on update with a readable message", async () => {
    const provider = await createProvider();

    const created = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(validEvent);
    assert.equal(created.status, 201);

    const res = await request(app)
      .put(`/api/events/provider/${created.body.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ eventLink: "" });

    assert.equal(res.status, 422);
    const error = errorFor(res, "eventLink");
    assert.ok(error);
    assert.notEqual(error.msg, "Invalid value");
    assert.match(error.msg, /link/i);
  });

  it("keeps required event fields required", async () => {
    const provider = await createProvider();

    const res = await request(app)
      .post("/api/events/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ ...validEvent, eventLink: "", eventDate: "" });

    assert.equal(res.status, 422);
    assert.ok(errorFor(res, "eventLink"));
    assert.ok(errorFor(res, "eventDate"));
  });
});
