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

const PROVIDER_PASSWORD = "Provider@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "service-creation@e2e.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Service Creation Provider",
    about: "A provider used by the service creation tests.",
    description: "A provider used by the service creation tests.",
    phoneNumber: "+4915112345678",
    email,
    type: "company",
    isVerified: true,
  });

  const user = await db.User.create(
    {
      firstName: "Sara",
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

const blankCohort = {
  label: "",
  price: "",
  maxParticipants: 1,
  deadlineDate: "",
  startDate: "",
  endDate: "",
  sessions: [],
};

const blankPackage = { label: "", price: "", deliveryTime: "" };

const oneTimeForm = (subcategory, overrides = {}) => ({
  title: "Relocation kickoff call",
  description:
    "A focused relocation kickoff call with a written action plan and follow-up resources for your move to Germany.",
  type: "oneTime",
  subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
  status: "review",
  deliveryMode: "online",
  requirements: JSON.stringify(["CV", "Current address"]),
  variants: JSON.stringify([
    { label: "Standard call", price: 89, deliveryTime: 3 },
  ]),
  // Simulates a provider who selected Course first and then switched to
  // Service: the leftover blank cohort must not be validated or stored.
  timelines: JSON.stringify([blankCohort]),
  ...overrides,
});

const validCohort = {
  label: "Spring 2027 cohort",
  price: 450,
  maxParticipants: 12,
  deadlineDate: "2027-02-20",
  startDate: "2027-03-01",
  endDate: "2027-03-05",
  sessions: [
    { date: "2027-03-01", start: "09:00", end: "13:00" },
    { date: "2027-03-05", start: "10:00", end: "16:00" },
  ],
};

const courseForm = (subcategory, timelines = [validCohort], overrides = {}) => ({
  title: "German for professionals",
  description:
    "A five-day intensive German course for professionals moving to Germany.",
  type: "timeline",
  subcategoryId: hashIdUtil.hashIdEncode(subcategory.id),
  status: "draft",
  deliveryMode: "online",
  // Simulates a provider who picked Service first and then switched to Course.
  variants: JSON.stringify([blankPackage]),
  timelines: JSON.stringify(timelines),
  sessions: JSON.stringify([]),
  meetingLink: "",
  ...overrides,
});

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

describe("E2E: one-time service creation", () => {
  it("creates a one-time service from multipart wizard data even with a leftover blank cohort", async () => {
    const provider = await createProvider();
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const form = oneTimeForm(subcategory);
    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(form);

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);

    const service = await db.Service.findByPk(serviceId);
    assert.ok(service);
    assert.equal(service.type, "oneTime");
    assert.equal(service.status, "pending");
    assert.equal(service.deliveryMode, "online");
    assert.deepEqual(service.requirements, ["CV", "Current address"]);
    assert.deepEqual(service.sessions, []);
    assert.equal(service.meetingLink, null);

    const variants = await db.Variant.findAll({ where: { serviceId } });
    assert.equal(variants.length, 1);
    assert.equal(variants[0].label, "Standard call");
    assert.equal(Number(variants[0].price), 89);
    assert.equal(variants[0].deliveryTime, 3);
    assert.equal(await db.Timeline.count({ where: { serviceId } }), 0);

    const profile = await request(app)
      .get(`/api/service/provider/services/${res.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`);

    assert.equal(profile.status, 200, JSON.stringify(profile.body));
    assert.equal(profile.body.variants.length, 1);
    assert.equal(profile.body.variants[0].label, "Standard call");
    assert.deepEqual(profile.body.sessions, []);
    assert.equal(profile.body.meetingLink, null);
    assert.equal(profile.body.sessionCount, 0);
    assert.equal(profile.body.totalHours, 0);
  });

  it("reports only package errors when a one-time service has invalid variants", async () => {
    const provider = await createProvider({ email: "invalid-one-time@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        oneTimeForm(subcategory, {
          variants: JSON.stringify([
            { label: "ab", price: 0, deliveryTime: -1 },
          ]),
        }),
      );

    assert.equal(res.status, 422, JSON.stringify(res.body));
    const errors = fieldErrors(res);
    assert.ok(errors.length >= 3, JSON.stringify(errors));
    assert.ok(
      errors.every((error) => error.path.startsWith("variants[0].")),
      JSON.stringify(errors),
    );
    assert.ok(
      errors.every((error) => !error.path.startsWith("timelines")),
      JSON.stringify(errors),
    );
    const byPath = Object.fromEntries(errors.map((error) => [error.path, error.msg]));
    assert.match(byPath["variants[0].label"], /3-100 characters/);
    assert.match(byPath["variants[0].price"], /at least 1/);
    assert.match(byPath["variants[0].deliveryTime"], /0 or more days/);
  });

  it("rejects a one-time service with a missing package name", async () => {
    const provider = await createProvider({ email: "missing-name@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        oneTimeForm(subcategory, {
          variants: JSON.stringify([
            { label: "   ", price: 89, deliveryTime: 3 },
          ]),
        }),
      );

    assert.equal(res.status, 422, JSON.stringify(res.body));
    const errors = fieldErrors(res);
    const labelErrors = errors.filter(
      (error) => error.path === "variants[0].label",
    );
    assert.equal(labelErrors.length, 1, JSON.stringify(errors));
    assert.match(labelErrors[0].msg, /package name is required/i);
    assert.ok(errors.every((error) => !error.path.startsWith("timelines")));
  });

  it("rejects duplicate package names ignoring case and whitespace", async () => {
    const provider = await createProvider({ email: "duplicate-names@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        oneTimeForm(subcategory, {
          variants: JSON.stringify([
            { label: "Basic call", price: 89, deliveryTime: 3 },
            { label: " basic CALL ", price: 99, deliveryTime: 2 },
          ]),
        }),
      );

    assert.equal(res.status, 422, JSON.stringify(res.body));
    const errors = fieldErrors(res);
    assert.equal(errors.length, 1, JSON.stringify(errors));
    assert.equal(errors[0].path, "variants[1].label");
    assert.match(errors[0].msg, /package names must be unique/i);
  });

  it("trims stored package names when creating a one-time service", async () => {
    const provider = await createProvider({ email: "trimmed-names@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        oneTimeForm(subcategory, {
          variants: JSON.stringify([
            { label: "  Basic call  ", price: 89, deliveryTime: 3 },
            { label: "Premium call", price: 129, deliveryTime: 1 },
          ]),
        }),
      );

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
    const variants = await db.Variant.findAll({
      where: { serviceId },
      order: [["id", "ASC"]],
    });
    assert.deepEqual(
      variants.map((variant) => variant.label),
      ["Basic call", "Premium call"],
    );
  });

  it("rejects blank and duplicate package names when editing a one-time service", async () => {
    const provider = await createProvider({
      email: "update-invalid-names@e2e.test",
    });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const created = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(oneTimeForm(subcategory, { status: "draft" }));
    assert.equal(created.status, 201, JSON.stringify(created.body));

    const blankRes = await request(app)
      .put(`/api/service/provider/services/update/${created.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        oneTimeForm(subcategory, {
          variants: JSON.stringify([
            { label: "   ", price: 89, deliveryTime: 3 },
          ]),
        }),
      );

    assert.equal(blankRes.status, 422, JSON.stringify(blankRes.body));
    const blankErrors = fieldErrors(blankRes);
    assert.equal(blankErrors.length, 1, JSON.stringify(blankErrors));
    assert.equal(blankErrors[0].path, "variants[0].label");
    assert.match(blankErrors[0].msg, /package name is required/i);

    const duplicateRes = await request(app)
      .put(`/api/service/provider/services/update/${created.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        oneTimeForm(subcategory, {
          variants: JSON.stringify([
            { label: "Premium call", price: 129, deliveryTime: 1 },
            { label: " premium CALL ", price: 89, deliveryTime: 3 },
          ]),
        }),
      );

    assert.equal(duplicateRes.status, 422, JSON.stringify(duplicateRes.body));
    const duplicateErrors = fieldErrors(duplicateRes);
    assert.equal(duplicateErrors.length, 1, JSON.stringify(duplicateErrors));
    assert.equal(duplicateErrors[0].path, "variants[1].label");
    assert.match(duplicateErrors[0].msg, /package names must be unique/i);
  });

  it("requires at least one package for a one-time service", async () => {
    const provider = await createProvider({ email: "empty-variants@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(oneTimeForm(subcategory, { variants: JSON.stringify([]) }));

    assert.equal(res.status, 422, JSON.stringify(res.body));
    const errors = fieldErrors(res);
    assert.ok(
      errors.some((error) => /at least one package/i.test(error.msg)),
      JSON.stringify(errors),
    );
    assert.ok(
      errors.every((error) => !error.path.startsWith("timelines")),
      JSON.stringify(errors),
    );
  });

  it("ignores session calendar and meeting-link fields on one-time services", async () => {
    const provider = await createProvider({ email: "no-sessions@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        oneTimeForm(subcategory, {
          sessions: JSON.stringify([
            { date: "2027-02-31", start: "09:00", end: "10:00" },
          ]),
          meetingLink: "meet.example.com/room",
        }),
      );

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
    const service = await db.Service.findByPk(serviceId);
    assert.deepEqual(service.sessions, []);
    assert.equal(service.meetingLink, null);

    const profile = await request(app)
      .get(`/api/service/provider/services/${res.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(profile.status, 200, JSON.stringify(profile.body));
    assert.deepEqual(profile.body.sessions, []);
    assert.equal(profile.body.meetingLink, null);
    assert.equal(profile.body.sessionCount, 0);
  });

  it("updates a one-time service without validating leftover cohort data", async () => {
    const provider = await createProvider({ email: "update-one-time@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const created = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(oneTimeForm(subcategory, { status: "draft" }));
    assert.equal(created.status, 201, JSON.stringify(created.body));

    const updated = await request(app)
      .put(`/api/service/provider/services/update/${created.body.data.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        oneTimeForm(subcategory, {
          title: "Updated relocation kickoff call",
          variants: JSON.stringify([
            { label: "  Premium call  ", price: 129, deliveryTime: 1 },
            { label: "Standard call", price: 89, deliveryTime: 3 },
          ]),
          sessions: JSON.stringify([
            { date: "2027-04-12", start: "11:00", end: "12:30" },
          ]),
          meetingLink: "https://meet.example.com/stale",
        }),
      );

    assert.equal(updated.status, 200, JSON.stringify(updated.body));
    const serviceId = hashIdUtil.hashIdDecode(created.body.data.id);
    const service = await db.Service.findByPk(serviceId);
    assert.equal(service.title, "Updated relocation kickoff call");
    assert.deepEqual(service.sessions, []);
    assert.equal(service.meetingLink, null);
    const variants = await db.Variant.findAll({
      where: { serviceId },
      order: [["id", "ASC"]],
    });
    assert.deepEqual(
      variants.map((variant) => variant.label),
      ["Premium call", "Standard call"],
    );
    assert.equal(await db.Timeline.count({ where: { serviceId } }), 0);
  });
});

describe("E2E: standalone variant creation on a one-time service", () => {
  it("requires a trimmed unique package name against active variants", async () => {
    const provider = await createProvider({
      email: "variant-create@e2e.test",
    });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const created = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(oneTimeForm(subcategory, { status: "draft" }));
    assert.equal(created.status, 201, JSON.stringify(created.body));

    const serviceId = created.body.data.id;
    const payload = {
      serviceId,
      label: "  Standard CALL ",
      price: 99,
      deliveryTime: 2,
    };

    const duplicate = await request(app)
      .post("/api/service/variant/provider/createNewVariant")
      .set("Authorization", `Bearer ${provider.token}`)
      .send(payload);
    assert.equal(duplicate.status, 422, JSON.stringify(duplicate.body));
    assert.match(
      String(duplicate.body.message),
      /package names must be unique/i,
    );

    const invalid = await request(app)
      .post("/api/service/variant/provider/createNewVariant")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ ...payload, label: "   " });
    assert.equal(invalid.status, 422, JSON.stringify(invalid.body));
    assert.ok(
      fieldErrors(invalid).some(
        (error) => error.path === "label" && /required/i.test(error.msg),
      ),
      JSON.stringify(invalid.body),
    );

    const valid = await request(app)
      .post("/api/service/variant/provider/createNewVariant")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ ...payload, label: " Premium call " });
    assert.equal(valid.status, 201, JSON.stringify(valid.body));

    const variant = await db.Variant.findOne({
      where: {
        serviceId: hashIdUtil.hashIdDecode(serviceId),
        label: "Premium call",
      },
    });
    assert.ok(variant);
  });
});

