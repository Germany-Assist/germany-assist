import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import emailService from "../../src/services/email/email.service.js";
import {
  SUPPORT_CONTACT_EMAIL,
  SUPPORT_REPORT_RECIPIENTS,
} from "../../src/configs/support.config.js";
import aggregationService from "../../src/modules/analytics/aggregation/aggregation.service.js";

const PASSWORD = "Support@2026";
const REFERENCE_PATTERN = /^SR-\d{4}-[A-Z0-9]{6}$/;

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createUser({
  email,
  role = "client",
  relatedType = role === "client" ? "client" : role,
  relatedId = null,
  firstName = "Casey",
  lastName = "Reporter",
} = {}) {
  const user = await db.User.create(
    {
      firstName,
      lastName,
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role, relatedType, relatedId },
    },
    { include: [db.UserRole] },
  );
  return {
    user,
    token: tokenFor(user, { role, relatedType, relatedId }),
  };
}

async function createProvider({ email } = {}) {
  const providerEmail = email || `provider-${Date.now()}-${Math.random()}@support.test`;
  return db.ServiceProvider.create({
    name: "Support Test Provider",
    about: "A provider used by support report tests.",
    description: "A provider used by support report tests.",
    phoneNumber: "+4915112345678",
    email: providerEmail,
    type: "company",
    isVerified: true,
  });
}

async function createProviderReporter(provider, { email, role = "service_provider_root", firstName = "Petra", lastName = "Provider" } = {}) {
  return createUser({
    email,
    role,
    relatedType: "ServiceProvider",
    relatedId: provider.id,
    firstName,
    lastName,
  });
}

let serviceCounter = 0;
async function createService(provider, userId) {
  serviceCounter += 1;
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "subcategories should be seeded");
  return db.Service.create({
    title: `Support test service ${serviceCounter}`,
    description: "A service created for support report tests.",
    userId,
    serviceProviderId: provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
  });
}

let orderCounter = 0;
async function createOrder({ provider, client, service }) {
  orderCounter += 1;
  return db.Order.create({
    status: "active",
    userId: client.user.id,
    relatedId: service.id,
    relatedType: "oneTime",
    serviceId: service.id,
    serviceProviderId: provider.id,
    amount: 2500,
    currency: "eur",
    stripePaymentIntentId: `pi_support_${orderCounter}_${Date.now()}`,
  });
}

const basePayload = (overrides = {}) => ({
  category: "payment",
  subject: "Payment not recognised",
  message: "My payment did not go through and I need help.",
  ...overrides,
});

let sendEmailStub;

