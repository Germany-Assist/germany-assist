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
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import emailQueue from "../../src/jobs/queues/email.queue.js";
import notificationQueue from "../../src/jobs/queues/notification.queue.js";
import safetyEmissionService from "../../src/modules/safety/safetyEmission.service.js";
import safetySignalsService from "../../src/modules/safety/safetySignals.service.js";
import safetyDetectionService from "../../src/modules/safety/safetyDetection.service.js";
import { maskContactInfo } from "../../src/utils/contactMask.util.js";

/**
 * E2E: Trust & Safety suspicious-activity detection (ADR 0013).
 *
 * Covers the /api/admin/safety router (role gating, signal feed, status
 * lifecycle, unread count, risk overview, provider risk profile, alert rules)
 * plus the Layer-1 emission helpers (contact_share, payment_steering,
 * dedupe) and the Layer-2 risk score computation and retention purge.
 *
 * Tests run on sequelize.sync (models), so safety_alert_rules starts empty
 * and the service falls back to the seeded defaults — the same code path a
 * fresh database takes before migration 0024 seeds the rows.
 */

const PASSWORD = "Safety@2026";
let sequence = 0;
const nextEmail = (prefix) => {
  sequence += 1;
  return `${prefix}-${Date.now()}-${sequence}@safety-e2e.test`;
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createAdmin({ email = nextEmail("admin"), role = "admin" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Ada",
      lastName: "Admin",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role, relatedType: "admin", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  if (role !== "super_admin") {
    await permissionServices.initPermissions(user.id, roleTemplates.admin);
  }
  return { user, token: tokenFor(user, { role }) };
}

async function createClient({ email = nextEmail("client") } = {}) {
  const user = await db.User.create(
    {
      firstName: "Clara",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return { user, token: tokenFor(user, { role: "client" }) };
}

async function createProvider({ email = nextEmail("provider") } = {}) {
  const user = await db.User.create(
    {
      firstName: "Peter",
      lastName: "Provider",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: {
        role: "service_provider_root",
        relatedType: "ServiceProvider",
        relatedId: null,
      },
    },
    { include: [db.UserRole] },
  );
  const provider = await db.ServiceProvider.create({
    name: "Munich Relocation GmbH",
    email,
    type: "company",
    isVerified: true,
  });
  await user.UserRole.update({
    relatedId: provider.id,
    relatedType: "ServiceProvider",
  });
  return {
    user,
    provider,
    token: tokenFor(user, {
      role: "service_provider_root",
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
}

async function createService(provider, { title = "Relocation consulting" } = {}) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  return db.Service.create({
    title,
    description: "A service created for the trust & safety tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
    deliveryMode: "online",
  });
}

let emailStub;
let notificationStub;

beforeEach(async () => {
  await initDatabase(false);
  emailStub = sinon.stub(emailQueue, "add").resolves();
  notificationStub = sinon.stub(notificationQueue, "add").resolves();
  safetySignalsService.clearRuleCache();
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("E2E: trust & safety admin API (ADR 0013)", () => {
  it("rejects unauthenticated and non-admin callers on every endpoint", async () => {
    const client = await createClient();
    const endpoints = [
      ["get", "/api/admin/safety/signals"],
      ["get", "/api/admin/safety/signals/unread-count"],
      ["get", "/api/admin/safety/risk/overview"],
      ["get", "/api/admin/safety/risk/providers/1"],
      ["get", "/api/admin/safety/rules"],
    ];
    for (const [method, path] of endpoints) {
      const anonymous = await request(app)[method](path);
      assert.equal(anonymous.status, 401, `${path} should reject anonymous`);
      const asClient = await request(app)
        [method](path)
        .set(auth(client.token));
      assert.equal(asClient.status, 403, `${path} should reject clients`);
    }
    const patchAnonymous = await request(app)
      .patch("/api/admin/safety/signals/some-id/status")
      .send({ status: "reviewing" });
    assert.equal(patchAnonymous.status, 401);
  });

  it("lists signals with filters and exposes the unread count", async () => {
    const admin = await createAdmin();
    const signal = await db.SafetySignal.create({
      signalType: "contact_share",
      severity: "medium",
      entityType: "chat",
      entityId: "chat-1",
      actorUserId: null,
      metadata: { matches: ["phone"] },
      score: 0.3,
      status: "open",
    });
    await db.SafetySignal.create({
      signalType: "review_burst",
      severity: "high",
      entityType: "service_provider",
      entityId: "7",
      metadata: { reviewCount: 6 },
      score: 0.5,
      status: "confirmed",
    });

    const all = await request(app)
      .get("/api/admin/safety/signals")
      .set(auth(admin.token));
    assert.equal(all.status, 200);
    assert.equal(all.body.data.length, 2);

    const filtered = await request(app)
      .get("/api/admin/safety/signals?signalType=contact_share&status=open")
      .set(auth(admin.token));
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.data.length, 1);
    assert.equal(filtered.body.data[0].id, signal.id);
    // Raw message content must never appear in the payload.
    assert.equal(filtered.body.data[0].metadata.matches[0], "phone");
    assert.equal(filtered.body.data[0].metadata.text, undefined);

    const unread = await request(app)
      .get("/api/admin/safety/signals/unread-count")
      .set(auth(admin.token));
    assert.equal(unread.status, 200);
    assert.equal(unread.body.count, 1);
  });

  it("moves a signal through the triage lifecycle", async () => {
    const admin = await createAdmin();
    const signal = await db.SafetySignal.create({
      signalType: "payment_steering",
      severity: "high",
      entityType: "chat",
      entityId: "chat-2",
      metadata: { keywords: ["pay directly"] },
      score: 0.6,
      status: "open",
    });

    const reviewing = await request(app)
      .patch(`/api/admin/safety/signals/${signal.id}/status`)
      .set(auth(admin.token))
      .send({ status: "reviewing" });
    assert.equal(reviewing.status, 200);
    assert.equal(reviewing.body.data.status, "reviewing");

    const confirmed = await request(app)
      .patch(`/api/admin/safety/signals/${signal.id}/status`)
      .set(auth(admin.token))
      .send({ status: "confirmed" });
    assert.equal(confirmed.status, 200);
    assert.equal(confirmed.body.data.status, "confirmed");

    const invalid = await request(app)
      .patch(`/api/admin/safety/signals/${signal.id}/status`)
      .set(auth(admin.token))
      .send({ status: "not-a-status" });
    assert.equal(invalid.status, 422);

    const missing = await request(app)
      .patch("/api/admin/safety/signals/00000000-0000-0000-0000-000000000000/status")
      .set(auth(admin.token))
      .send({ status: "open" });
    assert.equal(missing.status, 404);
  });

  it("emits contact_share and payment_steering from chat messages, deduped", async () => {
    const sender = await createClient();
    const chat = { id: "chat-emit-1", orderId: null, context: "general" };
    const originalText = "Call me on +49 170 1234567 or pay directly via Venmo";
    const masked = maskContactInfo(originalText);
    assert.equal(masked.masked, true);

    await safetyEmissionService.recordChatMessageSignals({
      chat,
      userId: sender.user.id,
      originalText,
      masked,
    });

    const signals = await db.SafetySignal.findAll({
      where: { entityId: "chat-emit-1" },
      order: [["signalType", "ASC"]],
    });
    assert.equal(signals.length, 2);
    assert.deepEqual(
      signals.map((s) => s.signalType),
      ["contact_share", "payment_steering"],
    );
    const contactShare = signals.find((s) => s.signalType === "contact_share");
    assert.equal(contactShare.actorUserId, sender.user.id);
    // Metadata stores matched kinds/keywords only, never the message text.
    assert.equal(JSON.stringify(contactShare.metadata).includes("170"), false);
    const steering = signals.find((s) => s.signalType === "payment_steering");
    assert.deepEqual(steering.metadata.keywords, ["venmo", "pay directly"]);

    // A second identical message inside the dedupe window adds nothing.
    await safetyEmissionService.recordChatMessageSignals({
      chat,
      userId: sender.user.id,
      originalText,
      masked,
    });
    const after = await db.SafetySignal.count({
      where: { entityId: "chat-emit-1" },
    });
    assert.equal(after, 2);
  });

  it("emits velocity_anomaly for a brand-new account's first order", async () => {
    const client = await createClient();
    const provider = await createProvider();
    const service = await createService(provider);
    const order = await db.Order.create({
      status: "pending_acceptance",
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedId: 1,
      relatedType: "oneTime",
      amount: 1000,
      currency: "eur",
      stripePaymentIntentId: `pi_safety_${Date.now()}`,
    });

    await safetyEmissionService.recordOrderCreatedSignal({ order });

    const signals = await db.SafetySignal.findAll({
      where: { signalType: "velocity_anomaly", entityId: String(client.user.id) },
    });
    assert.equal(signals.length, 1);
    assert.equal(signals[0].metadata.kind, "signup_to_purchase");
    assert.equal(signals[0].subjectUserId, client.user.id);
  });

  it("serves the risk overview and computes provider risk scores", async () => {
    const admin = await createAdmin();
    const provider = await createProvider();
    const service = await createService(provider);
    const client = await createClient();
    const order = await db.Order.create({
      status: "cancelled",
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedId: 1,
      relatedType: "oneTime",
      amount: 1000,
      currency: "eur",
      cancelledBy: "provider",
      stripePaymentIntentId: `pi_safety_risk_${Date.now()}`,
    });
    await db.SafetySignal.create({
      signalType: "cancellation_after_chat",
      severity: "high",
      entityType: "order",
      entityId: String(order.id),
      subjectUserId: null,
      metadata: { hoursSinceLastMessage: 2 },
      score: 0.5,
      status: "open",
    });

    const computed = await safetyDetectionService.computeRiskScores();
    assert.equal(computed.scored >= 1, true);

    const overview = await request(app)
      .get("/api/admin/safety/risk/overview")
      .set(auth(admin.token));
    assert.equal(overview.status, 200);
    const data = overview.body.data;
    assert.equal(typeof data.openCount, "number");
    assert.equal(Array.isArray(data.topProviders), true);
    assert.equal(Array.isArray(data.volumeTrend), true);
    assert.equal(Array.isArray(data.typeDistribution), true);
    const topProvider = data.topProviders.find(
      (row) => String(row.entityId) === String(provider.provider.id),
    );
    assert.ok(topProvider, "provider should appear in top providers");
    assert.equal(topProvider.name, "Munich Relocation GmbH");
    assert.equal(topProvider.score > 0, true);

    const profile = await request(app)
      .get(`/api/admin/safety/risk/providers/${provider.provider.id}`)
      .set(auth(admin.token));
    assert.equal(profile.status, 200);
    assert.equal(profile.body.data.provider.id, provider.provider.id);
    assert.equal(profile.body.data.riskScore.score > 0, true);
    assert.equal(
      profile.body.data.riskScore.breakdown.cancellation_after_chat,
      1,
    );
    assert.equal(typeof profile.body.data.cancellation.providerRate, "number");
    assert.equal(typeof profile.body.data.cancellation.platformRate, "number");

    const missing = await request(app)
      .get("/api/admin/safety/risk/providers/999999")
      .set(auth(admin.token));
    assert.equal(missing.status, 404);
  });

  it("lists and updates alert rules, applying changes to detection", async () => {
    const admin = await createAdmin();

    const list = await request(app)
      .get("/api/admin/safety/rules")
      .set(auth(admin.token));
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 6);
    const burstRule = list.body.data.find((r) => r.ruleKey === "review_burst");
    assert.ok(burstRule);
    assert.equal(burstRule.enabled, true);

    const updated = await request(app)
      .patch("/api/admin/safety/rules/review_burst")
      .set(auth(admin.token))
      .send({ enabled: false, thresholdValue: 9, windowHours: 12 });
    assert.equal(updated.status, 200);

    // The detection service reads the live rule (cache cleared on update).
    const rule = await safetySignalsService.getRule("review_burst");
    assert.equal(rule.enabled, false);
    assert.equal(rule.thresholdValue, 9);
    assert.equal(rule.windowHours, 12);

    // A disabled rule stops emission.
    const emitted = await safetySignalsService.emitSignal({
      signalType: "review_burst",
      entityType: "service_provider",
      entityId: "55",
      ruleKey: "review_burst",
    });
    assert.equal(emitted, null);

    const unknown = await request(app)
      .patch("/api/admin/safety/rules/not_a_rule")
      .set(auth(admin.token))
      .send({ enabled: true });
    assert.equal(unknown.status, 404);
  });

  it("rolls back to a savepoint when emission fails inside a caller transaction", async () => {
    // Postgres aborts the whole transaction on any error; the savepoint must
    // contain the blast radius so a detection failure can never break checkout,
    // review creation or Stripe processing.
    const t = await sequelize.transaction();
    try {
      const result = await safetySignalsService.withSafetySavepoint(
        t,
        async (tx) => {
          await sequelize.query(
            "SELECT * FROM safety_table_that_does_not_exist",
            { transaction: tx },
          );
        },
      );
      assert.equal(result, null);
      // The outer transaction is still usable after the savepoint rollback.
      const count = await db.SafetySignal.count({ transaction: t });
      assert.equal(typeof count, "number");
      await t.commit();
    } finally {
      if (!t.finished) await t.rollback();
    }
  });

  it("purges old raw signals but keeps confirmed cases", async () => {
    const old = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000);
    const oldOpen = await db.SafetySignal.create({
      signalType: "contact_share",
      severity: "low",
      entityType: "chat",
      entityId: "old-open",
      metadata: {},
      score: 0.1,
      status: "open",
      createdAt: old,
    });
    const oldConfirmed = await db.SafetySignal.create({
      signalType: "self_dealing",
      severity: "critical",
      entityType: "user",
      entityId: "old-confirmed",
      metadata: {},
      score: 0.9,
      status: "confirmed",
      createdAt: old,
    });

    const result = await safetyDetectionService.purgeOldSignals();
    assert.equal(result.deleted >= 1, true);

    assert.equal(await db.SafetySignal.findByPk(oldOpen.id), null);
    assert.ok(await db.SafetySignal.findByPk(oldConfirmed.id));
  });
});
