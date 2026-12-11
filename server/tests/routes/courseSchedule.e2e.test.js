import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import { applyTimelineSessionsMigrations } from "../../src/database/migrations/timelineSessionsMigrations.js";

const PROVIDER_PASSWORD = "Provider@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "course-schedule@e2e.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Course Schedule Provider",
    about: "A provider used by the course schedule tests.",
    description: "A provider used by the course schedule tests.",
    phoneNumber: "+4915112345678",
    email,
    type: "company",
    isVerified: true,
  });

  const user = await db.User.create(
    {
      firstName: "Cora",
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

async function firstSubcategory() {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return subcategory;
}

async function approveCategory(provider, subcategory) {
  return db.VerificationRequest.create({
    serviceProviderId: provider.provider.id,
    userId: provider.user.id,
    type: "category",
    relatedId: subcategory.categoryId,
    status: "approved",
  });
}

const cohort = {
  label: "Spring 2027 cohort",
  price: 450,
  maxParticipants: 12,
  startDate: "2027-03-01",
  endDate: "2027-03-05",
  deadlineDate: "2027-02-20",
  sessions: [
    { date: "2027-03-01", start: "09:00", end: "13:00" },
    { date: "2027-03-03", start: "09:00", end: "12:30" },
    { date: "2027-03-05", start: "10:00", end: "16:00" },
  ],
};

function servicePayload(subcategory, timelines = [cohort]) {
  return {
    title: "German for professionals",
    description:
      "A four-day intensive German course for professionals moving to Germany.",
    type: "timeline",
    subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
    status: "draft",
    deliveryMode: "online",
    variants: JSON.stringify([]),
    timelines: JSON.stringify(timelines),
  };
}

const fieldErrors = (res) => {
  const errors = res.body?.message?.errors;
  return Array.isArray(errors) ? errors : [];
};

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

describe("E2E: course cohort timetable", () => {
  it("applies the sessions migration to the timelines table", async () => {
    await applyTimelineSessionsMigrations();
    const [columns] = await sequelize.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'timelines' AND column_name = 'sessions'`,
    );
    assert.equal(columns.length, 1);
  });

  it("stores the exact days and hours for every cohort", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(servicePayload(subcategory));

    assert.equal(res.status, 201, JSON.stringify(res.body));

    const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
    const stored = await db.Timeline.findOne({ where: { serviceId } });
    assert.ok(stored);
    assert.deepEqual(stored.sessions, cohort.sessions);

    const detail = await request(app)
      .get(`/api/service/provider/services/${res.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(detail.status, 200, JSON.stringify(detail.body));
    const timeline = detail.body.timelines[0];
    assert.equal(timeline.sessions.length, 3);
    assert.deepEqual(timeline.sessions[1], cohort.sessions[1]);
  });

  it("keeps the timetable when a draft is updated", async () => {
    const provider = await createProvider({ email: "course-update@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const created = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(servicePayload(subcategory));
    assert.equal(created.status, 201, JSON.stringify(created.body));

    const nextSessions = [
      { date: "2027-03-02", start: "08:30", end: "11:00" },
      { date: "2027-03-04", start: "08:30", end: "11:00" },
    ];

    const updated = await request(app)
      .put(`/api/service/provider/services/update/${created.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send(
        servicePayload(subcategory, [
          {
            ...cohort,
            startDate: "2027-03-02",
            endDate: "2027-03-04",
            sessions: nextSessions,
          },
        ]),
      );

    assert.equal(updated.status, 200, JSON.stringify(updated.body));

    const serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    const stored = await db.Timeline.findOne({ where: { serviceId } });
    assert.deepEqual(stored.sessions, nextSessions);
  });

  it("rejects a session outside the cohort dates with a named message", async () => {
    const provider = await createProvider({ email: "course-invalid@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(
        servicePayload(subcategory, [
          {
            ...cohort,
            sessions: [
              { date: "2027-03-09", start: "09:00", end: "13:00" },
            ],
          },
        ]),
      );

    assert.equal(res.status, 422, JSON.stringify(res.body));
    const error = fieldErrors(res)[0];
    assert.match(error.msg, /after the cohort end date/);
  });

  it("rejects a session that ends before it starts", async () => {
    const provider = await createProvider({ email: "course-order@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(
        servicePayload(subcategory, [
          {
            ...cohort,
            sessions: [
              { date: "2027-03-01", start: "13:00", end: "09:00" },
            ],
          },
        ]),
      );

    assert.equal(res.status, 422, JSON.stringify(res.body));
    const error = fieldErrors(res)[0];
    assert.match(error.msg, /must end after it starts/);
  });

  it("rejects two sessions on the same cohort day", async () => {
    const provider = await createProvider({ email: "course-duplicate@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(
        servicePayload(subcategory, [
          {
            ...cohort,
            sessions: [
              { date: "2027-03-01", start: "09:00", end: "10:00" },
              { date: "2027-03-01", start: "11:00", end: "12:00" },
            ],
          },
        ]),
      );

    assert.equal(res.status, 422, JSON.stringify(res.body));
    const error = fieldErrors(res)[0];
    assert.match(error.msg, /one session per day/i);
  });
});