beforeEach(async () => {
  await initDatabase(false);
  sendEmailStub = sinon.stub(emailService, "sendEmail").resolves({
    sent: true,
    id: "test-email",
  });
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("Support reports: create, store and notify", () => {
  it("stores a report with a non-sequential reference, context, links and sends ops + localized acknowledgement", async () => {
    const client = await createUser({
      email: "client-support@support.test",
      firstName: "Cora",
      lastName: "Client",
    });
    const provider = await createProvider();
    const service = await createService(provider, provider.id);
    const order = await createOrder({ provider, client, service });
    const orderRef = hashIdUtil.hashIdEncode(order.id);
    const serviceRef = hashIdUtil.hashIdEncode(service.id);

    const res = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(
        basePayload({
          subject: "  Payment not recognised  ",
          message: "My payment did not go through <b>please help</b>.",
          sourcePath: "/dashboard/orders?tab=active",
          orderId: orderRef,
          serviceId: serviceRef,
          locale: "de",
          theme: "dark",
          build: "web-2026.12",
        }),
      );

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.match(res.body.reference, REFERENCE_PATTERN);

    const row = await db.SupportReport.findOne({
      where: { reference: res.body.reference },
    });
    assert.ok(row);
    assert.equal(row.reporterUserId, client.user.id);
    assert.equal(row.reporterRole, "client");
    assert.equal(row.providerId, null);
    assert.equal(row.category, "payment");
    assert.equal(row.subject, "Payment not recognised");
    assert.equal(row.sourcePath, "/dashboard/orders?tab=active");
    assert.equal(row.orderId, orderRef);
    assert.equal(row.serviceId, serviceRef);
    assert.deepEqual(row.context, {
      locale: "de",
      theme: "dark",
      build: "web-2026.12",
    });
    assert.equal(row.status, "received");
    assert.equal(row.notificationFailedAt, null);

    assert.equal(sendEmailStub.callCount, 2);
    const ops = sendEmailStub.getCall(0).args[0];
    const ack = sendEmailStub.getCall(1).args[0];
    assert.deepEqual(ops.to, SUPPORT_REPORT_RECIPIENTS);
    assert.equal(ops.replyTo, client.user.email);
    assert.equal(
      ops.subject,
      `[Report ${res.body.reference}] Payment or payout — Payment not recognised`,
    );
    assert.ok(ops.html.includes(res.body.reference));
    assert.ok(ops.html.includes("/dashboard/orders?tab=active"));
    assert.ok(ops.html.includes(orderRef));
    assert.ok(ops.html.includes(serviceRef));
    assert.ok(ops.html.includes(`/dashboard/support-reports/${row.id}`));
    assert.ok(ops.html.includes("web-2026.12"));
    assert.ok(ops.html.includes("&lt;b&gt;please help&lt;/b&gt;"));
    assert.ok(!ops.html.includes("<b>please help</b>"));

    assert.equal(ack.to, client.user.email);
    assert.ok(ack.html.includes(res.body.reference));
    assert.ok(ack.html.includes("Wir haben deinen Bericht erhalten"));
    assert.ok(ack.html.includes("&lt;b&gt;please help&lt;/b&gt;"));
    assert.ok(ack.html.includes("/dashboard/report#reports"));
    assert.ok(ack.html.includes(SUPPORT_CONTACT_EMAIL));

    // Second report gets a different reference and drops the legacy form URL.
    const second = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload({ pageUrl: "/dashboard/report" }));
    assert.equal(second.status, 201);
    assert.match(second.body.reference, REFERENCE_PATTERN);
    assert.notEqual(second.body.reference, res.body.reference);
    const secondRow = await db.SupportReport.findOne({
      where: { reference: second.body.reference },
    });
    assert.equal(secondRow.sourcePath, null);

    // Invalid external source paths are rejected before a row is created.
    const countBefore = await db.SupportReport.count();
    const invalidPath = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload({ sourcePath: "https://evil.example/phish" }));
    assert.equal(invalidPath.status, 422);
    assert.equal(await db.SupportReport.count(), countBefore);
  });

  it("exposes the canonical support contact email from /api/meta", async () => {
    const res = await request(app).get("/api/meta/");
    assert.equal(res.status, 200);
    assert.equal(res.body.supportEmail, SUPPORT_CONTACT_EMAIL);
  });

  it("creates the ticket and returns 201 when email delivery fails", async () => {
    sendEmailStub.resolves({ sent: false, error: { message: "provider down" } });
    const client = await createUser({ email: "failure-result@support.test" });

    const res = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload());

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.match(res.body.reference, REFERENCE_PATTERN);
    const row = await db.SupportReport.findOne({
      where: { reference: res.body.reference },
    });
    assert.ok(row);
    assert.ok(row.notificationFailedAt instanceof Date);
    assert.equal(sendEmailStub.callCount, 2);
  });

  it("creates the ticket and returns 201 when the email service throws", async () => {
    sendEmailStub.rejects(new Error("smtp unavailable"));
    const client = await createUser({ email: "failure-throw@support.test" });

    const res = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload());

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    const row = await db.SupportReport.findOne({
      where: { reference: res.body.reference },
    });
    assert.ok(row);
    assert.ok(row.notificationFailedAt instanceof Date);
  });

  it("does not mark skipped email delivery as a notification failure", async () => {
    sendEmailStub.resolves({ sent: false, skipped: true });
    const client = await createUser({ email: "skipped@support.test" });

    const res = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload());

    assert.equal(res.status, 201);
    const row = await db.SupportReport.findOne({
      where: { reference: res.body.reference },
    });
    assert.ok(row);
    assert.equal(row.notificationFailedAt, null);
  });
});

