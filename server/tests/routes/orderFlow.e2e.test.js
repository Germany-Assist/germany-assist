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
import ledgerService from "../../src/services/ledger.service.js";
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

describe("E2E: client order list context and wallet totals", () => {
  it("returns provider, option, active disputes and resolved outcomes, and excludes refunds from total spent", async () => {
    const provider = await createProvider({
      email: "client-list@order-flow.test",
    });
    const client = await createClient({
      email: "client-list-user@order-flow.test",
    });
    const { service, variant } = await createService(provider, {
      title: "Client List Service",
      price: 49,
    });
    const base = {
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedType: "oneTime",
      relatedId: variant.id,
      currency: "eur",
    };
    const stamp = Date.now();
    const active = await db.Order.create({
      ...base,
      status: "active",
      amount: 4900,
      stripePaymentIntentId: `pi_3ClientListA${stamp}`,
      dueAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    });
    await db.Dispute.create({
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      orderId: active.id,
      reason: "late_delivery",
      description: "The delivery is late.",
      status: "in_review",
    });
    const completed = await db.Order.create({
      ...base,
      status: "completed",
      amount: 2500,
      stripePaymentIntentId: `pi_3ClientListC${stamp}`,
    });
    await ledgerService.recordCardRefund({
      order: completed,
      amount: 5,
      reason: "Partial refund after review",
      reference: `test:partial-refund:${stamp}`,
    });
    const refunded = await db.Order.create({
      ...base,
      status: "refunded",
      amount: 3900,
      stripePaymentIntentId: `pi_3ClientListR${stamp}`,
    });
    const resolvedAt = new Date("2026-12-15T10:00:00.000Z");
    await db.Dispute.create({
      userId: client.user.id,
      serviceProviderId: provider.provider.id,
      orderId: refunded.id,
      reason: "late_delivery",
      description: "The delivery was late.",
      status: "resolved",
      resolution: "buyer_won",
      resolvedAt,
    });
    await db.Order.create({
      ...base,
      status: "cancelled",
      amount: 1000,
      stripePaymentIntentId: `pi_3ClientListX${stamp}`,
    });

    const list = await request(app)
      .get("/api/order/client/getAll")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.meta.total, 4);
    const byId = new Map(list.body.data.map((row) => [row.orderId, row]));

    const activeRow = byId.get(hashIdUtil.hashIdEncode(active.id));
    assert.ok(activeRow);
    assert.equal(activeRow.provider.name, provider.provider.name);
    assert.equal(activeRow.provider.isVerified, true);
    assert.equal(activeRow.relatedLabel, "Basic");
    assert.equal(activeRow.amount, 49);
    assert.equal(activeRow.dispute.status, "in_review");
    assert.equal(activeRow.dispute.resolution, null);

    const completedRow = byId.get(hashIdUtil.hashIdEncode(completed.id));
    assert.ok(completedRow);
    assert.equal(completedRow.relatedLabel, "Basic");

    const resolvedRow = byId.get(hashIdUtil.hashIdEncode(refunded.id));
    assert.ok(resolvedRow);
    assert.equal(resolvedRow.dispute.resolution, "buyer_won");
    assert.equal(
      new Date(resolvedRow.dispute.resolvedAt).getTime(),
      resolvedAt.getTime(),
    );

    const activeDisputes = await request(app)
      .get("/api/order/client/getAll?onlyDisputed=true")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(activeDisputes.status, 200);
    assert.equal(activeDisputes.body.meta.total, 1);
    assert.equal(
      activeDisputes.body.data[0].orderId,
      hashIdUtil.hashIdEncode(active.id),
    );

    const resolvedDisputes = await request(app)
      .get("/api/order/client/getAll?disputeStatus=resolved")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(resolvedDisputes.status, 200);
    assert.equal(resolvedDisputes.body.meta.total, 1);
    assert.equal(
      resolvedDisputes.body.data[0].orderId,
      hashIdUtil.hashIdEncode(refunded.id),
    );

    const wallet = await request(app)
      .get("/api/order/client/wallet")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(wallet.status, 200);
    assert.equal(wallet.body.balance, 0);
    assert.equal(wallet.body.totalSpent, 69);
    assert.equal(wallet.body.currency, "eur");
  });

  it("returns the cohort label for timeline orders", async () => {
    const provider = await createProvider({
      email: "client-timeline@order-flow.test",
    });
    const client = await createClient({
      email: "client-timeline-user@order-flow.test",
    });
    const { service } = await createService(provider, {
      title: "Client Timeline Service",
      price: 120,
    });
    const timeline = await db.Timeline.create({
      serviceId: service.id,
      label: "Spring Cohort",
      price: 120,
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      deadlineDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });
    const order = await db.Order.create({
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedType: "timeline",
      relatedId: timeline.id,
      status: "active",
      amount: 12000,
      currency: "eur",
      stripePaymentIntentId: `pi_3ClientTimeline${Date.now()}`,
    });

    const list = await request(app)
      .get("/api/order/client/getAll?type=timeline")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.meta.total, 1);
    const row = list.body.data[0];
    assert.equal(row.orderId, hashIdUtil.hashIdEncode(order.id));
    assert.equal(row.relatedLabel, "Spring Cohort");
    assert.equal(row.serviceType, "timeline");
  });

  it("puts needs-attention orders first across pages and clamps out-of-range pages", async () => {
    const provider = await createProvider({
      email: "client-paging@order-flow.test",
    });
    const client = await createClient({
      email: "client-paging-user@order-flow.test",
    });
    const { service, variant } = await createService(provider, {
      title: "Client Paging Service",
      price: 49,
    });
    const base = {
      userId: client.user.id,
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      relatedType: "oneTime",
      relatedId: variant.id,
      currency: "eur",
    };
    const stamp = Date.now();
    const urgent = await db.Order.create({
      ...base,
      status: "pending_completion",
      amount: 8900,
      stripePaymentIntentId: `pi_3ClientPagingUrgent${stamp}`,
      reviewEndsAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
    });
    for (let index = 0; index < 20; index += 1) {
      await db.Order.create({
        ...base,
        status: "completed",
        amount: 4900,
        stripePaymentIntentId: `pi_3ClientPagingDone${stamp}_${index}`,
      });
    }

    const firstPage = await request(app)
      .get("/api/order/client/getAll?limit=20")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(firstPage.status, 200);
    assert.equal(firstPage.body.meta.total, 21);
    assert.equal(firstPage.body.meta.page, 1);
    assert.equal(firstPage.body.meta.totalPages, 2);
    assert.equal(firstPage.body.data.length, 20);
    assert.equal(
      firstPage.body.data[0].orderId,
      hashIdUtil.hashIdEncode(urgent.id),
    );
    assert.equal(firstPage.body.data[0].status, "pending_completion");

    const secondPage = await request(app)
      .get("/api/order/client/getAll?limit=20&page=2")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(secondPage.status, 200);
    assert.equal(secondPage.body.meta.page, 2);
    assert.equal(secondPage.body.data.length, 1);

    const clamped = await request(app)
      .get("/api/order/client/getAll?limit=20&page=99")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clamped.status, 200);
    assert.equal(clamped.body.meta.page, 2);
    assert.equal(clamped.body.data.length, 1);

    const allOrders = await request(app)
      .get("/api/order/client/getAll?limit=100&onlyDisputed=false")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(allOrders.status, 200);
    assert.equal(allOrders.body.meta.total, 21);

    const disputedOnly = await request(app)
      .get("/api/order/client/getAll?limit=100&onlyDisputed=true")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(disputedOnly.status, 200);
    assert.equal(disputedOnly.body.meta.total, 0);
  });
});
