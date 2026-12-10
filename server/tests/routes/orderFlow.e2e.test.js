import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import stripeProcessor from "../../src/jobs/processors/stripe.processor.js";
import notificationQueue from "../../src/jobs/queues/notification.queue.js";
import escrowService from "../../src/services/escrow.service.js";
import { NOTIFICATION_EVENTS } from "../../src/configs/constants.js";

const PROVIDER_PASSWORD = "Provider@2026";
const CLIENT_PASSWORD = "Client@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({ email = "provider@order-flow.test" } = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Order Flow Provider",
    about: "A provider used by the order visibility tests.",
    description: "A provider used by the order visibility tests.",
    phoneNumber: "+4915112345678",
    email,
    type: "company",
    isVerified: true,
  });
  const user = await db.User.create(
    {
      firstName: "Petra",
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

async function createClient({ email = "client@order-flow.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Clara",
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

async function createService(provider, { title = "Order Flow Service", price = 25 } = {}) {
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title,
    description: "A service created for the order visibility tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
    deliveryMode: "online",
  });
  const variant = await db.Variant.create({
    serviceId: service.id,
    label: "Basic",
    price,
    deliveryTime: 3,
  });
  return { service, variant };
}

function succeededEvent({ piId, metadata }) {
  return {
    id: `evt_${piId}`,
    type: "payment_intent.succeeded",
    data: {
      object: {
        id: piId,
        amount: 2500,
        currency: "eur",
        metadata,
      },
    },
  };
}

function checkoutMetadata({ client, provider, service, variant, amountEuros = 25 }) {
  // Stripe metadata is always string-valued, exactly what the webhook returns.
  return {
    serviceId: String(service.id),
    userId: String(client.user.id),
    serviceProviderId: String(provider.provider.id),
    relatedType: "oneTime",
    relatedId: String(variant.id),
    orderAmountEuros: String(amountEuros),
    creditAppliedEuros: "0",
    deliveryDays: "3",
  };
}

beforeEach(async () => {
  await initDatabase(false);
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("E2E: provider order visibility after Stripe checkout", () => {
  it("shows a webhook-created order in the provider feed and detail", async () => {
    const provider = await createProvider();
    const client = await createClient();
    const { service, variant } = await createService(provider);
    const piId = `pi_3OrderFlow${Date.now()}`;
    const event = succeededEvent({
      piId,
      metadata: checkoutMetadata({ client, provider, service, variant }),
    });

    const notifySpy = sinon.spy(notificationQueue, "add");
    await stripeProcessor({ id: "job-order-flow", data: { event } });

    const stored = await db.Order.findOne({
      where: { stripePaymentIntentId: piId },
    });
    assert.ok(stored, "the webhook must create the order");
    assert.equal(stored.status, "pending_acceptance");
    assert.equal(Number(stored.serviceProviderId), provider.provider.id);
    assert.ok(
      notifySpy.calledWith(NOTIFICATION_EVENTS.ORDER.ACTIVE),
      "the provider must be notified about the new order",
    );
    notifySpy.restore();

    const feed = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(feed.status, 200);
    const row = feed.body.data.find(
      (order) => order.orderId === hashIdUtil.hashIdEncode(stored.id),
    );
    assert.ok(row, "the new order must appear in the provider feed");
    assert.equal(row.serviceTitle, service.title);
    assert.equal(row.client.email, client.user.email);
    assert.equal(row.amount, 25);
    assert.equal(row.status, "pending_acceptance");
    assert.ok(row.acceptanceDeadline, "the acceptance deadline is serialized");

    const detail = await request(app)
      .get(`/api/order/provider/${hashIdUtil.hashIdEncode(stored.id)}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.serviceTitle, service.title);
    assert.equal(detail.body.status, "pending_acceptance");
  });

  it("ignores a replayed event without duplicating the order", async () => {
    const provider = await createProvider({ email: "replay@order-flow.test" });
    const client = await createClient({ email: "replay-client@order-flow.test" });
    const { service, variant } = await createService(provider, {
      title: "Replay Service",
    });
    const piId = `pi_3Replay${Date.now()}`;
    const event = succeededEvent({
      piId,
      metadata: checkoutMetadata({ client, provider, service, variant }),
    });

    await stripeProcessor({ id: "job-replay-1", data: { event } });
    await stripeProcessor({ id: "job-replay-2", data: { event } });

    const orders = await db.Order.findAll({
      where: { stripePaymentIntentId: piId },
    });
    assert.equal(orders.length, 1, "a replay must not create a second order");

    const feed = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(feed.status, 200);
    const rows = feed.body.data.filter(
      (order) => order.orderId === hashIdUtil.hashIdEncode(orders[0].id),
    );
    assert.equal(rows.length, 1, "the replayed order appears exactly once");
  });

  it("keeps a completed order's own status and title in the provider feed", async () => {
    const provider = await createProvider({ email: "payout@order-flow.test" });
    const client = await createClient({ email: "payout-client@order-flow.test" });
    const { service, variant } = await createService(provider, {
      title: "Payout Service",
    });
    const order = await db.Order.create({
      status: "pending_completion",
      amount: 2500,
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedType: "oneTime",
      relatedId: variant.id,
      stripePaymentIntentId: `pi_3Payout${Date.now()}`,
      currency: "eur",
      deliveredAt: new Date(),
      reviewEndsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    await escrowService.releaseOrderToPayout({
      orderId: order.id,
      notify: false,
    });

    const feed = await request(app)
      .get("/api/order/serviceProvider/getAll?status=completed")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(feed.status, 200);
    const row = feed.body.data.find(
      (item) => item.orderId === hashIdUtil.hashIdEncode(order.id),
    );
    assert.ok(row, "a completed order must stay in the provider feed");
    assert.equal(row.type, "order");
    assert.equal(row.serviceTitle, service.title);
    assert.equal(row.status, "completed");
    assert.equal(row.amount, 25);
    assert.ok(row.payoutId, "the payout id is still exposed for completed orders");
    assert.equal(row.payout.status, "pending");
    assert.equal(row.payout.amount, 25);
    assert.equal(row.amountToPay, 20);
  });

  it("notifies the provider when a free order is created without Stripe", async () => {
    const provider = await createProvider({ email: "free@order-flow.test" });
    const client = await createClient({ email: "free-client@order-flow.test" });
    const { service, variant } = await createService(provider, {
      title: "Free Service",
    });
    await variant.update({ price: 0 });
    const notifySpy = sinon.spy(notificationQueue, "add");

    const pay = await request(app)
      .get("/api/order/pay")
      .query({
        serviceId: hashIdUtil.hashIdEncode(service.id),
        optionId: hashIdUtil.hashIdEncode(variant.id),
        type: "oneTime",
      })
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(pay.status, 200);
    assert.equal(pay.body.success, true);

    const order = await db.Order.findOne({ where: { serviceId: service.id } });
    assert.ok(order, "the free order must be created");
    assert.ok(
      notifySpy.calledWith(
        NOTIFICATION_EVENTS.ORDER.ACTIVE,
        sinon.match({ orderId: order.id }),
      ),
      "a free order must still notify the provider",
    );

    const feed = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(feed.status, 200);
    const row = feed.body.data.find(
      (item) => item.orderId === hashIdUtil.hashIdEncode(order.id),
    );
    assert.ok(row, "the free order must appear in the provider feed");
    assert.equal(row.serviceTitle, service.title);
    assert.equal(row.status, "pending_acceptance");
    assert.equal(row.amount, 0);
  });

  it("keeps orders visible when the purchased service was soft-deleted", async () => {
    const provider = await createProvider({ email: "deleted@order-flow.test" });
    const client = await createClient({ email: "deleted-client@order-flow.test" });
    const { service, variant } = await createService(provider, {
      title: "Removed Service",
    });
    const order = await db.Order.create({
      status: "pending_acceptance",
      amount: 2500,
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedType: "oneTime",
      relatedId: variant.id,
      stripePaymentIntentId: `pi_3Deleted${Date.now()}`,
      currency: "eur",
      acceptanceDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    await service.destroy();

    const feed = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(feed.status, 200);
    const row = feed.body.data.find(
      (item) => item.orderId === hashIdUtil.hashIdEncode(order.id),
    );
    assert.ok(row, "a missing service must not hide the order");
    assert.equal(row.serviceTitle, null);
    assert.equal(row.status, "pending_acceptance");
    assert.equal(row.client.email, client.user.email);
  });

  it("survives two workers processing the same delivery at once", async () => {
    const provider = await createProvider({ email: "race@order-flow.test" });
    const client = await createClient({ email: "race-client@order-flow.test" });
    const { service, variant } = await createService(provider, {
      title: "Race Service",
    });
    const piId = `pi_3Race${Date.now()}`;
    const event = succeededEvent({
      piId,
      metadata: checkoutMetadata({ client, provider, service, variant }),
    });

    const results = await Promise.allSettled([
      stripeProcessor({ id: "job-race-1", data: { event } }),
      stripeProcessor({ id: "job-race-2", data: { event } }),
    ]);
    assert.deepEqual(
      results.map((result) => result.status),
      ["fulfilled", "fulfilled"],
      `a duplicate delivery must not fail a worker: ${results
        .map((result) => result.reason?.message)
        .filter(Boolean)
        .join(" | ")}`,
    );

    const orders = await db.Order.findAll({
      where: { stripePaymentIntentId: piId },
    });
    assert.equal(orders.length, 1, "exactly one order survives the race");

    const feed = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(feed.status, 200);
    const rows = feed.body.data.filter(
      (item) => item.orderId === hashIdUtil.hashIdEncode(orders[0].id),
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].serviceTitle, service.title);
  });
});