describe("Support reports: validation", () => {
  it("rejects malformed payloads with 422 and creates no row", async () => {
    const invalidBodies = [
      { category: "", subject: "Valid subject", message: "Long enough details here." },
      { category: "unknown", subject: "Valid subject", message: "Long enough details here." },
      { category: "account", subject: "ab", message: "Long enough details here." },
      { category: "account", subject: "Valid subject", message: "short" },
      { category: "account", subject: ["Valid subject"], message: "Long enough details here." },
      { category: "account", subject: "Valid subject", message: "x".repeat(5001) },
      {
        category: "account",
        subject: "Valid subject",
        message: "Long enough details here.",
        sourcePath: "https://evil.test/path",
      },
      {
        category: "account",
        subject: "Valid subject",
        message: "Long enough details here.",
        sourcePath: "//evil.test/path",
      },
      {
        category: "account",
        subject: "Valid subject",
        message: "Long enough details here.",
        orderId: "a".repeat(65),
      },
      {
        category: "account",
        subject: "Valid subject",
        message: "Long enough details here.",
        clientContext: { locale: "en", nested: { evil: true } },
      },
      {
        category: "account",
        subject: "Valid subject\nsecond line",
        message: "Long enough details here.",
      },
      {
        category: "account",
        subject: "Valid subject",
        message: "Long enough details here.",
        locale: "fr",
      },
    ];

    for (let index = 0; index < invalidBodies.length; index += 1) {
      // Fresh user per attempt so the per-user rate limit does not pre-empt 422.
      const client = await createUser({
        email: `invalid-${index}@support.test`,
      });
      const res = await request(app)
        .post("/api/reports")
        .set("Authorization", `Bearer ${client.token}`)
        .send(invalidBodies[index]);
      assert.equal(res.status, 422, `payload ${index} should fail validation`);
    }

    assert.equal(await db.SupportReport.count(), 0);
    assert.equal(sendEmailStub.callCount, 0);
  });
});

describe("Support reports: rate limiting", () => {
  it("returns 429 with Retry-After and a stable code after 5 reports per user", async () => {
    sendEmailStub.resolves({ sent: false, skipped: true });
    const first = await createUser({ email: "ratelimit-a@support.test" });
    const second = await createUser({ email: "ratelimit-b@support.test" });

    for (let index = 0; index < 5; index += 1) {
      const res = await request(app)
        .post("/api/reports")
        .set("Authorization", `Bearer ${first.token}`)
        .send(basePayload({ subject: `Rate limit report ${index}` }));
      assert.equal(res.status, 201);
    }

    const blocked = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${first.token}`)
      .send(basePayload({ subject: "Sixth report should be blocked" }));
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers["retry-after"]);
    assert.equal(blocked.body.success, false);
    assert.equal(blocked.body.code, "SUPPORT_RATE_LIMITED");
    assert.equal(
      blocked.body.message,
      "Too many support reports. Please try again later.",
    );
    assert.equal(await db.SupportReport.count(), 5);

    const other = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${second.token}`)
      .send(basePayload({ subject: "Other user report" }));
    assert.equal(other.status, 201);
    assert.equal(await db.SupportReport.count(), 6);
  });
});