describe("E2E: course creation keeps ignoring package leftovers", () => {
  it("creates a course even when a blank package from the other type is present", async () => {
    const provider = await createProvider({ email: "course-stale@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(courseForm(subcategory));

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const serviceId = hashIdUtil.hashIdDecode(res.body.data.id);
    assert.equal(await db.Variant.count({ where: { serviceId } }), 0);
    const timelines = await db.Timeline.findAll({ where: { serviceId } });
    assert.equal(timelines.length, 1);
    assert.equal(timelines[0].label, "Spring 2027 cohort");
    assert.deepEqual(timelines[0].sessions, validCohort.sessions);
  });

  it("reports only cohort errors when a course has invalid schedules", async () => {
    const provider = await createProvider({ email: "course-invalid-form@e2e.test" });
    const subcategory = await firstSubcategory();
    await approveCategory(provider, subcategory);

    const res = await request(app)
      .post("/api/service/provider")
      .set("Authorization", `Bearer ${provider.token}`)
      .field(
        courseForm(
          subcategory,
          [],
        ),
      );

    assert.equal(res.status, 422, JSON.stringify(res.body));
    const errors = fieldErrors(res);
    assert.ok(
      errors.some((error) => /at least one cohort/i.test(error.msg)),
      JSON.stringify(errors),
    );
    assert.ok(
      errors.every((error) => !error.path.startsWith("variants")),
      JSON.stringify(errors),
    );
  });
});