describe("Support reports: reporter history", () => {
  it("returns only the caller's latest reports and hides internal fields", async () => {
    sendEmailStub.resolves({ sent: false, skipped: true });
    const alice = await createUser({ email: "alice-support@support.test" });
    const bob = await createUser({ email: "bob-support@support.test" });

    const first = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${alice.token}`)
      .send(basePayload({ subject: "Alice first report" }));
    const second = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${alice.token}`)
      .send(basePayload({ subject: "Alice second report" }));
    const bobs = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${bob.token}`)
      .send(basePayload({ subject: "Bob private report" }));
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    assert.equal(bobs.status, 201);

    const firstRow = await db.SupportReport.findOne({
      where: { reference: first.body.reference },
    });
    await firstRow.update({ internalNote: "secret internal note" });

    const mine = await request(app)
      .get("/api/reports/mine")
      .set("Authorization", `Bearer ${alice.token}`);
    assert.equal(mine.status, 200);
    assert.equal(mine.body.success, true);
    assert.equal(mine.body.data.length, 2);
    assert.equal(mine.body.data[0].reference, second.body.reference);
    assert.equal(mine.body.data[1].reference, first.body.reference);
    for (const item of mine.body.data) {
      assert.ok(!Object.prototype.hasOwnProperty.call(item, "internalNote"));
      assert.ok(!Object.prototype.hasOwnProperty.call(item, "notificationFailedAt"));
      assert.ok(item.reference);
      assert.ok(item.subject);
      assert.ok(item.message);
      assert.ok(item.status);
    }

    const bobsList = await request(app)
      .get("/api/reports/mine")
      .set("Authorization", `Bearer ${bob.token}`);
    assert.equal(bobsList.status, 200);
    assert.equal(bobsList.body.data.length, 1);
    assert.equal(bobsList.body.data[0].reference, bobs.body.reference);
  });
});

describe("Support reports: admin queue", () => {
  it("guards admin endpoints, filters and paginates, exposes detail and enforces transitions", async () => {
    sendEmailStub.resolves({ sent: false, skipped: true });
    const admin = await createUser({
      email: "support-admin@support.test",
      role: "admin",
      relatedType: "admin",
      firstName: "Ada",
      lastName: "Admin",
    });
    const superAdmin = await createUser({
      email: "support-super@support.test",
      role: "super_admin",
      relatedType: "super_admin",
      firstName: "Sam",
      lastName: "Super",
    });
    const client = await createUser({
      email: "admin-test-client@support.test",
      firstName: "Cora",
      lastName: "Client",
    });
    const provider = await createProvider();
    const providerUser = await createProviderReporter(provider, {
      email: "admin-test-provider@support.test",
    });

    const first = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload({ category: "payment", subject: "Payment problem first" }));
    const second = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(
        basePayload({
          category: "technical",
          subject: "Technical login failure",
          message: "The login page shows an error code when I sign in.",
        }),
      );
    const third = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${providerUser.token}`)
      .send(
        basePayload({
          category: "order",
          subject: "Order issue three",
          message: "The order status is not updating for my client.",
        }),
      );
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    assert.equal(third.status, 201);

    // Role guards
    const unauthenticated = await request(app).get("/api/reports/admin");
    assert.equal(unauthenticated.status, 401);
    const clientList = await request(app)
      .get("/api/reports/admin")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientList.status, 403);
    const providerList = await request(app)
      .get("/api/reports/admin")
      .set("Authorization", `Bearer ${providerUser.token}`);
    assert.equal(providerList.status, 403);
    const superList = await request(app)
      .get("/api/reports/admin")
      .set("Authorization", `Bearer ${superAdmin.token}`);
    assert.equal(superList.status, 200);

    const list = await request(app)
      .get("/api/reports/admin")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.success, true);
    assert.equal(list.body.data.length, 3);
    assert.deepEqual(list.body.meta.counts, {
      all: 3,
      received: 3,
      in_review: 0,
      resolved: 0,
    });
    assert.equal(list.body.meta.total, 3);
    assert.equal(list.body.meta.page, 1);
    assert.equal(list.body.meta.limit, 20);
    assert.ok(!Object.prototype.hasOwnProperty.call(list.body.data[0], "message"));
    assert.ok(list.body.data[0].reporter);
    assert.ok(list.body.data[0].reporter.email);

    const filteredCategory = await request(app)
      .get("/api/reports/admin")
      .query({ category: "technical" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(filteredCategory.body.data.length, 1);
    assert.equal(filteredCategory.body.data[0].reference, second.body.reference);

    const searchEmail = await request(app)
      .get("/api/reports/admin")
      .query({ q: "admin-test-provider@" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(searchEmail.body.data.length, 1);
    assert.equal(searchEmail.body.data[0].reference, third.body.reference);

    const searchMessage = await request(app)
      .get("/api/reports/admin")
      .query({ q: "error code" })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(searchMessage.body.data.length, 1);
    assert.equal(searchMessage.body.data[0].reference, second.body.reference);

    const paginated = await request(app)
      .get("/api/reports/admin")
      .query({ page: 2, limit: 1 })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(paginated.body.data.length, 1);
    assert.equal(paginated.body.meta.page, 2);
    assert.equal(paginated.body.meta.limit, 1);
    assert.equal(paginated.body.meta.total, 3);
    assert.equal(paginated.body.meta.totalPages, 3);

    const capped = await request(app)
      .get("/api/reports/admin")
      .query({ limit: 500 })
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(capped.body.meta.limit, 100);

    const firstRow = await db.SupportReport.findOne({
      where: { reference: first.body.reference },
    });
    const secondRow = await db.SupportReport.findOne({
      where: { reference: second.body.reference },
    });

    const detail = await request(app)
      .get(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.message, "My payment did not go through and I need help.");
    assert.equal(detail.body.data.reporter.email, client.user.email);
    assert.equal(detail.body.data.reporter.role, "client");
    assert.ok(Object.prototype.hasOwnProperty.call(detail.body.data, "internalNote"));
    assert.ok(Object.prototype.hasOwnProperty.call(detail.body.data, "context"));

    const detailClient = await request(app)
      .get(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(detailClient.status, 403);
    const missing = await request(app)
      .get("/api/reports/admin/999999")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(missing.status, 404);

    const toInReview = await request(app)
      .patch(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "in_review" });
    assert.equal(toInReview.status, 200);
    assert.equal(toInReview.body.data.status, "in_review");
    assert.equal(toInReview.body.data.resolvedAt, null);

    const sameStatus = await request(app)
      .patch(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "in_review" });
    assert.equal(sameStatus.status, 200);
    assert.equal(sameStatus.body.data.status, "in_review");

    const note = await request(app)
      .patch(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ internalNote: "  Investigating with finance  " });
    assert.equal(note.status, 200);
    assert.equal(note.body.data.internalNote, "Investigating with finance");

    const toResolved = await request(app)
      .patch(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "resolved" });
    assert.equal(toResolved.status, 200);
    assert.equal(toResolved.body.data.status, "resolved");
    assert.ok(toResolved.body.data.resolvedAt);

    const invalidResolvedToReceived = await request(app)
      .patch(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "received" });
    assert.ok([409, 422].includes(invalidResolvedToReceived.status));

    const reopened = await request(app)
      .patch(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "in_review" });
    assert.equal(reopened.status, 200);
    assert.equal(reopened.body.data.status, "in_review");
    assert.equal(reopened.body.data.resolvedAt, null);

    const clearedNote = await request(app)
      .patch(`/api/reports/admin/${firstRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ internalNote: "" });
    assert.equal(clearedNote.status, 200);
    assert.equal(clearedNote.body.data.internalNote, null);

    const invalidJump = await request(app)
      .patch(`/api/reports/admin/${secondRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "resolved" });
    assert.ok([409, 422].includes(invalidJump.status));

    const superPatch = await request(app)
      .patch(`/api/reports/admin/${secondRow.id}`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ internalNote: "Super admin note" });
    assert.equal(superPatch.status, 200);
    assert.equal(superPatch.body.data.internalNote, "Super admin note");

    const clientPatch = await request(app)
      .patch(`/api/reports/admin/${secondRow.id}`)
      .set("Authorization", `Bearer ${client.token}`)
      .send({ status: "in_review" });
    assert.equal(clientPatch.status, 403);

    const deleteAttempt = await request(app)
      .delete(`/api/reports/admin/${secondRow.id}`)
      .set("Authorization", `Bearer ${admin.token}`);
    assert.ok([404, 405].includes(deleteAttempt.status));
    assert.ok(await db.SupportReport.findByPk(secondRow.id));
  });
});

describe("Support reports: analytics and aggregation", () => {
  it("emits support ticket events without message text and reports real operations metrics", async () => {
    sendEmailStub.resolves({ sent: false, skipped: true });
    const client = await createUser({ email: "analytics-support@support.test" });
    const admin = await createUser({
      email: "analytics-admin@support.test",
      role: "admin",
      relatedType: "admin",
    });

    // Server-side events are gated on an active analytics consent row.
    await db.AnalyticsConsent.create({
      userId: client.user.id,
      analytics: true,
      version: "1",
    });

    const secretPhrase = "my-private-message-body-marker";
    const created = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(
        basePayload({
          category: "technical",
          subject: "Analytics report one",
          message: `The ${secretPhrase} should never be stored in analytics props.`,
        }),
      );
    assert.equal(created.status, 201);
    const openReport = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(
        basePayload({
          category: "payment",
          subject: "Analytics report two",
          message: "This report stays open for the operations metric.",
        }),
      );
    assert.equal(openReport.status, 201);

    const createdEvents = await db.AnalyticsEvent.findAll({
      where: { name: "support_ticket_created" },
      order: [["id", "ASC"]],
    });
    assert.equal(createdEvents.length, 2);
    for (const event of createdEvents) {
      assert.equal(event.userId, client.user.id);
      assert.ok(event.props && typeof event.props === "object");
      assert.ok(["technical", "payment"].includes(event.props.category));
      assert.equal(event.props.reporter_role, "client");
      assert.ok(!JSON.stringify(event.props).includes(secretPhrase));
    }

    const row = await db.SupportReport.findOne({
      where: { reference: created.body.reference },
    });
    const resolved = await request(app)
      .patch(`/api/reports/admin/${row.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "in_review" });
    assert.equal(resolved.status, 200);
    const resolvedFinal = await request(app)
      .patch(`/api/reports/admin/${row.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "resolved" });
    assert.equal(resolvedFinal.status, 200);

    const resolvedEvents = await db.AnalyticsEvent.findAll({
      where: { name: "support_ticket_resolved" },
    });
    assert.equal(resolvedEvents.length, 1);
    assert.equal(resolvedEvents[0].userId, client.user.id);
    assert.equal(resolvedEvents[0].props.category, "technical");
    assert.equal(resolvedEvents[0].props.reporter_role, "client");
    assert.ok(!JSON.stringify(resolvedEvents[0].props).includes(secretPhrase));

    const range = aggregationService.resolveRange();
    const operations = await aggregationService.getOperations(range);
    assert.ok(operations.support);
    assert.equal(operations.support.open, 1);
    assert.equal(operations.support.resolved, 1);
    assert.equal(typeof operations.support.avgResolutionHours, "number");
    assert.ok(operations.support.avgResolutionHours >= 0);
    assert.equal(
      Object.prototype.hasOwnProperty.call(operations.support, "avgResponseHours"),
      false,
    );
  });
});

describe("Support reports: provider reporters", () => {
  it("stores provider id/name and role for provider root and rep, and flags safety reports", async () => {
    sendEmailStub.resolves({ sent: false, skipped: true });
    const provider = await createProvider();
    const root = await createProviderReporter(provider, {
      email: "provider-root-support@support.test",
      role: "service_provider_root",
    });
    const rep = await createProviderReporter(provider, {
      email: "provider-rep-support@support.test",
      role: "service_provider_rep",
      firstName: "Rene",
      lastName: "Rep",
    });
    const service = await createService(provider, root.user.id);
    const client = await createUser({ email: "provider-report-client@support.test" });
    const order = await createOrder({ provider, client, service });

    const rootRes = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${root.token}`)
      .send(
        basePayload({
          category: "order",
          subject: "Provider order issue",
          orderId: hashIdUtil.hashIdEncode(order.id),
          serviceId: hashIdUtil.hashIdEncode(service.id),
        }),
      );
    assert.equal(rootRes.status, 201);
    const rootRow = await db.SupportReport.findOne({
      where: { reference: rootRes.body.reference },
    });
    assert.equal(rootRow.providerId, provider.id);
    assert.equal(rootRow.reporterRole, "service_provider_root");
    assert.equal(rootRow.orderId, hashIdUtil.hashIdEncode(order.id));
    assert.equal(rootRow.serviceId, hashIdUtil.hashIdEncode(service.id));
    const rootOpsEmail = sendEmailStub.getCall(0).args[0];
    assert.ok(rootOpsEmail.html.includes(provider.name));
    assert.ok(rootOpsEmail.html.includes("Service Provider Root"));
    assert.equal(rootOpsEmail.replyTo, root.user.email);

    const repRes = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${rep.token}`)
      .send(
        basePayload({
          category: "abuse",
          subject: "Safety concern",
          message: "Someone is harassing me through the order chat.",
          serviceId: hashIdUtil.hashIdEncode(service.id),
        }),
      );
    assert.equal(repRes.status, 201);
    const repRow = await db.SupportReport.findOne({
      where: { reference: repRes.body.reference },
    });
    assert.equal(repRow.providerId, provider.id);
    assert.equal(repRow.reporterRole, "service_provider_rep");
    assert.equal(repRow.category, "abuse");
    const repOpsEmail = sendEmailStub.getCall(2).args[0];
    assert.ok(
      repOpsEmail.subject.startsWith("[Report · SAFETY "),
      `expected safety subject flag, got: ${repOpsEmail.subject}`,
    );
    assert.ok(repOpsEmail.subject.includes(repRes.body.reference));
    assert.ok(repOpsEmail.html.includes(provider.name));
    assert.ok(repOpsEmail.html.includes("Service Provider Rep"));
  });
});

describe("Support reports: reference collision and path hardening", () => {
  it("retries reference generation after a unique constraint collision", async () => {
    sendEmailStub.resolves({ sent: false, skipped: true });
    const client = await createUser({ email: "collision-support@support.test" });
    const originalCreate = db.SupportReport.create.bind(db.SupportReport);
    let attempts = 0;
    const createStub = sinon
      .stub(db.SupportReport, "create")
      .callsFake(async (...args) => {
        attempts += 1;
        if (attempts === 1) {
          throw Object.assign(new Error("duplicate reference"), {
            name: "SequelizeUniqueConstraintError",
          });
        }
        return originalCreate(...args);
      });

    const res = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload());

    assert.equal(res.status, 201);
    assert.equal(createStub.callCount, 2);
    assert.match(res.body.reference, REFERENCE_PATTERN);
    const row = await db.SupportReport.findOne({
      where: { reference: res.body.reference },
    });
    assert.ok(row);
  });

  it("rejects backslash paths and drops the report form path and trailing slash", async () => {
    sendEmailStub.resolves({ sent: false, skipped: true });
    const client = await createUser({ email: "path-support@support.test" });
    const bad = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload({ sourcePath: "/dashboard\\evil" }));
    assert.equal(bad.status, 422);

    const res = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${client.token}`)
      .send(basePayload({ pageUrl: "/dashboard/report/" }));
    assert.equal(res.status, 201);
    const row = await db.SupportReport.findOne({
      where: { reference: res.body.reference },
    });
    assert.equal(row.sourcePath, null);
  });
});
